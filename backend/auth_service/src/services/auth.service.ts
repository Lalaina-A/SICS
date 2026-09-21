import jwt from 'jsonwebtoken';
import prisma, { User } from '../prisma';
import { hash, compare } from 'bcryptjs';
import { Role, Status } from '../prisma';
import { UserDTO, AuthResponse, JwtPayload } from '../types';
import * as speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';

interface RegisterData {
  username: string;
  email: string;
  password: string;
  role?: Role;
  clearance_level?: number;
  employee_profile?: EmployeeProfileInput;
}

interface Verify2FAData {
  userId: string;
  token: string;
}

interface EmployeeProfileInput {
  employee_id: string;
  first_name: string;
  last_name: string;
  display_name?: string | null;
  job_title?: string | null;
  department?: string | null;
  team?: string | null;
  phone?: string | null;
  office_location?: string | null;
  manager_id?: string | null;
  hired_at?: string | Date | null;
}

const SALT_ROUNDS = 10;
const JWT_ACCESS_EXPIRES_IN = '15m';
const JWT_REFRESH_EXPIRES_IN = '7d';
const JWT_SECRET = process.env.JWT_SECRET as string;
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60;

if (!JWT_SECRET) throw new Error('JWT_SECRET is not defined in environment');

function signAccessToken(user: UserDTO): string {
  return jwt.sign(
    {
      userId: user.id,
      username: user.username,
      email: user.email,
      avatar_url: user.avatar_url,
      role: user.role,
      clearance_level: user.clearance_level,
      purpose: 'access',
    } as JwtPayload,
    JWT_SECRET,
    { expiresIn: JWT_ACCESS_EXPIRES_IN }
  );
}

function signRefreshToken(userId: string): string {
  return jwt.sign({ userId, jti: crypto.randomUUID() }, JWT_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRES_IN,
  });
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function normalizeAvatarUrl(avatarUrl: string | null | undefined): string | null {
  if (!avatarUrl) {
    return null;
  }

  const normalized = avatarUrl.trim();
  if (!normalized) {
    return null;
  }

  if (normalized.startsWith('/avatars/')) {
    return normalized;
  }

  const absoluteAvatarPathMatch = normalized.match(/^https?:\/\/[^/]+(\/avatars\/[A-Za-z0-9._-]+)(?:\?.*)?$/i);
  if (absoluteAvatarPathMatch?.[1]) {
    return absoluteAvatarPathMatch[1];
  }

  return normalized;
}

function toUserDTO(user: User): UserDTO {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar_url: normalizeAvatarUrl(user.avatar_url),
    role: user.role,
    clearance_level: user.clearance_level,
    employee_profile: user.employee_profile ?? null,
  };
}

class AuthService {

