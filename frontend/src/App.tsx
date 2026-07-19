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
  IconButton,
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
  useMediaQuery,
} from "@mui/material";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import PaletteIcon from "@mui/icons-material/Palette";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import { useAuthStore } from "./store/authStore";
import { useEffect, useState, useMemo } from "react";

// Theme
import { buildSicsTheme, THEME_PRESETS } from "./theme";
import {
  getRoleColor,
  getRoleBg,
  getClearanceColor,
  getClearanceBg,
  getClearanceLabel,
} from "./theme/colors";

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
import TOTPSetup from "./pages/TOTPSetup";
import ChannelsManager from "./pages/ChannelsManager";
import AuditLogs from "./pages/AuditLogs";
import QueryHistory from "./pages/QueryHistory";
import FeedbackViewer from "./pages/FeedbackViewer";
import FeedbackSubmitPage from "./pages/FeedbackSubmitPage";

// Components
import { Sidebar } from "./components/Sidebar";
import NotificationProvider from "./components/NotificationProvider";
import UserAvatar from "./components/UserAvatar";

function AppContent({
  toggleTheme,
  isDarkMode,
  setThemeColorPreset,
  currentPresetIndex,
}: {
  toggleTheme: () => void;
  isDarkMode: boolean;
  setThemeColorPreset: (idx: number) => void;
  currentPresetIndex: number;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();

  const isMobile = useMediaQuery("(max-width:900px)");
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);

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

  const sidebarWidth = isMobile ? 0 : sidebarOpen ? 280 : 88;

  const [themeAnchorEl, setThemeAnchorEl] = useState<null | HTMLElement>(null);
  const openThemeMenu = Boolean(themeAnchorEl);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  return (
    <Box
      sx={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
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
          transition: "margin-left 280ms cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      >
        {showSidebar && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              px: 3,
              py: 1.5,
              borderBottom: 1,
              borderColor: "divider",
              backdropFilter: "blur(12px)",
              bgcolor: "background.default",
              gap: 2,
              position: "sticky",
              top: 0,
              zIndex: 10,
            }}
          >
            {/* Left side - User Info */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              {isMobile && (
                <IconButton
                  onClick={() => setSidebarOpen(true)}
                  size="small"
                  sx={{
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: "divider",
                    color: "text.secondary",
                    width: 36,
                    height: 36,
                  }}
                >
                  <MenuIcon fontSize="small" />
                </IconButton>
              )}
              <Box
                onClick={() => navigate("/profile")}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  cursor: "pointer",
                }}
              >
              <UserAvatar
                src={user?.avatar_url ?? user?.avatar}
                username={user?.username}
                size={36}
                sx={{
                  bgcolor: "primary.main",
                  transition: "all 0.2s ease",
                  "&:hover": { transform: "scale(1.05)" },
                }}
              />
              <Box sx={{ textAlign: "left" }}>
                <Typography
                  variant="body1"
                  fontWeight={700}
                  color="text.primary"
                  sx={{ lineHeight: 1.2 }}
                >
                  {user?.username || "User"}
                </Typography>
                <Box sx={{ display: "flex", gap: 0.75, mt: 0.25 }}>
                  <Box
                    sx={{
                      px: 0.75,
                      py: "1px",
                      borderRadius: "100px",
                      bgcolor: getRoleBg(user?.role),
                      color: getRoleColor(user?.role),
                      fontSize: "0.625rem",
                      fontWeight: 700,
                      letterSpacing: "0.03em",
                    }}
                  >
                    {user?.role || "USER"}
                  </Box>
                  <Box
                    sx={{
                      px: 0.75,
                      py: "1px",
                      borderRadius: "100px",
                      bgcolor: getClearanceBg(user?.clearance_level),
                      color: getClearanceColor(user?.clearance_level),
                      fontSize: "0.625rem",
                      fontWeight: 700,
                      letterSpacing: "0.03em",
                    }}
                  >
                    {getClearanceLabel(user?.clearance_level)}
                  </Box>
                </Box>
              </Box>
            </Box>
            </Box>
            {/* Right side - Actions */}
            <Box sx={{ display: "flex", gap: 0.75 }}>
              <Tooltip title="Change Theme Palette">
                <IconButton
                  onClick={(e) => setThemeAnchorEl(e.currentTarget)}
                  size="small"
                  sx={{
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: "divider",
                    color: "text.secondary",
                    width: 36,
                    height: 36,
                  }}
                >
                  <PaletteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={themeAnchorEl}
                open={openThemeMenu}
                onClose={() => setThemeAnchorEl(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                transitionDuration={200}
                slotProps={{
                  paper: {
                    sx: {
                      borderRadius: 2,
                      minWidth: 180,
                      mt: 1,
                      boxShadow: (t) => t.shadows[4],
                      transition: "all 200ms cubic-bezier(0.4, 0, 0.2, 1)",
                    },
                  },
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
                    sx={{ display: "flex", gap: 1.5, py: 1 }}
                  >
                    <Box
                      sx={{
                        width: 14,
                        height: 14,
                        borderRadius: "50%",
                        bgcolor: isDarkMode ? preset.darkPrimary : preset.primary,
                        flexShrink: 0,
                      }}
                    />
                    <Typography variant="body2" fontWeight={500}>
                      {preset.name}
                    </Typography>
                  </MenuItem>
                ))}
              </Menu>
              <Tooltip title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                <IconButton
                  onClick={toggleTheme}
                  size="small"
                  sx={{
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: "divider",
                    color: "text.secondary",
                    width: 36,
                    height: 36,
                    transition: "all 0.2s ease",
                    "&:hover": {
                      color: "text.primary",
                      borderColor: "text.secondary",
                    },
                  }}
                >
                  {isDarkMode ? (
                    <Brightness7Icon fontSize="small" />
                  ) : (
                    <Brightness4Icon fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>
              <Tooltip title="Logout">
                <IconButton
                  onClick={() => setLogoutDialogOpen(true)}
                  size="small"
                  sx={{
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: "divider",
                    color: "text.secondary",
                    width: 36,
                    height: 36,
                    transition: "all 0.2s ease",
                    "&:hover": {
                      color: "error.main",
                      borderColor: "error.main",
                    },
                  }}
                >
                  <LogoutIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        )}
        <Box
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "auto",
            minHeight: 0,
          }}
        >
          <Routes>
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
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  {(user?.role === "ADMIN" || user?.role === "MANAGER") ? <Navigate to="/admin" /> : <Dashboard />}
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
              path="/feedback/submit"
              element={
                <ProtectedRoute>
                  <FeedbackSubmitPage />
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

  const prefersDarkMode = useMediaQuery("(prefers-color-scheme: dark)");

  const [mode, setMode] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("sics_theme_mode");
    if (saved === "light" || saved === "dark") return saved;
    return prefersDarkMode ? "dark" : "light";
  });
  const [currentPresetIndex, setCurrentPresetIndex] = useState(() => {
    const saved = localStorage.getItem("sics_theme_preset");
    if (saved !== null) {
      const idx = parseInt(saved, 10);
      if (!isNaN(idx) && idx >= 0 && idx < THEME_PRESETS.length) return idx;
    }
    return 0;
  });

  useEffect(() => {
    localStorage.setItem("sics_theme_mode", mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem("sics_theme_preset", String(currentPresetIndex));
  }, [currentPresetIndex]);

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === "light" ? "dark" : "light"));
  };

  const activePreset = THEME_PRESETS[currentPresetIndex];

  const theme = useMemo(
    () =>
      buildSicsTheme(
        mode,
        mode === "dark" ? activePreset.darkPrimary : activePreset.primary,
        activePreset.light,
        activePreset.dark,
      ),
    [mode, activePreset],
  );

  useEffect(() => {
    loadAuthFromStorage();
  }, [loadAuthFromStorage]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <NotificationProvider />
      <Router>
        <AppContent
          toggleTheme={toggleTheme}
          isDarkMode={mode === "dark"}
          currentPresetIndex={currentPresetIndex}
          setThemeColorPreset={setCurrentPresetIndex}
        />
      </Router>
    </ThemeProvider>
  );
}

export default App;
