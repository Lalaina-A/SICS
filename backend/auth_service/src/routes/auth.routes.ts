import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import authController from '../controllers/auth.controller';
import { authenticate2FAToken, authenticateToken, requireRole } from '../middleware/auth.middleware';
import { handleAvatarUpload } from '../middleware/upload.middleware';
import { validate, schemas } from '../middleware/validation.middleware';

const router = Router();

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});

const twoFALimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  '/register',
  registerLimiter,
  validate(schemas.register),
  authController.register
);

router.post(
  '/login',
  loginLimiter,
  validate(schemas.login),
  authController.login
);

router.post(
  '/verify-email',
  validate(schemas.verifyEmail),
  authController.verifyEmail
);

router.post(
  '/request-reset',
  loginLimiter,
  validate(schemas.requestPasswordReset),
  authController.requestPasswordReset
);

router.post(
  '/reset-password',
  loginLimiter,
  validate(schemas.resetPassword),
  authController.resetPassword
);

router.post(
  '/verify-2fa',
  authenticate2FAToken,
  twoFALimiter,
  validate(schemas.verify2FA),
  authController.verify2FA
);

router.post(
  '/refresh',
  authController.refreshToken
);

// PROTECTED ROUTES - AUTHENTICATION REQUIRED

router.post(
  '/2fa/setup',
  authenticateToken,
  authController.setup2FA
);

router.post(
  '/2fa/confirm',
  authenticateToken,
  twoFALimiter,
  validate(schemas.confirm2FA),
  authController.confirm2FA
);

router.post(
  '/2fa/disable',
  authenticateToken,
  validate(schemas.disable2FA),
  authController.disable2FA
);

router.post(
  '/change-password',
  authenticateToken,
  authController.changePassword
);

router.post(
  '/logout',
  authenticateToken,
  authController.logout
);

router.get(
  '/users/search',
  authenticateToken,
  authController.searchUsers
);

router.get(
  '/users',
  authenticateToken,
  authController.getUsersList
);

router.get(
  '/users/bulk/list',
  authController.getUsersBulk
);

router.get(
  '/users/:userId',
  authController.getUser
);

router.get(
  '/notifications/role-events',
  authenticateToken,
  authController.getRoleChangeNotifications
);

// ADMIN ROUTES

router.put(
  '/admin/users/:userId/role',
  authenticateToken,
  requireRole(['ADMIN']),
  authController.updateUserRole
);

router.put(
  '/admin/users/:userId',
  authenticateToken,
  requireRole(['ADMIN']),
  authController.updateUser
);

router.put(
  '/admin/users/:userId/deactivate',
  authenticateToken,
  requireRole(['ADMIN']),
  authController.deactivateUser
);

router.post(
  '/admin/users/:userId/reset-password',
  authenticateToken,
  requireRole(['ADMIN']),
  authController.adminResetPassword
);

router.post(
  '/admin/users',
  authenticateToken,
  requireRole(['ADMIN']),
  validate(schemas.adminCreateUser),
  authController.createUserByAdmin
);

router.delete(
  '/admin/users/:userId',
  authenticateToken,
  requireRole(['ADMIN']),
  authController.deleteUser
);

router.put(
  "/profile",
  authenticateToken,
  validate(schemas.updateProfile),
  authController.updateProfile
);

router.post(
  '/profile/avatar',
  authenticateToken,
  handleAvatarUpload,
  authController.uploadAvatar
);

export default router;