  async register(data: RegisterData): Promise<AuthResponse> {
    const { username, email, password, role, clearance_level, employee_profile } = data;
    const normalizedEmail = email.toLowerCase();
    const configuredFirstAdminEmail = (process.env.FIRST_ADMIN_EMAIL ?? '').trim().toLowerCase();
    const effectiveRole = normalizedEmail === configuredFirstAdminEmail ? Role.ADMIN : (role ?? Role.USER);
    
    // Determine clearance level based on role or use provided value
    const effectiveClearanceLevel = this.determineClearanceLevel(effectiveRole, clearance_level);

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new Error('Registration failed - this email may be unavailable');
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });

    if (existingUsername) {
      throw new Error('Username already taken');
    }

    // Hash password
    const password_hash = await hash(password, SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        username: username.toLowerCase(),
        email: normalizedEmail,
        password_hash,
        role: effectiveRole,
        clearance_level: effectiveClearanceLevel,
        is_active: true,
        status: Status.ONLINE,
        ...(employee_profile
          ? {
              employee_profile: {
                create: this.normalizeEmployeeProfile(employee_profile),
              },
            }
          : {}),
      },
      include: {
        employee_profile: true,
      },
    });

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await prisma.emailVerification.create({
      data: {
        user_id: user.id,
        token: verificationToken,
        expires_at: expiresAt,
      },
    });

    const userDTO = toUserDTO(user);
    const token = signAccessToken(userDTO);
    const refreshToken = signRefreshToken(user.id);

    await this.storeRefreshToken(user.id, refreshToken);

    return {
      user: userDTO,
      token,
      refreshToken,
      requiresEmailVerification: true,
    };
  }

  private normalizeEmployeeProfile(profile: EmployeeProfileInput) {
    return {
      employee_id: profile.employee_id.trim().toUpperCase(),
      first_name: profile.first_name.trim(),
      last_name: profile.last_name.trim(),
      display_name: profile.display_name?.trim() || null,
      job_title: profile.job_title?.trim() || null,
      department: profile.department?.trim() || null,
      team: profile.team?.trim() || null,
      phone: profile.phone?.trim() || null,
      office_location: profile.office_location?.trim() || null,
      manager_id: profile.manager_id?.trim() || null,
      hired_at: profile.hired_at ? new Date(profile.hired_at) : null,
    };
  }

  private determineClearanceLevel(role: Role, providedLevel?: number): number {
    // If a clearance level is explicitly provided, validate and use it
    if (providedLevel !== undefined) {
      const level = Math.max(1, Math.min(4, providedLevel));
      return level;
    }
    
    // Otherwise, assign based on role
    switch (role) {
      case Role.ADMIN:
        return 4;  // Full access
      case Role.MANAGER:
        return 3;  // High access
      case Role.USER:
        return 1;  // Basic access
      default:
        return 1;
    }
  }

  async authenticate(emailOrUsername: string, password: string): Promise<AuthResponse> {
    const loginValue = emailOrUsername.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: loginValue },
          { username: loginValue },
        ],
      },
      include: {
        employee_profile: true,
      },
    });

    if (!user) {
      throw new Error('Invalid email, username, or password');
    }

    const isValid = await compare(password, user.password_hash);
    if (!isValid) {
      throw new Error('Invalid email, username, or password');
    }

    if (!user.is_active) {
      throw new Error('Your account has been deactivated. Please contact support.');
    }

    const emailVerificationRequired = process.env.EMAIL_VERIFICATION_REQUIRED !== 'false';
    if (emailVerificationRequired && !user.email_verified) {
      throw new Error('Please verify your email before logging in');
    }

    if (user.is_2fa_enabled) {
      const twoFAToken = jwt.sign(
        { userId: user.id, purpose: '2fa_verification' },
        JWT_SECRET,
        { expiresIn: '5m' }
      );
      return {
        user: toUserDTO(user),
        token: twoFAToken,
        requires2FA: true,
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { status: Status.ONLINE },
    });

    const userDTO = toUserDTO(user);
    const token = signAccessToken(userDTO);
    const refreshToken = signRefreshToken(user.id);

    await this.storeRefreshToken(user.id, refreshToken);

    return { user: userDTO, token, refreshToken };
  }

  async verify2FA(userId: string, totpCode: string): Promise<AuthResponse> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        employee_profile: true,
      },
    });

    if (!user || !user.is_2fa_enabled || !user.totp_secret) {
      throw new Error('2FA is not enabled for this user');
    }

    const isValid = speakeasy.totp.verify({
      secret: user.totp_secret,
      encoding: 'base32',
      token: totpCode,
      window: 2,
    });

    if (!isValid) {
      throw new Error('Invalid 2FA code');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { status: Status.ONLINE },
    });

    const userDTO = toUserDTO(user);
    const token = signAccessToken(userDTO);
    const refreshToken = signRefreshToken(user.id);

    await this.storeRefreshToken(user.id, refreshToken);

    return { user: userDTO, token, refreshToken };
  }

  async setup2FA(userId: string): Promise<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        employee_profile: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const secret = speakeasy.generateSecret({
      name: `SICS (${user.email})`,
      issuer: 'SICS',
      length: 32,
    });

    if (!secret.base32) {
      throw new Error('Failed to generate TOTP secret');
    }

    const qrCode = await QRCode.toDataURL(secret.otpauth_url!);

    const backupCodes = Array(10)
      .fill(0)
      .map(() => crypto.randomBytes(4).toString('hex').toUpperCase());

    return {
      secret: secret.base32,
      qrCode,
      backupCodes,
    };
  }

  async confirm2FA(userId: string, totpCode: string, secret: string): Promise<{
    message: string;
    backupCodes: string[];
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const isValid = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token: totpCode,
      window: 2,
    });

    if (!isValid) {
      throw new Error('Invalid 2FA code. Please try again.');
    }

    const backupCodes = Array(10)
      .fill(0)
      .map(() => crypto.randomBytes(4).toString('hex').toUpperCase());

    const backupCodesHash = await hash(backupCodes.join(','), SALT_ROUNDS);

    await prisma.user.update({
      where: { id: userId },
      data: {
        is_2fa_enabled: true,
        totp_secret: secret,
        backup_codes_hash: backupCodesHash,
      },
    });

    return {
      message: '2FA enabled successfully. Store these backup codes in a secure location.',
      backupCodes,
    };
  }

  async disable2FA(userId: string, password?: string): Promise<{ message: string }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const hasLocalPassword = typeof user.password_hash === 'string' && user.password_hash.length > 0;

    if (hasLocalPassword) {
      if (!password || !password.trim()) {
        throw new Error('Password is required');
      }

      const isValid = await compare(password, user.password_hash);
      if (!isValid) {
        throw new Error('Invalid password');
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        is_2fa_enabled: false,
        totp_secret: null,
        backup_codes_hash: null,
      },
    });

    return { message: '2FA disabled successfully' };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<{ message: string }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const isValid = await compare(currentPassword, user.password_hash);
    if (!isValid) {
      throw new Error('Current password is incorrect');
    }

    const isSame = await compare(newPassword, user.password_hash);
    if (isSame) {
      throw new Error('New password must be different from current password');
    }

    const hashed = await hash(newPassword, 12);
    await prisma.user.update({
      where: { id: userId },
      data: { password_hash: hashed },
    });

    return { message: 'Password changed successfully' };
  }

  async storeRefreshToken(userId: string, token: string): Promise<void> {
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY * 1000);

    await prisma.refreshToken.create({
      data: {
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
    });
  }

  async refreshAccessToken(refreshToken: string): Promise<{ token: string; refreshToken: string; userId: string }> {
    let decoded: JwtPayload;

    try {
      decoded = jwt.verify(refreshToken, JWT_SECRET) as JwtPayload;
    } catch (error) {
      throw new Error('Invalid refresh token');
    }

    const tokenHash = hashToken(refreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token_hash: tokenHash },
    });

    if (!storedToken || storedToken.is_revoked || new Date() > storedToken.expires_at) {
      throw new Error('Refresh token expired or revoked');
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        employee_profile: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const userDTO = toUserDTO(user);
    const newAccessToken = signAccessToken(userDTO);
    const newRefreshToken = signRefreshToken(user.id);

    await prisma.refreshToken.update({
      where: { token_hash: tokenHash },
      data: { is_revoked: true },
    });

    await this.storeRefreshToken(user.id, newRefreshToken);

    return { token: newAccessToken, refreshToken: newRefreshToken, userId: user.id };
  }

  verifyToken(token: string): JwtPayload {
    try {
      return jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  async requestPasswordReset(email: string): Promise<{ message: string; resetToken: string }> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return { 
        message: 'If that email exists, a password reset link will be sent', 
        resetToken: '' 
      };
    }
  
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.emailVerification.create({
      data: {
        user_id: user.id,
        token: resetToken,
        expires_at: expiresAt,
      },
    });

    return { 
      message: 'If that email exists, a password reset link will be sent', 
      resetToken 
    };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const verification = await prisma.emailVerification.findUnique({
      where: { token },
    });

    if (!verification) {
      throw new Error('Invalid or expired reset token');
    }

    if (new Date() > verification.expires_at) {
      throw new Error('Reset token has expired');
    }

    const password_hash = await hash(newPassword, SALT_ROUNDS);

    await prisma.user.update({
      where: { id: verification.user_id },
      data: { password_hash },
    });

    await prisma.refreshToken.updateMany({
      where: { user_id: verification.user_id },
      data: { is_revoked: true },
    });

    await prisma.emailVerification.delete({
      where: { id: verification.id },
    });

    return { message: 'Password reset successfully. Please login with your new password.' };
  }

  async logout(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { status: Status.OFFLINE },
    });

    await prisma.refreshToken.updateMany({
      where: { user_id: userId },
      data: { is_revoked: true },
    });
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const verification = await prisma.emailVerification.findUnique({
      where: { token },
    });

    if (!verification) {
      throw new Error('Invalid verification token');
    }

    if (new Date() > verification.expires_at) {
      throw new Error('Verification token expired');
    }

    await prisma.user.update({
      where: { id: verification.user_id },
      data: { email_verified: true },
    });

    await prisma.emailVerification.delete({
      where: { id: verification.id },
    });

    return { message: 'Email verified successfully' };
  }

  async updateProfile(userId: string, data: { username?: string; email?: string; avatar_url?: string; phone?: string }): Promise<UserDTO> {
    if (data.username) {
      // Check if username is taken by another user
      const existingUser = await prisma.user.findUnique({
        where: { username: data.username },
      });
      if (existingUser && existingUser.id !== userId) {
        throw new Error('Username is already taken');
      }
    }

    if (data.email) {
      const normalizedEmail = data.email.toLowerCase();
      const existingEmail = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (existingEmail && existingEmail.id !== userId) {
        throw new Error('Email is already taken');
      }
      data.email = normalizedEmail;
    }

    if (data.username) {
      data.username = data.username.toLowerCase();
    }

    if (typeof data.avatar_url === 'string') {
      data.avatar_url = normalizeAvatarUrl(data.avatar_url) ?? undefined;
    }

    const { phone, ...userData } = data;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: userData,
      include: {
        employee_profile: true,
      },
    });

    if (phone !== undefined) {
      if (updatedUser.employee_profile) {
        await prisma.employeeProfile.update({
          where: { user_id: userId },
          data: { phone: phone || null },
        });
      } else {
        await prisma.employeeProfile.create({
          data: {
            user_id: userId,
            employee_id: userId.substring(0, 8).toUpperCase(),
            first_name: updatedUser.username,
            last_name: "",
            phone: phone || null,
          },
        });
      }
    }

    const finalUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { employee_profile: true },
    });

    return toUserDTO(finalUser!);
  }

  async updateAvatar(userId: string, avatar_url: string): Promise<UserDTO> {
    const normalizedAvatarUrl = normalizeAvatarUrl(avatar_url);
    if (!normalizedAvatarUrl) {
      throw new Error('Invalid avatar URL');
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { avatar_url: normalizedAvatarUrl },
      include: {
        employee_profile: true,
      },
    });

    return toUserDTO(updatedUser);
  }

  async searchUsers(query: string): Promise<UserDTO[]> {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      return [];
    }

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: normalized, mode: 'insensitive' } },
          { email: { contains: normalized, mode: 'insensitive' } },
          { employee_profile: { first_name: { contains: normalized, mode: 'insensitive' } } },
          { employee_profile: { last_name: { contains: normalized, mode: 'insensitive' } } },
          { employee_profile: { display_name: { contains: normalized, mode: 'insensitive' } } },
          { employee_profile: { employee_id: { contains: normalized, mode: 'insensitive' } } },
          { employee_profile: { department: { contains: normalized, mode: 'insensitive' } } },
          { employee_profile: { job_title: { contains: normalized, mode: 'insensitive' } } },
        ],
      },
      include: {
        employee_profile: true,
      },
      take: 20,
      orderBy: { username: 'asc' },
    });

    return users.map(toUserDTO);
  }
}

export default new AuthService();
