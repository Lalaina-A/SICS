import { PrismaClient } from '@prisma/client';

export const Role = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  USER: 'USER',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const Status = {
  OFFLINE: 'OFFLINE',
  ONLINE: 'ONLINE',
  AWAY: 'AWAY',
} as const;

export type Status = (typeof Status)[keyof typeof Status];

export type User = {
  id: string;
  username: string;
  email: string;
  avatar_url?: string | null;
  role: Role;
  clearance_level: number;
  password_hash?: string;
  is_active?: boolean;
  email_verified?: boolean;
  is_2fa_enabled?: boolean;
  totp_secret?: string | null;
  backup_codes_hash?: string | null;
  status: Status;
  employee_profile?: {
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
  } | null;
};

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
});

export default prisma;
