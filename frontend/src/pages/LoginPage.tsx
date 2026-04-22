import { useState, type FormEvent } from "react";
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Link,
  Alert,
  CircularProgress,
  Divider,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import LockPersonIcon from "@mui/icons-material/LockPerson";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, verifyTOTP } = useAuthStore();

  // Credentials step
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // 2FA step
  const [totpCode, setTotpCode] = useState("");
  const [showTOTP, setShowTOTP] = useState(false);

  // Shared UI state
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ── Step 1: email + password ───────────────────────────────────────────────
  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);

      // Inspect store state synchronously after the call resolves
      const { pendingTwoFA } = useAuthStore.getState();

      if (pendingTwoFA) {
        setShowTOTP(true);
      } else {
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Login failed. Please check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: TOTP code verification ────────────────────────────────────────
  const handleTOTPSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await verifyTOTP(totpCode);
      navigate("/dashboard");
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Verification failed. Check the code and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset back to credentials form
  const handleBack = () => {
    useAuthStore.setState({ pendingTwoFA: false, twoFAToken: null });
    setShowTOTP(false);
    setTotpCode("");
    setError("");
  };

  // ── 2FA step UI ───────────────────────────────────────────────────────────
  if (showTOTP) {
    return (
      <Container
        maxWidth="sm"
        sx={{ display: "flex", alignItems: "center", minHeight: "100vh" }}
      >
        <Paper elevation={3} sx={{ p: 4, width: "100%" }}>
          {/* Header */}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              mb: 3,
            }}
          >
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: "50%",
                bgcolor: "primary.main",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                mb: 2,
              }}
            >
              <LockPersonIcon sx={{ color: "white", fontSize: 28 }} />
            </Box>
            <Typography
              variant="h5"
              component="h1"
              fontWeight={700}
              gutterBottom
            >
              Two-Factor Authentication
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center">
              Enter the 6-digit code from your authenticator app to complete
              sign-in.
            </Typography>
          </Box>

          <Divider sx={{ mb: 3 }} />

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleTOTPSubmit}>
            <TextField
              fullWidth
              label="Authenticator Code"
              value={totpCode}
              onChange={(e) => {
                setError("");
                setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              }}
              margin="normal"
              inputProps={{
                maxLength: 6,
                inputMode: "numeric",
                pattern: "[0-9]*",
              }}
              placeholder="000000"
              autoFocus
              required
              helperText="Open your authenticator app and enter the current code."
            />

            <Button
              fullWidth
              variant="contained"
              color="primary"
              type="submit"
              sx={{ mt: 3, mb: 1.5 }}
              disabled={loading || totpCode.length < 6}
            >
              {loading ? (
                <CircularProgress size={24} color="inherit" />
              ) : (
                "Verify & Sign In"
              )}
            </Button>
          </form>

          {/* Back link */}
          <Box sx={{ textAlign: "center", mt: 1 }}>
            <Link
              component="button"
              variant="body2"
              onClick={loading ? undefined : handleBack}
              sx={{
                cursor: loading ? "default" : "pointer",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                color: "text.secondary",
                opacity: loading ? 0.4 : 1,
                pointerEvents: loading ? "none" : "auto",
                "&:hover": {
                  color: loading ? "text.secondary" : "primary.main",
                },
              }}
            >
              <ArrowBackIcon sx={{ fontSize: 16 }} />
              Back to login
            </Link>
          </Box>
        </Paper>
      </Container>
    );
  }

  // ── Credentials step UI ───────────────────────────────────────────────────
  return (
    <Container
      maxWidth="sm"
      sx={{ display: "flex", alignItems: "center", minHeight: "100vh" }}
    >
      <Paper elevation={3} sx={{ p: 4, width: "100%" }}>
        <Typography
          variant="h4"
          component="h1"
          gutterBottom
          align="center"
          sx={{ mb: 3 }}
        >
          SICS Login
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleLoginSubmit}>
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
            required
            autoComplete="email"
            autoFocus
          />

          <TextField
            fullWidth
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
            required
            autoComplete="current-password"
          />

          <Button
            fullWidth
            variant="contained"
            color="primary"
            type="submit"
            sx={{ mt: 3, mb: 2 }}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : "Login"}
          </Button>
        </form>

        <Box sx={{ textAlign: "center", mt: 2 }}>
          <Typography variant="body2">
            Don't have an account?{" "}
            <Link
              component="button"
              variant="body2"
              onClick={() => navigate("/signup")}
              sx={{ cursor: "pointer", textDecoration: "none" }}
            >
              Sign up here
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
};

export default LoginPage;
