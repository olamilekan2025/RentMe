
import { Router } from "express";

import {
  register,
  registerLandlord,
  registerAgent,
  login,
  refresh,
  logout,
  getCurrentUser,
  forgotPassword,
  resetPasswordHandler,
  verifyEmailHandler,
  resendVerification,
  updateMe,
  changePassword,
  getNotificationPreferences,
  updateNotificationPreferences,
  listSessions,
  revokeSession,
  revokeOtherSessions,
} from "../controllers/auth.controller";

import { authenticate } from "../middleware/authenticate";
import {
  registrationRateLimit,
  loginRateLimit,
  passwordResetRateLimit,
  verificationRateLimit,
} from "../middleware/rate-limit";

const router = Router();

router.post("/register", registrationRateLimit, register);
router.post("/register/landlord", registrationRateLimit, registerLandlord);
router.post("/register/agent", registrationRateLimit, registerAgent);
router.post("/login", loginRateLimit, login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/forgot-password", passwordResetRateLimit, forgotPassword);
router.post("/reset-password", passwordResetRateLimit, resetPasswordHandler);
router.post("/verify-email", verificationRateLimit, verifyEmailHandler);
router.post("/resend-verification", verificationRateLimit, resendVerification);

// Protected routes
router.get("/me", authenticate, getCurrentUser);
router.patch("/me", authenticate, updateMe);
router.post("/change-password", authenticate, changePassword);
router.get("/notification-preferences", authenticate, getNotificationPreferences);
router.patch("/notification-preferences", authenticate, updateNotificationPreferences);
router.get("/sessions", authenticate, listSessions);
router.delete("/sessions/:id", authenticate, revokeSession);
router.post("/sessions/revoke-others", authenticate, revokeOtherSessions);

export default router;
