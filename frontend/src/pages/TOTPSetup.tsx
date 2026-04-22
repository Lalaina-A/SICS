import { useState } from "react";
import {
  Box,
  Typography,
  Button,
  TextField,
  Alert,
  CircularProgress,
  Divider,
  Paper,
  Chip,
  Stack,
  IconButton,
  Tooltip,
} from "@mui/material";
import LockIcon from "@mui/icons-material/Lock";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import { useAuthStore } from "../store/authStore";
import api from "../api/client";

type SetupStep = "idle" | "setup" | "done" | "disable";

export default function TOTPSetup() {
  const { user, setupTOTP, confirmTOTP } = useAuthStore();

  const [step, setStep] = useState<SetupStep>("idle");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Setup/confirm state
  const [secret, setSecret] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Disable state
  const [disablePassword, setDisablePassword] = useState("");
  const [disableSuccess, setDisableSuccess] = useState(false);

  const resetError = () => setError("");

  // ── Enable: fetch QR + secret from server ──────────────────────────────────
  const handleEnableClick = async () => {
    resetError();
    setLoading(true);
    try {
      const data = await setupTOTP();
      setSecret(data.secret);
      setQrCode(data.qrCode);
      setTotpCode("");
      setStep("setup");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Failed to start 2FA setup. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Confirm: validate code with server ─────────────────────────────────────
  const handleConfirm = async () => {
    if (totpCode.length < 6) {
      setError(
        "Please enter the full 6-digit code from your authenticator app.",
      );
      return;
    }
    resetError();
    setLoading(true);
    try {
      const data = await confirmTOTP(totpCode, secret);
      setBackupCodes(data.backupCodes ?? []);
      // Optimistically update the user in the store
      useAuthStore.setState((state) => ({
        user: state.user ? { ...state.user, totp_enabled: true } : null,
      }));
      setStep("done");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Verification failed. Make sure the code is current and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Disable: show password prompt ──────────────────────────────────────────
  const handleDisableClick = () => {
    resetError();
    setDisablePassword("");
    setDisableSuccess(false);
    setStep("disable");
  };

  const handleDisableSubmit = async () => {
    if (!disablePassword.trim()) {
      setError("Password is required to confirm disabling 2FA.");
      return;
    }
    resetError();
    setLoading(true);
    try {
      await api.post("/auth/2fa/disable", { password: disablePassword });
      useAuthStore.setState((state) => ({
        user: state.user ? { ...state.user, totp_enabled: false } : null,
      }));
      setDisableSuccess(true);
      setStep("idle");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "Failed to disable 2FA. Please check your password and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleCancel = () => {
    setStep("idle");
    resetError();
    setTotpCode("");
    setDisablePassword("");
  };

  // ────────────────────────────────────────────────────────────────────────────
  // STEP: idle — show enable / disable button
  // ────────────────────────────────────────────────────────────────────────────
  if (step === "idle") {
    return (
      <Box sx={{ maxWidth: 560 }}>
        <Typography variant="h5" sx={{ mb: 1, fontWeight: 700 }}>
          Two-Factor Authentication
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {user?.totp_enabled
            ? "2FA is currently enabled on your account. You will be prompted for an authenticator code on every login."
            : "Add an extra layer of security. After enabling, you will be prompted for a code from your authenticator app on each login."}
        </Typography>

        {disableSuccess && (
          <Alert severity="success" sx={{ mb: 3 }}>
            Two-factor authentication has been disabled on your account.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {user?.totp_enabled ? (
          <Button
            variant="outlined"
            color="error"
            startIcon={<LockOpenIcon />}
            onClick={handleDisableClick}
            disabled={loading}
          >
            Disable 2FA
          </Button>
        ) : (
          <Button
            variant="contained"
            startIcon={loading ? undefined : <LockIcon />}
            onClick={handleEnableClick}
            disabled={loading}
          >
            {loading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Enable 2FA"
            )}
          </Button>
        )}
      </Box>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // STEP: setup — QR code + secret + code input
  // ────────────────────────────────────────────────────────────────────────────
  if (step === "setup") {
    return (
      <Box sx={{ maxWidth: 540 }}>
        <Typography variant="h5" sx={{ mb: 0.5, fontWeight: 700 }}>
          Scan QR Code
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Open your authenticator app (Google Authenticator, Authy, 1Password,
          etc.) and scan the code below.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* QR Code image */}
        <Box
          sx={{
            display: "inline-flex",
            p: 2,
            mb: 3,
            bgcolor: "#ffffff",
            borderRadius: 2,
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          {qrCode ? (
            <img
              src={qrCode}
              alt="Scan this QR code with your authenticator app"
              style={{ width: 192, height: 192, display: "block" }}
            />
          ) : (
            <Box
              sx={{
                width: 192,
                height: 192,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CircularProgress />
            </Box>
          )}
        </Box>

        {/* Manual secret */}
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          Can't scan? Enter this setup key manually:
        </Typography>
        <Paper
          variant="outlined"
          sx={{
            px: 2,
            py: 1.5,
            mb: 3,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Typography
            component="span"
            sx={{
              fontFamily: "monospace",
              fontSize: "0.88rem",
              letterSpacing: "0.12em",
              wordBreak: "break-all",
              flex: 1,
              userSelect: "all",
            }}
          >
            {secret}
          </Typography>
          <Tooltip title={copied ? "Copied!" : "Copy to clipboard"}>
            <IconButton
              size="small"
              onClick={handleCopySecret}
              color={copied ? "success" : "default"}
            >
              {copied ? (
                <CheckIcon fontSize="small" />
              ) : (
                <ContentCopyIcon fontSize="small" />
              )}
            </IconButton>
          </Tooltip>
        </Paper>

        <Divider sx={{ mb: 3 }} />

        {/* Code verification */}
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Enter the 6-digit code your app shows now to confirm setup:
        </Typography>
        <TextField
          fullWidth
          label="Authenticator Code"
          value={totpCode}
          onChange={(e) => {
            resetError();
            setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
          }}
          inputProps={{ maxLength: 6, inputMode: "numeric", pattern: "[0-9]*" }}
          placeholder="000 000"
          autoFocus
          sx={{ mb: 3 }}
        />

        <Stack direction="row" spacing={2}>
          <Button
            variant="contained"
            onClick={handleConfirm}
            disabled={loading || totpCode.length < 6}
          >
            {loading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Confirm & Enable"
            )}
          </Button>
          <Button variant="text" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
        </Stack>
      </Box>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // STEP: done — success + backup codes
  // ────────────────────────────────────────────────────────────────────────────
  if (step === "done") {
    return (
      <Box sx={{ maxWidth: 560 }}>
        <Alert severity="success" sx={{ mb: 3 }}>
          Two-factor authentication is now <strong>enabled</strong> on your
          account. You'll be asked for a code each time you log in.
        </Alert>

        <Typography variant="h6" sx={{ mb: 1, fontWeight: 700 }}>
          Save Your Backup Codes
        </Typography>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Store these codes somewhere safe (password manager, printed copy).
          Each code can be used <strong>once</strong> to regain access if you
          lose your authenticator device. They will not be shown again.
        </Alert>

        {backupCodes.length > 0 && (
          <Paper
            variant="outlined"
            sx={{
              p: 2.5,
              mb: 3,
              borderRadius: 2,
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? "rgba(255,255,255,0.03)"
                  : "rgba(0,0,0,0.02)",
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              {backupCodes.map((code) => (
                <Chip
                  key={code}
                  label={code}
                  variant="outlined"
                  sx={{
                    fontFamily: "monospace",
                    fontSize: "0.8rem",
                    letterSpacing: "0.08em",
                  }}
                />
              ))}
            </Box>
          </Paper>
        )}

        <Button variant="contained" onClick={() => setStep("idle")}>
          Done
        </Button>
      </Box>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // STEP: disable — password confirmation
  // ────────────────────────────────────────────────────────────────────────────
  if (step === "disable") {
    return (
      <Box sx={{ maxWidth: 440 }}>
        <Typography variant="h5" sx={{ mb: 1, fontWeight: 700 }}>
          Disable Two-Factor Authentication
        </Typography>
        <Alert severity="warning" sx={{ mb: 3 }}>
          Removing 2FA will make your account less secure. Enter your current
          password to confirm.
        </Alert>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          fullWidth
          label="Current Password"
          type="password"
          value={disablePassword}
          onChange={(e) => {
            resetError();
            setDisablePassword(e.target.value);
          }}
          autoFocus
          sx={{ mb: 3 }}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleDisableSubmit();
          }}
        />

        <Stack direction="row" spacing={2}>
          <Button
            variant="contained"
            color="error"
            onClick={handleDisableSubmit}
            disabled={loading || !disablePassword.trim()}
          >
            {loading ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Disable 2FA"
            )}
          </Button>
          <Button variant="text" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
        </Stack>
      </Box>
    );
  }

  return null;
}
