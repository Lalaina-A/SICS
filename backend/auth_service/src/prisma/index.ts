import { PrismaClient } from '@prisma/client';

export type {
  User,
  OAuthAccount,
  RefreshToken,
  EmailVerification,
  LoginAttempt,
  AuditLog,
} from '@prisma/client';

export { Role, Status } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
});

export default prisma;