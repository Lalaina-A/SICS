import { Role } from '../prisma';

export interface EmployeeProfileDTO {
  id: string;
  user_id: string;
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
  hired_at?: Date | string | null;
}

// User Data Transfer Object - Sanitized user data for responses and JWT

export interface UserDTO {
  id: string;
  username: string;
  email: string;
  avatar_url?: string | null;
  role: Role;
  clearance_level: number;  // 1-4: security clearance for document access
  employee_profile?: EmployeeProfileDTO | null;
}


// JWT Payload - What gets encoded in the JWT token

export interface JwtPayload {
  userId: string;
  username: string;
  email: string;
  avatar_url?: string | null;
  role: Role;
  clearance_level: number;  // Security clearance level (1-4)
  purpose?: string;
  iat?: number;
  exp?: number;
}


// Standard API Response format

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}


// Auth Service response - Flexible for different auth flows

export interface AuthResponse {
  user: UserDTO;
  token: string;
  refreshToken?: string;
  requires2FA?: boolean;
  requiresEmailVerification?: boolean;
}


// 2FA Setup response with secret and QR code

export interface Setup2FAResponse {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

// Extend Express namespace - must be in main types file for proper precedence
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }

    interface User {
      id: string;
      username: string;
      email: string;
      avatar_url?: string | null;
      role: Role;
      clearance_level: number;
    }
  }
}

export {};
