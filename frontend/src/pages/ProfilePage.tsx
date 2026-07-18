import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  Avatar,
  useTheme,
  Grid,
  TextField,
  Button,
  IconButton,
  Snackbar,
  Alert,
  CircularProgress,
  Tooltip,
  Divider,
} from "@mui/material";
import {
  useState,
  useRef,
  type ReactNode,
  type SyntheticEvent,
  type ChangeEvent,
} from "react";
import { useAuthStore, type AuthUser } from "../store/authStore";
import TOTPSetup from "./TOTPSetup";
import LockPersonIcon from "@mui/icons-material/LockPerson";
import PersonIcon from "@mui/icons-material/Person";
import SecurityIcon from "@mui/icons-material/Security";
import EmailIcon from "@mui/icons-material/Email";
import BadgeIcon from "@mui/icons-material/Badge";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import KeyIcon from "@mui/icons-material/Key";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import PhoneIcon from "@mui/icons-material/Phone";
import api from "../api/client";

interface TabPanelProps {
  children?: ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <Box
      role="tabpanel"
      hidden={value !== index}
      id={`profile-tabpanel-${index}`}
      aria-labelledby={`profile-tab-${index}`}
      sx={{ flex: 1, height: "100%", overflow: "auto", p: 3 }}
      {...other}
    >
      {value === index && children}
    </Box>
  );
}

function a11yProps(index: number) {
  return {
    id: `profile-tab-${index}`,
    "aria-controls": `profile-tabpanel-${index}`,
  };
}

interface SnackbarState {
  open: boolean;
  message: string;
  severity: "success" | "error" | "info";
}

