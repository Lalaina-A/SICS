import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import {
  Box,
  CssBaseline,
  ThemeProvider,
  createTheme,
  useMediaQuery,
  IconButton,
  Avatar,
  Typography,
  Tooltip,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from "@mui/material";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import PaletteIcon from "@mui/icons-material/Palette";
import LogoutIcon from "@mui/icons-material/Logout";
import { useAuthStore } from "./store/authStore";
import { useEffect, useState, useMemo } from "react";

// Pages
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import Dashboard from "./pages/Dashboard";
import ChatPage from "./pages/ChatPage";
import RAGChat from "./pages/RAGChat";
import DocumentUpload from "./pages/DocumentUpload";
import DocumentManager from "./pages/DocumentManager";
import UserManagement from "./pages/UserManagement";
import GapAnalysis from "./pages/GapAnalysis";
import AdminDashboard from "./pages/AdminDashboard";
import ProfilePage from "./pages/ProfilePage";
import UserProfilePage from "./pages/UserProfilePage";
import EmployeeDirectory from "./pages/EmployeeDirectory";
import LogoutPage from "./pages/LogoutPage";

// Unimplemented frontend capabilities placeholders
import TOTPSetup from "./pages/TOTPSetup";
import ChannelsManager from "./pages/ChannelsManager";
import AuditLogs from "./pages/AuditLogs";
import QueryHistory from "./pages/QueryHistory";

import FeedbackViewer from "./pages/FeedbackViewer";

// Components
import { Sidebar } from "./components/Sidebar";

const THEME_PRESETS = [
  { name: "Default", primary: "#6750a4", darkPrimary: "#d0bcff" },
  { name: "Blue", primary: "#1976d2", darkPrimary: "#90caf9" },
  { name: "Green", primary: "#2e7d32", darkPrimary: "#81c784" },
  { name: "Rose", primary: "#e91e63", darkPrimary: "#f48fb1" },
];

function AppContent({
  toggleTheme,
  isDarkMode,
  theme,
  setThemeColorPreset,
  currentPresetIndex,
}: {
  toggleTheme: () => void;
  isDarkMode: boolean;
  theme: any;
  setThemeColorPreset: (idx: number) => void;
  currentPresetIndex: number;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();

  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);

  // Handle mobile responsive sidebar behavior
  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
    }
  }, [isMobile, location.pathname]);

  const showSidebar =
    !location.pathname.startsWith("/login") &&
    !location.pathname.startsWith("/signup");

  // Responsive sidebar configuration
  const sidebarWidth = isMobile ? 0 : sidebarOpen ? 280 : 88;

  const [themeAnchorEl, setThemeAnchorEl] = useState<null | HTMLElement>(null);
  const openThemeMenu = Boolean(themeAnchorEl);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  // Role color mapping
  const getRoleColor = (role?: string) => {
    switch (role) {
      case "ADMIN":
        return "#d32f2f";
      case "MANAGER":
        return "#f57c00";
      case "USER":
        return "#388e3c";
      default:
        return "#6750a4";
    }
  };

  // Clearance level color mapping
  const getClearanceColor = (level?: number) => {
    if (!level) return "#999999";
    if (level >= 4) return "#d32f2f";
    if (level === 3) return "#f57c00";
    if (level === 2) return "#fbc02d";
    return "#388e3c";
  };

  const getClearanceLabel = (level?: number) => {
    switch (level) {
      case 4:
        return "SECRET";
      case 3:
        return "CONFIDENTIAL";
      case 2:
        return "INTERNAL";
      case 1:
        return "PUBLIC";
      default:
        return "UNCLASSIFIED";
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
        backgroundColor: theme.palette.background.default,
      }}
    >
      {showSidebar && <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />}
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          ml: showSidebar ? `${sidebarWidth}px` : 0,
          transition: "margin-left 220ms cubic-bezier(0.2, 0, 0, 1)",
        }}
      >
        {showSidebar && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              p: 2.5,
              backgroundColor: theme.palette.background.default,
              borderBottom: `1px solid ${theme.palette.divider}`,
              backdropFilter: "blur(10px)",
              background: isDarkMode
                ? "linear-gradient(135deg, rgba(18,18,18,0.95) 0%, rgba(30,30,30,0.5) 100%)"
                : "linear-gradient(135deg, rgba(248,249,250,0.95) 0%, rgba(255,255,255,0.5) 100%)",
              gap: 2,
              position: "sticky",
              top: 0,
              zIndex: 10,
            }}
          >
            {/* Left side - User Info */}
            <Box
              onClick={() => navigate("/profile")}
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                cursor: "pointer",
              }}
            >
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: theme.palette.primary.main,
                  fontSize: 16,
                  fontWeight: 700,
                  transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                  "&:hover": {
                    transform: "scale(1.05)",
                    boxShadow: isDarkMode
                      ? "0 4px 12px rgba(208,188,255,0.2)"
                      : "0 4px 12px rgba(103,80,164,0.2)",
                  },
                }}
              >
                {user?.username?.charAt(0).toUpperCase() || "U"}
              </Avatar>
              <Box sx={{ textAlign: "left" }}>
                <Typography
                  sx={{
                    fontSize: "1.6rem",
                    fontWeight: 800,
                    color: theme.palette.text.primary,
                    letterSpacing: "-0.5px",
                    textAlign: "left",
                    lineHeight: 1,
                  }}
                >
                  {user?.username || "User"}
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    gap: 1,
                    mt: 0.5,
                    justifyContent: "flex-start",
                  }}
                >
                  <Box
                    sx={{
                      px: 0.6,
                      py: 0.1,
                      borderRadius: "100px",
                      backgroundColor: getRoleColor(user?.role),
                      color: "white",
                      fontSize: "0.55rem",
                      fontWeight: 800,
                      letterSpacing: "0.3px",
                      transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                      boxShadow: `0 2px 8px ${getRoleColor(user?.role)}40`,
                    }}
                  >
                    {user?.role || "USER"}
                  </Box>
                  <Box
                    sx={{
                      px: 0.6,
                      py: 0.1,
                      borderRadius: "100px",
                      backgroundColor: getClearanceColor(user?.clearance_level),
                      color: "white",
                      fontSize: "0.55rem",
                      fontWeight: 800,
                      letterSpacing: "0.3px",
                      transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                      boxShadow: `0 2px 8px ${getClearanceColor(user?.clearance_level)}40`,
                    }}
                  >
                    {getClearanceLabel(user?.clearance_level)}
                  </Box>
                </Box>
              </Box>
            </Box>
            {/* Right side - Theme & Menu Toggle */}
            <Box sx={{ display: "flex", gap: 1 }}>
              <Tooltip title="Change Theme Palette">
                <IconButton
                  onClick={(e) => setThemeAnchorEl(e.currentTarget)}
                  sx={{
                    borderRadius: "100px",
                    border: `1.5px solid ${theme.palette.divider}`,
                    backgroundColor: isDarkMode
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(103,80,164,0.08)",
                    color: theme.palette.text.secondary,
                    width: 44,
                    height: 44,
                  }}
                >
                  <PaletteIcon />
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={themeAnchorEl}
                open={openThemeMenu}
                onClose={() => setThemeAnchorEl(null)}
                slotProps={{
                  paper: { sx: { borderRadius: "12px", minWidth: 200 } },
                }}
              >
                {THEME_PRESETS.map((preset, idx) => (
                  <MenuItem
                    key={preset.name}
                    selected={idx === currentPresetIndex}
                    onClick={() => {
                      setThemeColorPreset(idx);
                      setThemeAnchorEl(null);
                    }}
                    sx={{ display: "flex", gap: 2 }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        borderRadius: "50%",
                        bgcolor: isDarkMode
                          ? preset.darkPrimary
                          : preset.primary,
                      }}
                    />
                    <Typography>{preset.name}</Typography>
                  </MenuItem>
                ))}
              </Menu>
              <IconButton
                onClick={toggleTheme}
                sx={{
                  borderRadius: "100px",
                  border: `1.5px solid ${theme.palette.divider}`,
                  backgroundColor: isDarkMode
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(103,80,164,0.08)",
                  color: theme.palette.text.secondary,
                  transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                  width: 44,
                  height: 44,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  "&:hover": {
                    backgroundColor: isDarkMode
                      ? "rgba(255,255,255,0.12)"
                      : "rgba(103,80,164,0.12)",
                    transform: "scale(1.08) rotate(20deg)",
                    boxShadow: isDarkMode
                      ? "0 4px 16px rgba(0,0,0,0.3)"
                      : "0 4px 16px rgba(103,80,164,0.15)",
                  },
                  "&:active": {
                    transform: "scale(0.96)",
                  },
                }}
              >
                {isDarkMode ? (
                  <Brightness7Icon
                    sx={{ transition: "transform 0.4s ease-in-out" }}
                  />
                ) : (
                  <Brightness4Icon
                    sx={{ transition: "transform 0.4s ease-in-out" }}
                  />
                )}
              </IconButton>
              <Tooltip title="Logout">
                <IconButton
                  onClick={() => setLogoutDialogOpen(true)}
                  sx={{
                    borderRadius: "100px",
                    border: `1.5px solid ${theme.palette.divider}`,
                    backgroundColor: isDarkMode
                      ? "rgba(255,255,255,0.08)"
                      : "rgba(103,80,164,0.08)",
                    color: theme.palette.text.secondary,
                    transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                    width: 44,
                    height: 44,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    "&:hover": {
                      backgroundColor: isDarkMode
                        ? "rgba(255,255,255,0.12)"
                        : "rgba(103,80,164,0.12)",
                      transform: "scale(1.08)",
                    },
                  }}
                >
                  <LogoutIcon />
                </IconButton>
              </Tooltip>
            </Box>{" "}
          </Box>
        )}
        <Box
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            p: { xs: 1, md: 2 },
            height: "100%",
          }}
        >
          <Routes>
            {/* Public routes */}
            <Route
              path="/login"
              element={
                !isAuthenticated ? <LoginPage /> : <Navigate to="/dashboard" />
              }
            />
            <Route
              path="/signup"
              element={
                !isAuthenticated ? <SignupPage /> : <Navigate to="/dashboard" />
              }
            />
            <Route path="/logout" element={<LogoutPage />} />

            {/* Protected routes — any authenticated user */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/:userId"
              element={
                <ProtectedRoute>
                  <UserProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/directory"
              element={
                <ProtectedRoute>
                  <EmployeeDirectory />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/channels"
              element={
                <ProtectedRoute>
                  <ChannelsManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/rag"
              element={
                <ProtectedRoute>
                  <RAGChat />
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedRoute>
                  <DocumentUpload />
                </ProtectedRoute>
              }
            />
            <Route
              path="/manage-documents"
              element={
                <ProtectedRoute>
                  <DocumentManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/totp-setup"
              element={
                <ProtectedRoute>
                  <TOTPSetup />
                </ProtectedRoute>
              }
            />
            <Route
              path="/query-history"
              element={
                <ProtectedRoute>
                  <QueryHistory />
                </ProtectedRoute>
              }
            />

            {/* Protected routes — ADMIN or MANAGER only */}
            <Route
              path="/gaps"
              element={
                <ProtectedRoute requiredRole={["ADMIN", "MANAGER"]}>
                  <GapAnalysis />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole={["ADMIN", "MANAGER"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/audit-logs"
              element={
                <ProtectedRoute requiredRole={["ADMIN", "MANAGER"]}>
                  <AuditLogs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/feedback"
              element={
                <ProtectedRoute requiredRole={["ADMIN", "MANAGER"]}>
                  <FeedbackViewer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute requiredRole={["ADMIN"]}>
                  <UserManagement />
                </ProtectedRoute>
              }
            />

            {/* Default route */}
            <Route
              path="/"
              element={
                <Navigate to={isAuthenticated ? "/dashboard" : "/login"} />
              }
            />
          </Routes>
        </Box>
      </Box>
      <Dialog
        open={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        aria-labelledby="topbar-logout-dialog-title"
      >
        <DialogTitle id="topbar-logout-dialog-title">Confirm logout</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to log out of SICS?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutDialogOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              logout();
              setLogoutDialogOpen(false);
              navigate("/login");
            }}
          >
            Logout
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function App() {
  const { loadAuthFromStorage } = useAuthStore();

  // Material Design 3 Theme Sync Support
  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const [mode, setMode] = useState<"light" | "dark">(
    prefersDarkMode ? "dark" : "light",
  );
  const [currentPresetIndex, setCurrentPresetIndex] = useState(0);

  useEffect(() => {
    setMode(prefersDarkMode ? "dark" : "light");
  }, [prefersDarkMode]);

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === "light" ? "dark" : "light"));
  };

  const activePreset = THEME_PRESETS[currentPresetIndex];

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main:
              mode === "dark" ? activePreset.darkPrimary : activePreset.primary,
            light:
              mode === "dark" ? activePreset.darkPrimary : activePreset.primary,
            dark:
              mode === "dark" ? activePreset.darkPrimary : activePreset.primary,
          },
          secondary: {
            main:
              mode === "dark" ? activePreset.darkPrimary : activePreset.primary,
          },
          background: {
            default: mode === "dark" ? "#121212" : "#f8f9fa",
            paper: mode === "dark" ? "#1e1e1e" : "#ffffff",
          },
        },
        shape: {
          borderRadius: 24,
        },
        typography: {
          fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
          h1: { fontWeight: 700, letterSpacing: "-1.5px" },
          h2: { fontWeight: 700, letterSpacing: "-0.5px" },
          h3: { fontWeight: 700, letterSpacing: "-0.3px" },
          h5: { fontWeight: 600, letterSpacing: "-0.2px" },
          h6: { fontWeight: 600, letterSpacing: "-0.1px" },
          body1: { fontWeight: 400, lineHeight: 1.6 },
          body2: { fontWeight: 500, lineHeight: 1.5 },
          button: {
            textTransform: "none",
            fontWeight: 600,
            letterSpacing: "0.5px",
          },
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: "100px",
                padding: "10px 24px",
                boxShadow: "none",
                transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                "&:hover": {
                  boxShadow:
                    mode === "dark"
                      ? "0 8px 24px rgba(0,0,0,0.4)"
                      : "0 8px 24px rgba(103, 80, 164, 0.2)",
                  transform: "translateY(-2px)",
                },
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                borderRadius: "24px",
                backgroundImage: "none",
                backgroundColor: mode === "dark" ? "#1e1e1e" : "#ffffff",
                border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}`,
                transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: "none",
                backgroundColor: mode === "dark" ? "#1e1e1e" : "#ffffff",
              },
            },
          },
          MuiListItem: {
            styleOverrides: {
              root: {
                transition: "all 0.2s cubic-bezier(0.2, 0, 0, 1)",
              },
            },
          },
        },
      }),
    [mode, activePreset],
  );

  useEffect(() => {
    loadAuthFromStorage();
  }, [loadAuthFromStorage]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <AppContent
          toggleTheme={toggleTheme}
          isDarkMode={mode === "dark"}
          theme={theme}
          currentPresetIndex={currentPresetIndex}
          setThemeColorPreset={setCurrentPresetIndex}
        />
      </Router>
    </ThemeProvider>
  );
}

export default App;
