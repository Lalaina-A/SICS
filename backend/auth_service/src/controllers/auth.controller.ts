import { Request, Response } from "express";
import authService from "../services/auth.service";
import prisma, { Role } from "../prisma";
import { ApiResponse, AuthResponse, UserDTO } from "../types";
import { emitAuditLog } from "../utils/audit";

function normalizeAvatarUrl(
  avatarUrl: string | null | undefined,
): string | null | undefined {
  if (!avatarUrl) return avatarUrl;

  const normalized = avatarUrl.trim();
  if (!normalized) return null;

  if (normalized.startsWith("/avatars/")) return normalized;

  const absoluteAvatarPathMatch = normalized.match(
    /^https?:\/\/[^/]+(\/avatars\/[A-Za-z0-9._-]+)(?:\?.*)?$/i,
  );
  if (absoluteAvatarPathMatch?.[1]) return absoluteAvatarPathMatch[1];

  return normalized;
}

function normalizeUserDto(user: UserDTO): UserDTO {
  return {
    ...user,
    avatar_url: normalizeAvatarUrl(user.avatar_url),
  };
}

class AuthController {
  async register(
    req: Request,
    res: Response<ApiResponse<AuthResponse>>,
  ): Promise<void> {
    try {
      const allowPublicRegistration =
        process.env.ALLOW_PUBLIC_REGISTRATION === "true";

      if (!allowPublicRegistration) {
        res.status(403).json({
          success: false,
          message:
            "Public registration is disabled. Contact an administrator to create your account.",
        });
        return;
      }

      const { username, email, password } = req.body;
      const result = await authService.register({ username, email, password });

      emitAuditLog({
        user_id: result.user.id,
        action: "REGISTER",
        resource_type: "USER",
        resource_id: result.user.id,
        changes: { email, username },
        reason: `User registered: ${email}`,
      });

      // Set refresh token in HTTP-only cookie
      if (result.refreshToken) {
        res.cookie("refreshToken", result.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });
      }

      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          token: result.token,
        },
        message: "User registered successfully. Please verify your email.",
      });
    } catch (error: any) {
      const { email } = req.body || {};
      emitAuditLog({
        action: "REGISTER_FAILED",
        resource_type: "USER",
        changes: { email, error: error.message },
        reason: `Registration failed: ${error.message}`,
      });
      res.status(400).json({
        success: false,
        message: error.message || "Registration failed",
      });
    }
  }

  async createUserByAdmin(
    req: Request,
    res: Response<ApiResponse<UserDTO>>,
  ): Promise<void> {
    try {
      const admin = req.user as UserDTO | undefined;

      if (!admin) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const {
        username,
        email,
        password,
        role,
        clearance_level,
        employee_id,
        first_name,
        last_name,
        display_name,
        job_title,
        department,
        team,
        phone,
        office_location,
        manager_id,
        hired_at,
      } = req.body;
      const result = await authService.register({
        username,
        email,
        password,
        role,
        clearance_level,
        employee_profile: {
          employee_id,
          first_name,
          last_name,
          display_name,
          job_title,
          department,
          team,
          phone,
          office_location,
          manager_id,
          hired_at,
        },
      });

      emitAuditLog({
        user_id: admin.id,
        action: "ADMIN_USER_CREATE",
        resource_type: "USER",
        resource_id: result.user.id,
        changes: { email, role: result.user.role },
        reason: `Created user ${result.user.email} with role ${result.user.role}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: admin.id,
          action: "ADMIN_USER_CREATE",
          status: "SUCCESS",
          reason: `Created user ${result.user.email} with role ${result.user.role}`,
        },
      });

      res.status(201).json({
        success: true,
        data: normalizeUserDto(result.user),
        message: "Employee account created successfully",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to create employee account",
      });
    }
  }

  async verifyEmail(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const { token } = req.body;

      if (!token) {
        res.status(400).json({
          success: false,
          message: "Verification token is required",
        });
        return;
      }

      const result = await authService.verifyEmail(token);
      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Email verification failed",
      });
    }
  }

  async login(
    req: Request,
    res: Response<ApiResponse<AuthResponse>>,
  ): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.authenticate(email, password);

      // If 2FA is required, return only 2FA token
      if (result.requires2FA) {
        res.status(200).json({
          success: true,
          data: {
            user: result.user,
            token: result.token,
            requires2FA: true,
          },
          message: "Please verify 2FA code",
        });

        return;
      }

      // Set refresh token in HTTP-only cookie
      if (result.refreshToken) {
        res.cookie("refreshToken", result.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });
      }

      emitAuditLog({
        user_id: result.user.id,
        action: "LOGIN",
        resource_type: "USER",
        resource_id: result.user.id,
        changes: { email },
        reason: `Login successful for ${email}`,
      });

      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          token: result.token,
        },
        message: "Login successful",
      });
    } catch (error: any) {
      let statusCode = 401;

      if (
        error.message?.includes("Invalid email, username, or password") ||
        error.message?.includes("Please verify your email before logging in")
      ) {
        statusCode = 422;
      }

      emitAuditLog({
        action: "LOGIN_FAILED",
        resource_type: "USER",
        changes: { email: (req.body as any)?.email, error: error.message },
        reason: `Login failed: ${error.message}`,
      });

      res.status(statusCode).json({
        success: false,
        message: error.message || "Login failed",
      });
    }
  }

  async verify2FA(
    req: Request,
    res: Response<ApiResponse<AuthResponse>>,
  ): Promise<void> {
    try {
      const { code } = req.body;
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });

        return;
      }

      if (!code) {
        res.status(400).json({
          success: false,
          message: "2FA code is required",
        });

        return;
      }

      const result = await authService.verify2FA(user.id, code);

      // Set refresh token in HTTP-only cookie
      if (result.refreshToken) {
        res.cookie("refreshToken", result.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          maxAge: 7 * 24 * 60 * 60 * 1000,
        });
      }

      emitAuditLog({
        user_id: user.id,
        action: "LOGIN_2FA",
        resource_type: "USER",
        resource_id: user.id,
        reason: `2FA verified for ${user.email}`,
      });

      res.status(200).json({
        success: true,
        data: {
          user: result.user,
          token: result.token,
        },
        message: "2FA verification successful",
      });
    } catch (error: any) {
      emitAuditLog({
        user_id: (req.user as UserDTO | undefined)?.id,
        action: "LOGIN_2FA_FAILED",
        resource_type: "USER",
        changes: { error: error.message },
        reason: `2FA verification failed: ${error.message}`,
      });
      res.status(401).json({
        success: false,
        message: error.message || "2FA verification failed",
      });
    }
  }

  // Setup 2FA - Generate secret and QR code

  async setup2FA(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const result = await authService.setup2FA(user.id);

      emitAuditLog({
        user_id: user.id,
        action: "TWO_FACTOR_SETUP",
        resource_type: "USER",
        resource_id: user.id,
        reason: `2FA setup initiated by ${user.email}`,
      });

      res.status(200).json({
        success: true,
        data: {
          secret: result.secret,
          qrCode: result.qrCode,
          backupCodes: result.backupCodes,
        },
        message: "Scan QR code with authenticator app",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to setup 2FA",
      });
    }
  }

  // Confirm 2FA setup with TOTP code

  async confirm2FA(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const { code, secret } = req.body;
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      if (!code || !secret) {
        res.status(400).json({
          success: false,
          message: "Code and secret are required",
        });
        return;
      }

      const result = await authService.confirm2FA(user.id, code, secret);

      res.status(200).json({
        success: true,
        data: {
          backupCodes: result.backupCodes,
        },
        message: result.message,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to confirm 2FA",
      });
    }
  }

  async disable2FA(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const { password } = req.body;
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const result = await authService.disable2FA(user.id, password);

      emitAuditLog({
        user_id: user.id,
        action: "TWO_FACTOR_DISABLE",
        resource_type: "USER",
        resource_id: user.id,
        reason: `2FA disabled for ${user.email}`,
      });

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to disable 2FA",
      });
    }
  }

  async changePassword(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const user = req.user as UserDTO | undefined;
      if (!user) {
        res.status(401).json({ success: false, message: "User not authenticated" });
        return;
      }

      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        res.status(400).json({ success: false, message: "Current and new password are required" });
        return;
      }

      if (newPassword.length < 8 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(newPassword)) {
        res.status(400).json({
          success: false,
          message: "Password must be at least 8 characters with uppercase, lowercase, numbers, and special characters",
        });
        return;
      }

      const result = await authService.changePassword(user.id, currentPassword, newPassword);

      emitAuditLog({
        user_id: user.id,
        action: "PASSWORD_CHANGE",
        resource_type: "USER",
        resource_id: user.id,
        reason: `Password changed for ${user.email}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: user.id,
          action: "PASSWORD_CHANGE",
          status: "SUCCESS",
          reason: `Password changed for ${user.email}`,
        },
      });

      res.status(200).json({ success: true, message: result.message });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message || "Failed to change password" });
    }
  }

  async refreshToken(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      // Get refresh token from cookie
      const refreshToken = req.cookies.refreshToken;

      if (!refreshToken) {
        res.status(401).json({
          success: false,
          message: "Refresh token required",
        });
        return;
      }

      const result = await authService.refreshAccessToken(refreshToken);

      // Set new refresh token in cookie
      res.cookie("refreshToken", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      // Fetch fresh user data for response
      const user = await prisma.user.findUnique({
        where: { id: result.userId },
        select: {
          id: true,
          username: true,
          email: true,
          avatar_url: true,
          role: true,
          clearance_level: true,
          employee_profile: true,
        },
      });

      res.status(200).json({
        success: true,
        data: {
          token: result.token,
          user: user ? normalizeUserDto(user as UserDTO) : null,
        },
        message: "Token refreshed successfully",
      });
    } catch (error: any) {
      res.status(401).json({
        success: false,
        message: error.message || "Token refresh failed",
      });
    }
  }

  async logout(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      await authService.logout(user.id);

      emitAuditLog({
        user_id: user.id,
        action: "LOGOUT",
        resource_type: "USER",
        resource_id: user.id,
        reason: `User logged out: ${user.email}`,
      });

      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });

      res.status(200).json({
        success: true,
        message: "Logout successful",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Logout failed",
      });
    }
  }

  async getUsersList(
    req: Request,
    res: Response<ApiResponse<UserDTO[]>>,
  ): Promise<void> {
    try {
      const rawLimit = Number(req.query.limit || 12);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(rawLimit, 1), 50)
        : 12;

      const users = await prisma.user.findMany({
        take: limit,
        orderBy: { created_at: "desc" },
        select: {
          id: true,
          username: true,
          email: true,
          avatar_url: true,
          role: true,
          clearance_level: true,
          status: true,
          is_active: true,
          created_at: true,
          is_2fa_enabled: true,
          employee_profile: true,
        },
      });

      res.json({
        success: true,
        data: (users as UserDTO[]).map(normalizeUserDto),
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to fetch users list",
      });
    }
  }

  // Get users by IDs (for chat service enrichment bulk)

  async getUsersBulk(
    req: Request,
    res: Response<ApiResponse<UserDTO[]>>,
  ): Promise<void> {
    try {
      const idsParam = req.query.ids as string;
      if (!idsParam) {
        res.json({
          success: true,
          data: [],
        });
        return;
      }

      const ids = idsParam.split(",");
      const users = await prisma.user.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          username: true,
          email: true,
          avatar_url: true,
          role: true,
          clearance_level: true,
          status: true,
          created_at: true,
          is_2fa_enabled: true,
          employee_profile: true,
        },
      });

      res.json({
        success: true,
        data: (users as UserDTO[]).map(normalizeUserDto),
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to fetch users bulk",
      });
    }
  }

  // Get user by ID (for chat service enrichment)

  async getUser(
    req: Request,
    res: Response<ApiResponse<UserDTO>>,
  ): Promise<void> {
    try {
      const { userId } = req.params;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          username: true,
          email: true,
          avatar_url: true,
          role: true,
          clearance_level: true,
          status: true,
          created_at: true,
          is_2fa_enabled: true,
          employee_profile: true,
        },
      });

      if (!user) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      res.json({
        success: true,
        data: normalizeUserDto(user as UserDTO),
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to fetch user",
      });
    }
  }

  async searchUsers(
    req: Request,
    res: Response<ApiResponse<UserDTO[]>>,
  ): Promise<void> {
    try {
      const query = String(req.query.query || "").trim();

      if (!query) {
        res.status(400).json({
          success: false,
          message: "Search query is required",
        });
        return;
      }

      const users = await authService.searchUsers(query);

      res.json({
        success: true,
        data: users,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to search users",
      });
    }
  }

  async getRoleChangeNotifications(
    req: Request,
    res: Response<ApiResponse>,
  ): Promise<void> {
    try {
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const rawLimit = Number(req.query.limit || 10);
      const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(rawLimit, 1), 30)
        : 10;

      const logs = await prisma.auditLog.findMany({
        where: {
          user_id: user.id,
          action: "ROLE_CHANGED_BY_ADMIN",
          status: "SUCCESS",
        },
        orderBy: { timestamp: "desc" },
        take: limit,
        select: {
          id: true,
          action: true,
          reason: true,
          timestamp: true,
        },
      });

      res.status(200).json({
        success: true,
        data: logs,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to fetch role notifications",
      });
    }
  }

  async requestPasswordReset(
    req: Request,
    res: Response<ApiResponse>,
  ): Promise<void> {
    try {
      const { email } = req.body;

      if (!email) {
        res.status(400).json({
          success: false,
          message: "Email is required",
        });
        return;
      }

      await authService.requestPasswordReset(email);

      // Always return success to prevent user enumeration
      res.status(200).json({
        success: true,
        message: "If that email exists, a password reset link will be sent",
      });
    } catch (error: any) {
      res.status(200).json({
        success: true,
        message: "If that email exists, a password reset link will be sent",
      });
    }
  }

  async resetPassword(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        res.status(400).json({
          success: false,
          message: "Token and new password are required",
        });
        return;
      }

      if (newPassword.length < 8) {
        res.status(400).json({
          success: false,
          message: "Password must be at least 8 characters long",
        });
        return;
      }

      const result = await authService.resetPassword(token, newPassword);

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Password reset failed",
      });
    }
  }

  async updateProfile(
    req: Request,
    res: Response<ApiResponse<UserDTO>>,
  ): Promise<void> {
    try {
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const { username, email, avatar_url, phone } = req.body;
      const updatedUser = await authService.updateProfile(user.id, {
        username,
        email,
        avatar_url,
        phone,
      });

      res.status(200).json({
        success: true,
        data: updatedUser,
        message: "Profile updated successfully",
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to update profile",
      });
    }
  }

  async uploadAvatar(
    req: Request,
    res: Response<ApiResponse<{ avatarUrl: string; avatar_url: string; user: UserDTO }>>,
  ): Promise<void> {
    try {
      const user = req.user as UserDTO | undefined;

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: "Avatar file is required",
        });
        return;
      }

      const avatarUrl = `/avatars/${req.file.filename}`;
      const updatedUser = await authService.updateAvatar(user.id, avatarUrl);
      const normalizedUser = normalizeUserDto(updatedUser);
      const normalizedAvatarUrl = normalizedUser.avatar_url ?? avatarUrl;

      res.status(200).json({
        success: true,
        data: {
          avatarUrl: normalizedAvatarUrl,
          avatar_url: normalizedAvatarUrl,
          user: normalizedUser,
        },
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to upload avatar",
      });
    }
  }

  async updateUserRole(
    req: Request,
    res: Response<ApiResponse<UserDTO>>,
  ): Promise<void> {
    try {
      const admin = req.user as UserDTO | undefined;

      if (!admin) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const { userId } = req.params;
      const rawRole = String(req.body?.role || "").toUpperCase();
      const validRoles = [Role.ADMIN, Role.MANAGER, Role.USER];

      if (!validRoles.includes(rawRole as Role)) {
        res.status(400).json({
          success: false,
          message: "Role must be ADMIN, MANAGER, or USER",
        });
        return;
      }

      if (admin.id === userId && rawRole !== Role.ADMIN) {
        res.status(400).json({
          success: false,
          message: "You cannot revoke your own admin role",
        });
        return;
      }

      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (!target) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      const requestedClearance = Number(req.body?.clearance_level);
      const clearanceLevel = Number.isInteger(requestedClearance)
        ? Math.min(Math.max(requestedClearance, 1), 4)
        : this.determineClearanceLevelForRole(rawRole as Role);

      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          role: rawRole as Role,
          clearance_level: clearanceLevel,
        },
        select: {
          id: true,
          username: true,
          email: true,
          avatar_url: true,
          role: true,
          clearance_level: true,
          employee_profile: true,
        },
      });

      emitAuditLog({
        user_id: admin.id,
        action: "ADMIN_ROLE_UPDATE",
        resource_type: "USER",
        resource_id: target.id,
        changes: { old_role: target.role, new_role: rawRole, clearance_level: clearanceLevel },
        reason: `Set role ${rawRole} for user ${target.email}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: admin.id,
          action: "ADMIN_ROLE_UPDATE",
          status: "SUCCESS",
          reason: `Set role ${rawRole} for user ${target.email}`,
        },
      });

      await prisma.auditLog.create({
        data: {
          user_id: target.id,
          action: "ROLE_CHANGED_BY_ADMIN",
          status: "SUCCESS",
          reason: `Your role was changed to ${rawRole} by admin ${admin.username}`,
        },
      });

      res.status(200).json({
        success: true,
        data: normalizeUserDto(updated as UserDTO),
        message: `Updated role for ${updated.username} to ${rawRole}`,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to update user role",
      });
    }
  }

  async deleteUser(req: Request, res: Response<ApiResponse>): Promise<void> {
    try {
      const admin = req.user as UserDTO | undefined;

      if (!admin) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const { userId } = req.params;
      if (admin.id === userId) {
        res.status(400).json({
          success: false,
          message: "You cannot delete your own account from admin actions",
        });
        return;
      }

      const target = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          username: true,
          clearance_level: true,
        },
      });

      if (!target) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      await prisma.user.delete({ where: { id: userId } });

      emitAuditLog({
        user_id: admin.id,
        action: "ADMIN_USER_DELETE",
        resource_type: "USER",
        resource_id: target.id,
        changes: { email: target.email, username: target.username },
        reason: `Deleted user ${target.email}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: admin.id,
          action: "ADMIN_USER_DELETE",
          status: "SUCCESS",
          reason: `Deleted user ${target.email}`,
        },
      });

      res.status(200).json({
        success: true,
        message: `Deleted user ${target.username}`,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to delete user",
      });
    }
  }

  async updateUser(
    req: Request,
    res: Response<ApiResponse<UserDTO>>,
  ): Promise<void> {
    try {
      const admin = req.user as UserDTO | undefined;

      if (!admin) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const { userId } = req.params;
      const { username, email, role, clearance_level, employee_id, first_name, last_name, display_name, job_title, department, team, phone, office_location } = req.body;

      const target = await prisma.user.findUnique({
        where: { id: userId },
        include: { employee_profile: true },
      });

      if (!target) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      if (username && username !== target.username) {
        const existing = await prisma.user.findUnique({ where: { username } });
        if (existing && existing.id !== userId) {
          res.status(400).json({
            success: false,
            message: "Username is already taken",
          });
          return;
        }
      }

      if (email && email !== target.email) {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing && existing.id !== userId) {
          res.status(400).json({
            success: false,
            message: "Email is already taken",
          });
          return;
        }
      }

      const userData: any = {};
      if (username) userData.username = username.toLowerCase();
      if (email) userData.email = email.toLowerCase();
      if (role) userData.role = role.toUpperCase();
      if (clearance_level) userData.clearance_level = Math.min(Math.max(Number(clearance_level), 1), 4);

      const updated = await prisma.user.update({
        where: { id: userId },
        data: userData,
        include: { employee_profile: true },
      });

      const profileData: any = {};
      if (employee_id !== undefined) profileData.employee_id = employee_id;
      if (first_name !== undefined) profileData.first_name = first_name;
      if (last_name !== undefined) profileData.last_name = last_name;
      if (display_name !== undefined) profileData.display_name = display_name;
      if (job_title !== undefined) profileData.job_title = job_title;
      if (department !== undefined) profileData.department = department;
      if (team !== undefined) profileData.team = team;
      if (phone !== undefined) profileData.phone = phone;
      if (office_location !== undefined) profileData.office_location = office_location;

      if (Object.keys(profileData).length > 0) {
        if (target.employee_profile) {
          await prisma.employeeProfile.update({
            where: { user_id: userId },
            data: profileData,
          });
        } else {
          await prisma.employeeProfile.create({
            data: {
              user_id: userId,
              employee_id: employee_id || userId.substring(0, 8).toUpperCase(),
              first_name: first_name || "",
              last_name: last_name || "",
              ...profileData,
            },
          });
        }
      }

      emitAuditLog({
        user_id: admin.id,
        action: "ADMIN_USER_UPDATE",
        resource_type: "USER",
        resource_id: target.id,
        changes: userData,
        reason: `Updated user ${target.email}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: admin.id,
          action: "ADMIN_USER_UPDATE",
          status: "SUCCESS",
          reason: `Updated user ${target.email}`,
        },
      });

      const finalUser = await prisma.user.findUnique({
        where: { id: userId },
        include: { employee_profile: true },
      });

      res.status(200).json({
        success: true,
        data: normalizeUserDto(finalUser as UserDTO),
        message: `Updated user ${updated.username}`,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to update user",
      });
    }
  }

  async deactivateUser(
    req: Request,
    res: Response<ApiResponse<UserDTO>>,
  ): Promise<void> {
    try {
      const admin = req.user as UserDTO | undefined;

      if (!admin) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const { userId } = req.params;

      if (admin.id === userId) {
        res.status(400).json({
          success: false,
          message: "You cannot deactivate your own account",
        });
        return;
      }

      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (!target) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      const newActiveState = !target.is_active;

      const updated = await prisma.user.update({
        where: { id: userId },
        data: { is_active: newActiveState },
        include: { employee_profile: true },
      });

      emitAuditLog({
        user_id: admin.id,
        action: newActiveState ? "ADMIN_USER_ACTIVATE" : "ADMIN_USER_DEACTIVATE",
        resource_type: "USER",
        resource_id: target.id,
        changes: { is_active: newActiveState },
        reason: `${newActiveState ? "Activated" : "Deactivated"} user ${target.email}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: admin.id,
          action: newActiveState ? "ADMIN_USER_ACTIVATE" : "ADMIN_USER_DEACTIVATE",
          status: "SUCCESS",
          reason: `${newActiveState ? "Activated" : "Deactivated"} user ${target.email}`,
        },
      });

      res.status(200).json({
        success: true,
        data: normalizeUserDto(updated as UserDTO),
        message: `User ${updated.username} ${newActiveState ? "activated" : "deactivated"} successfully`,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to update user status",
      });
    }
  }

  async adminResetPassword(
    req: Request,
    res: Response<ApiResponse>,
  ): Promise<void> {
    try {
      const admin = req.user as UserDTO | undefined;

      if (!admin) {
        res.status(401).json({
          success: false,
          message: "User not authenticated",
        });
        return;
      }

      const { userId } = req.params;
      const target = await prisma.user.findUnique({ where: { id: userId } });

      if (!target) {
        res.status(404).json({
          success: false,
          message: "User not found",
        });
        return;
      }

      const tempPassword = `Temp${Date.now().toString(36)}!${Math.random().toString(36).slice(2, 8)}`;

      const { hash } = await import('bcryptjs');
      const hashedPassword = await hash(tempPassword, 12);

      await prisma.user.update({
        where: { id: userId },
        data: { password_hash: hashedPassword },
      });

      emitAuditLog({
        user_id: admin.id,
        action: "ADMIN_PASSWORD_RESET",
        resource_type: "USER",
        resource_id: target.id,
        reason: `Reset password for user ${target.email}`,
      });

      await prisma.auditLog.create({
        data: {
          user_id: admin.id,
          action: "ADMIN_PASSWORD_RESET",
          status: "SUCCESS",
          reason: `Reset password for user ${target.email}`,
        },
      });

      res.status(200).json({
        success: true,
        message: `Password reset for ${target.username}. Temporary password: ${tempPassword}`,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message || "Failed to reset password",
      });
    }
  }

  private determineClearanceLevelForRole(role: Role): number {
    switch (role) {
      case Role.ADMIN:
        return 4; // Full access
      case Role.MANAGER:
        return 3; // High access
      case Role.USER:
        return 1; // Basic access
      default:
        return 1;
    }
  }
}

export default new AuthController();
