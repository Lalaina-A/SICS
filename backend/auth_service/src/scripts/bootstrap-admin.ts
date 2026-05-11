import authService from '../services/auth.service';
import prisma from '../prisma';
import { Role, Status } from '../prisma';

async function bootstrapAdmin(): Promise<void> {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
  const configuredEmail = (env.ADMIN_BOOTSTRAP_EMAIL ?? env.DEFAULT_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const configuredPassword = env.ADMIN_BOOTSTRAP_PASSWORD ?? env.DEFAULT_ADMIN_PASSWORD ?? '';

  if (!configuredEmail || !configuredPassword) {
    return;
  }

  const usernameBase = configuredEmail.split('@')[0].replace(/[^a-z0-9._-]/gi, '').toLowerCase() || 'admin';
  let username = usernameBase;
  let suffix = 1;

  while (await prisma.user.findUnique({ where: { username } })) {
    username = `${usernameBase}${suffix}`;
    suffix += 1;
  }

  const user = await prisma.user.findUnique({
    where: { email: configuredEmail },
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
    },
  });

  if (user) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        role: Role.ADMIN,
        clearance_level: 4,
        is_active: true,
        email_verified: true,
        status: Status.ONLINE,
      },
    });

    await prisma.auditLog.create({
      data: {
        user_id: user.id,
        action: 'ADMIN_BOOTSTRAP_UPDATE',
        status: 'SUCCESS',
        reason: `Promoted existing user via admin bootstrap (${configuredEmail})`,
      },
    });
    return;
  }

  const created = await authService.register({
    username,
    email: configuredEmail,
    password: configuredPassword,
    role: Role.ADMIN,
    clearance_level: 4,
  });

  await prisma.user.update({
    where: { id: created.user.id },
    data: {
      email_verified: true,
      status: Status.ONLINE,
    },
  });

  await prisma.auditLog.create({
    data: {
      user_id: created.user.id,
      action: 'ADMIN_BOOTSTRAP_CREATE',
      status: 'SUCCESS',
      reason: `Created initial admin account (${configuredEmail})`,
    },
  });
}

bootstrapAdmin()
  .catch((error) => {
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