export default function ProfilePage() {
  const theme = useTheme();
  const { user } = useAuthStore();
  const [tabValue, setTabValue] = useState(0);

  // ── Edit mode state ────────────────────────────────────────────────────────
  const [editMode, setEditMode] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [saving, setSaving] = useState(false);

  // ── Avatar upload state ────────────────────────────────────────────────────
  const [avatarLoading, setAvatarLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Change password state ──────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  // ── Snackbar ───────────────────────────────────────────────────────────────
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
    severity: "success",
  });

  const showSnackbar = (
    message: string,
    severity: SnackbarState["severity"] = "success",
  ) => setSnackbar({ open: true, message, severity });

  const closeSnackbar = () => setSnackbar((prev) => ({ ...prev, open: false }));

  const extractUserFromResponse = (payload: any): Partial<AuthUser> | null => {
    if (!payload || typeof payload !== "object") return null;

    const responseData = payload.data ?? payload;
    const user = responseData?.user ?? responseData;
    if (!user || typeof user !== "object") return null;

    const avatarUrl =
      user.avatar_url ??
      user.avatarUrl ??
      user.avatar ??
      responseData?.avatar_url ??
      responseData?.avatarUrl ??
      responseData?.avatar;

    return {
      ...user,
      ...(avatarUrl ? { avatar_url: avatarUrl, avatar: avatarUrl } : {}),
    } as Partial<AuthUser>;
  };

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleTabChange = (_event: SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleEditClick = () => {
    setEditUsername(user?.username ?? "");
    setEditEmail(user?.email ?? "");
    setEditPhone(user?.employee_profile?.phone ?? "");
    setEditMode(true);
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setEditUsername("");
    setEditEmail("");
    setEditPhone("");
  };

  const handleChangePassword = async () => {
    if (!currentPassword.trim() || !newPassword.trim()) {
      showSnackbar("Please fill in all fields.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showSnackbar("New passwords do not match.", "error");
      return;
    }
    if (newPassword.length < 8 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(newPassword)) {
      showSnackbar("Password must be at least 8 characters with uppercase, lowercase, numbers, and special characters.", "error");
      return;
    }

    setPasswordSaving(true);
    try {
      await api.post("/auth/change-password", {
        currentPassword,
        newPassword,
      });
      showSnackbar("Password changed successfully.", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      showSnackbar(err?.response?.data?.message || "Failed to change password.", "error");
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleSave = async () => {
    if (!editUsername.trim() && !editEmail.trim() && !editPhone.trim()) {
      showSnackbar("No changes to save.", "info");
      setEditMode(false);
      return;
    }

    setSaving(true);
    try {
      const payload: { username?: string; email?: string; phone?: string } = {};
      if (editUsername.trim() && editUsername.trim() !== user?.username) {
        payload.username = editUsername.trim();
      }
      if (editEmail.trim() && editEmail.trim() !== user?.email) {
        payload.email = editEmail.trim();
      }
      if (editPhone.trim() !== (user?.employee_profile?.phone ?? "")) {
        payload.phone = editPhone.trim();
      }

      if (Object.keys(payload).length === 0) {
        showSnackbar("No changes to save.", "info");
        setEditMode(false);
        return;
      }

      const response = await api.put("/auth/profile", payload);
      const updatedUser = extractUserFromResponse(response.data);

      if (!updatedUser) {
        throw new Error("Invalid profile update response");
      }

      // Persist updated user in the store and localStorage
      useAuthStore.setState((state) => {
        const merged = {
          ...(state.user ?? {}),
          ...updatedUser,
        } as AuthUser;
        localStorage.setItem("user", JSON.stringify(merged));
        return { user: merged };
      });

      setEditMode(false);
      showSnackbar("Profile updated successfully.");
    } catch (err: any) {
      showSnackbar(
        err.response?.data?.detail ||
          err.message ||
          "Failed to save profile. Please try again.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset so the same file can be re-selected if needed
    e.target.value = "";

    setAvatarLoading(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);

      const response = await api.post("/auth/profile/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const updatedUser = extractUserFromResponse(response.data);

      if (!updatedUser) {
        throw new Error("Invalid avatar upload response");
      }

      useAuthStore.setState((state) => {
        const merged = {
          ...(state.user ?? {}),
          ...updatedUser,
        } as AuthUser;
        localStorage.setItem("user", JSON.stringify(merged));
        return { user: merged };
      });

      showSnackbar("Avatar updated successfully.");
    } catch (err: any) {
      showSnackbar(
        err.response?.data?.detail ||
          err.message ||
          "Avatar upload failed. Please try again.",
        "error",
      );
    } finally {
      setAvatarLoading(false);
    }
  };

  // ── Derived helpers ────────────────────────────────────────────────────────
  const employeeName =
    user?.employee_profile?.display_name?.trim() ||
    [user?.employee_profile?.first_name, user?.employee_profile?.last_name]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    user?.username ||
    "User";
  const avatarInitial = employeeName.charAt(0).toUpperCase();

  const infoCardSx = {
    p: 2.5,
    borderRadius: "12px",
    display: "flex",
    alignItems: "flex-start",
    gap: 2,
    bgcolor:
      theme.palette.mode === "dark"
        ? "rgba(255,255,255,0.02)"
        : "rgba(0,0,0,0.01)",
  };

  return (
    <Box sx={{ display: "flex", height: "100%", gap: 3 }}>
      {/* ── Profile Sidebar ─────────────────────────────────────────────── */}
      <Paper
        sx={{
          width: 280,
          display: "flex",
          flexDirection: "column",
          borderRadius: "16px",
          overflow: "hidden",
          border: `1px solid ${theme.palette.divider}`,
        }}
        elevation={0}
      >
        {/* Avatar + name block */}
        <Box
          sx={{
            p: 3,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            borderBottom: `1px solid ${theme.palette.divider}`,
            backgroundColor:
              theme.palette.mode === "dark"
                ? "rgba(255,255,255,0.02)"
                : "rgba(0,0,0,0.02)",
            position: "relative",
          }}
        >
          {/* Avatar with optional camera overlay */}
          <Box sx={{ position: "relative", mb: 2 }}>
            <Avatar
              src={user?.avatar_url ?? user?.avatar ?? undefined}
              sx={{
                width: 80,
                height: 80,
                bgcolor: theme.palette.primary.main,
                fontSize: 32,
                fontWeight: 700,
              }}
            >
              {/* Shown only when no src image */}
              {!user?.avatar_url && !user?.avatar && avatarInitial}
            </Avatar>

            {/* Camera button overlay */}
            <Tooltip title="Upload avatar">
              <IconButton
                size="small"
                onClick={handleAvatarButtonClick}
                disabled={avatarLoading}
                sx={{
                  position: "absolute",
                  bottom: -4,
                  right: -4,
                  bgcolor: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  width: 28,
                  height: 28,
                  "&:hover": {
                    bgcolor: theme.palette.action.hover,
                  },
                }}
              >
                {avatarLoading ? (
                  <CircularProgress size={14} />
                ) : (
                  <PhotoCameraIcon sx={{ fontSize: 14 }} />
                )}
              </IconButton>
            </Tooltip>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleAvatarFileChange}
            />
          </Box>

          <Typography variant="h6" sx={{ textAlign: "center" }}>
            {employeeName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.employee_profile?.job_title || user?.email || "user@example.com"}
          </Typography>
          <Box sx={{ mt: 2, display: "flex", gap: 1 }}>
            <Box
              sx={{
                px: 1.5,
                py: 0.5,
                borderRadius: "100px",
                backgroundColor: theme.palette.primary.main,
                color: "white",
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              {user?.role || "USER"}
            </Box>
          </Box>
        </Box>

        {/* Vertical tabs */}
        <Tabs
          orientation="vertical"
          variant="scrollable"
          value={tabValue}
          onChange={handleTabChange}
          sx={{
            flex: 1,
            borderRight: 1,
            borderColor: "divider",
            "& .MuiTab-root": {
              alignItems: "flex-start",
              textAlign: "left",
              px: 3,
              py: 2,
              minHeight: 56,
              textTransform: "none",
              fontSize: "0.95rem",
              fontWeight: 500,
            },
            "& .Mui-selected": {
              backgroundColor:
                theme.palette.mode === "dark"
                  ? "rgba(255,255,255,0.05)"
                  : "rgba(0,0,0,0.03)",
            },
          }}
        >
          <Tab
            icon={<PersonIcon />}
            iconPosition="start"
            label="General Profile"
            {...a11yProps(0)}
          />
          <Tab
            icon={<LockPersonIcon />}
            iconPosition="start"
            label="2FA Setup"
            {...a11yProps(1)}
          />
          <Tab
            icon={<KeyIcon />}
            iconPosition="start"
            label="Change Password"
            {...a11yProps(2)}
          />
          <Tab
            icon={<SecurityIcon />}
            iconPosition="start"
            label="Security Sessions"
            {...a11yProps(3)}
          />
        </Tabs>
      </Paper>

      {/* ── Main Content Area ────────────────────────────────────────────── */}
      <Paper
        sx={{
          flex: 1,
          borderRadius: "16px",
          display: "flex",
          flexDirection: "column",
          border: `1px solid ${theme.palette.divider}`,
          overflow: "hidden",
        }}
        elevation={0}
      >
        {/* ── Tab 0: General Profile ─────────────────────────────────── */}
        <CustomTabPanel value={tabValue} index={0}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 4,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              General Profile
            </Typography>

            {!editMode ? (
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={handleEditClick}
                size="small"
              >
                Edit Profile
              </Button>
            ) : (
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button
                  variant="contained"
                  startIcon={
                    saving ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <SaveIcon />
                    )
                  }
                  onClick={handleSave}
                  disabled={saving}
                  size="small"
                >
                  {saving ? "Saving…" : "Save"}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<CancelIcon />}
                  onClick={handleCancelEdit}
                  disabled={saving}
                  size="small"
                  color="inherit"
                >
                  Cancel
                </Button>
              </Box>
            )}
          </Box>

          {/* ── Avatar upload section (edit mode) ──────────────────── */}
          {editMode && (
            <>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2.5,
                  mb: 3,
                  p: 2,
                  borderRadius: "12px",
                  bgcolor:
                    theme.palette.mode === "dark"
                      ? "rgba(255,255,255,0.02)"
                      : "rgba(0,0,0,0.01)",
                  border: `1px dashed ${theme.palette.divider}`,
                }}
              >
                <Avatar
                  src={user?.avatar_url ?? user?.avatar ?? undefined}
                  sx={{
                    width: 56,
                    height: 56,
                    bgcolor: theme.palette.primary.main,
                    fontSize: 22,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {!user?.avatar_url && !user?.avatar && avatarInitial}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                    Profile Picture
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                  >
                    JPG, PNG or WebP · Max 5 MB
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={
                      avatarLoading ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <PhotoCameraIcon />
                      )
                    }
                    onClick={handleAvatarButtonClick}
                    disabled={avatarLoading}
                  >
                    {avatarLoading ? "Uploading…" : "Upload Avatar"}
                  </Button>
                </Box>
              </Box>
              <Divider sx={{ mb: 3 }} />
            </>
          )}

          {/* ── Info grid ──────────────────────────────────────────── */}
          <Grid container spacing={3} sx={{ maxWidth: 800 }}>
            {/* Username */}
            <Grid item xs={12} md={6}>
              {editMode ? (
                <TextField
                  fullWidth
                  label="Username"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <BadgeIcon
                        sx={{
                          color: theme.palette.primary.main,
                          mr: 1,
                          fontSize: 20,
                        }}
                      />
                    ),
                  }}
                  disabled={saving}
                />
              ) : (
                <Paper sx={infoCardSx} elevation={0}>
                  <BadgeIcon
                    sx={{
                      color: theme.palette.primary.main,
                      mt: 0.5,
                    }}
                  />
                  <Box>
                    <Typography
                      variant="subtitle2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Username
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {user?.username || "N/A"}
                    </Typography>
                  </Box>
                </Paper>
              )}
            </Grid>

            {/* Email */}
            <Grid item xs={12} md={6}>
              {editMode ? (
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <EmailIcon
                        sx={{
                          color: theme.palette.primary.main,
                          mr: 1,
                          fontSize: 20,
                        }}
                      />
                    ),
                  }}
                  disabled={saving}
                />
              ) : (
                <Paper sx={infoCardSx} elevation={0}>
                  <EmailIcon
                    sx={{
                      color: theme.palette.primary.main,
                      mt: 0.5,
                    }}
                  />
                  <Box>
                    <Typography
                      variant="subtitle2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Email
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {user?.email || "N/A"}
                    </Typography>
                  </Box>
                </Paper>
              )}
            </Grid>

            {/* Phone */}
            <Grid item xs={12} md={6}>
              {editMode ? (
                <TextField
                  fullWidth
                  label="Phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <PhoneIcon
                        sx={{
                          color: theme.palette.primary.main,
                          mr: 1,
                          fontSize: 20,
                        }}
                      />
                    ),
                  }}
                  disabled={saving}
                />
              ) : (
                <Paper sx={infoCardSx} elevation={0}>
                  <PhoneIcon
                    sx={{
                      color: theme.palette.primary.main,
                      mt: 0.5,
                    }}
                  />
                  <Box>
                    <Typography
                      variant="subtitle2"
                      color="text.secondary"
                      gutterBottom
                    >
                      Phone
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      {user?.employee_profile?.phone || "N/A"}
                    </Typography>
                  </Box>
                </Paper>
              )}
            </Grid>

            {/* Role — always read-only */}
            <Grid item xs={12} md={6}>
              <Paper sx={infoCardSx} elevation={0}>
                <VerifiedUserIcon
                  sx={{
                    color: theme.palette.primary.main,
                    mt: 0.5,
                  }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Role
                  </Typography>
                  <Box
                    sx={{
                      display: "inline-block",
                      px: 1.5,
                      py: 0.5,
                      borderRadius: "100px",
                      backgroundColor: `${theme.palette.primary.main}20`,
                      color: theme.palette.primary.main,
                      fontSize: "0.8rem",
                      fontWeight: 700,
                    }}
                  >
                    {user?.role || "USER"}
                  </Box>
                </Box>
              </Paper>
            </Grid>

            {/* Clearance Level — always read-only */}
            <Grid item xs={12} md={6}>
              <Paper sx={infoCardSx} elevation={0}>
                <KeyIcon
                  sx={{
                    color: theme.palette.primary.main,
                    mt: 0.5,
                  }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Clearance Level
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    Level {user?.clearance_level || "1"}
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={infoCardSx} elevation={0}>
                <BadgeIcon
                  sx={{
                    color: theme.palette.primary.main,
                    mt: 0.5,
                  }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Employee ID
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {user?.employee_profile?.employee_id || "N/A"}
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={infoCardSx} elevation={0}>
                <PersonIcon
                  sx={{
                    color: theme.palette.primary.main,
                    mt: 0.5,
                  }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Position
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {user?.employee_profile?.job_title || "N/A"}
                  </Typography>
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={infoCardSx} elevation={0}>
                <VerifiedUserIcon
                  sx={{
                    color: theme.palette.primary.main,
                    mt: 0.5,
                  }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Department
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {user?.employee_profile?.department || "N/A"}
                  </Typography>
                  {user?.employee_profile?.team && (
                    <Typography variant="body2" color="text.secondary">
                      {user.employee_profile.team}
                    </Typography>
                  )}
                </Box>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={infoCardSx} elevation={0}>
                <KeyIcon
                  sx={{
                    color: theme.palette.primary.main,
                    mt: 0.5,
                  }}
                />
                <Box>
                  <Typography
                    variant="subtitle2"
                    color="text.secondary"
                    gutterBottom
                  >
                    Office
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {user?.employee_profile?.office_location || "N/A"}
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </CustomTabPanel>

        {/* ── Tab 1: 2FA Setup ───────────────────────────────────────── */}
        <CustomTabPanel value={tabValue} index={1}>
          <Box
            sx={{
              maxWidth: "100%",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <TOTPSetup />
          </Box>
        </CustomTabPanel>

        {/* ── Tab 2: Change Password ────────────────────────────────── */}
        <CustomTabPanel value={tabValue} index={2}>
          <Typography variant="h5" sx={{ mb: 3 }}>
            Change Password
          </Typography>
          <Box sx={{ maxWidth: 400, display: "flex", flexDirection: "column", gap: 2.5 }}>
            <TextField
              label="Current Password"
              type="password"
              fullWidth
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <TextField
              label="New Password"
              type="password"
              fullWidth
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              helperText="Min 8 chars: uppercase, lowercase, number, special character"
              FormHelperTextProps={{ sx: { fontSize: "0.75rem" } }}
            />
            <TextField
              label="Confirm New Password"
              type="password"
              fullWidth
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <Button
              variant="contained"
              disabled={passwordSaving || !currentPassword || !newPassword || !confirmPassword}
              onClick={handleChangePassword}
              sx={{ alignSelf: "flex-start", mt: 1, textTransform: "none" }}
            >
              {passwordSaving ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
              {passwordSaving ? "Saving..." : "Change Password"}
            </Button>
          </Box>
        </CustomTabPanel>

        {/* ── Tab 3: Security Sessions ───────────────────────────────── */}
        <CustomTabPanel value={tabValue} index={3}>
          <Typography variant="h5" sx={{ mb: 3 }}>
            Login Sessions &amp; Security
          </Typography>
          <Typography variant="body2" color="text.secondary">
            No active alternate sessions currently detected.
          </Typography>
        </CustomTabPanel>
      </Paper>

      {/* ── Snackbar feedback ───────────────────────────────────────────── */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={closeSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={closeSnackbar}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
