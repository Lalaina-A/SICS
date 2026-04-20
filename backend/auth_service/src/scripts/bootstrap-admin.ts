import prisma from '../prisma';
import { Role } from '@prisma/client';

async function bootstrapAdmin(): Promise<void> {
  const configuredEmail = (process.env.FIRST_ADMIN_EMAIL ?? '').trim().toLowerCase();

  if (!configuredEmail) {
    return;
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

  if (!user) {
    return;
  }

  if (user.role === Role.ADMIN) {
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { role: Role.ADMIN },
  });

  await prisma.auditLog.create({
    data: {
      user_id: user.id,
      action: 'ADMIN_BOOTSTRAP_PROMOTION',
      status: 'SUCCESS',
      reason: `Promoted via FIRST_ADMIN_EMAIL (${configuredEmail})`,
    },
  });
}

bootstrapAdmin()
  .catch((error) => {
    void error;
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
