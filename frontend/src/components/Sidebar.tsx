import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  useTheme,
  Typography,
  IconButton,
  Tooltip,
  useMediaQuery,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from "@mui/material";
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import DashboardIcon from "@mui/icons-material/Dashboard";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import ChatIcon from "@mui/icons-material/Chat";
import FolderIcon from "@mui/icons-material/Folder";
import SettingsIcon from "@mui/icons-material/Settings";
import MenuIcon from "@mui/icons-material/Menu";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import ForumIcon from "@mui/icons-material/Forum";
import HistoryIcon from "@mui/icons-material/History";
import RateReviewIcon from "@mui/icons-material/RateReview";
import ListAltIcon from "@mui/icons-material/ListAlt";
import BadgeIcon from "@mui/icons-material/Badge";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import LogoutIcon from "@mui/icons-material/Logout";
import { useAuthStore } from "../store/authStore";
import UserAvatar from "./UserAvatar";

const drawerWidth = 280;
const collapsedDrawerWidth = 88;

export const Sidebar = ({
  open,
  setOpen,
}: {
  open?: boolean;
  setOpen?: (val: boolean) => void;
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { user, logout } = useAuthStore();
  const isOpen = open !== undefined ? open : true;
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const handleOpenLogoutDialog = () => setLogoutDialogOpen(true);
  const handleCloseLogoutDialog = () => setLogoutDialogOpen(false);
  const handleConfirmLogout = () => {
    logout();
    setLogoutDialogOpen(false);
    navigate("/login");
  };

  const handleDrawerToggle = () => {
    if (setOpen) setOpen(!isOpen);
  };

  const isManager = user?.role === "ADMIN" || user?.role === "MANAGER";
  const isAdmin = user?.role === "ADMIN";

  const navItems = [
    ...(!isAdmin
      ? [{ label: "Dashboard", path: "/dashboard", icon: <DashboardIcon /> }]
      : [{ label: "Dashboard", path: "/admin", icon: <DashboardIcon /> }]
    ),
    { label: "RAG Chat", path: "/rag", icon: <SmartToyIcon /> },
    { label: "Query History", path: "/query-history", icon: <HistoryIcon /> },
    { label: "Chat", path: "/chat", icon: <ChatIcon /> },
    { label: "Channels", path: "/channels", icon: <ForumIcon /> },
    { label: "Directory", path: "/directory", icon: <BadgeIcon /> },
    { label: "Documents", path: "/manage-documents", icon: <FolderIcon /> },
    { label: "Submit Feedback", path: "/feedback/submit", icon: <RateReviewIcon /> },
  ];

  if (isManager && !isAdmin) {
    navItems.push({
      label: "Admin Dashboard",
      path: "/admin",
      icon: <SettingsIcon />,
    });
  }

  if (isManager) {
    navItems.push({
      label: "Audit Logs",
      path: "/audit-logs",
      icon: <ListAltIcon />,
    });
    navItems.push({
      label: "Gap Analysis",
      path: "/gaps",
      icon: <AnalyticsIcon />,
    });
    navItems.push({
      label: "Feedback",
      path: "/feedback",
      icon: <RateReviewIcon />,
    });
  }

  if (isAdmin) {
    navItems.push({
      label: "User Management",
      path: "/users",
      icon: <ManageAccountsIcon />,
    });
  }

  const content = (
    <Box
      sx={{
        position: "fixed",
        left: 0,
        top: 0,
        bottom: 0,
        width: isMobile
          ? drawerWidth
          : isOpen
            ? drawerWidth
            : collapsedDrawerWidth,
        transform:
          isMobile && !isOpen
            ? `translateX(-${drawerWidth}px)`
            : "translateX(0)",
        flexShrink: 0,
        zIndex: theme.zIndex.drawer + 1,
        overflow: "hidden",
        bgcolor: "background.paper",
        borderRight: 1,
        borderColor: "divider",
        boxShadow: (t) =>
          t.palette.mode === "dark"
            ? "0 0 0 1px rgba(255,255,255,0.04), 16px 0 32px rgba(0,0,0,0.3)"
            : "0 0 0 1px rgba(0,0,0,0.05), 16px 0 32px rgba(0,0,0,0.08)",
        display: "flex",
        flexDirection: "column",
        transition:
          "width 220ms cubic-bezier(0.2, 0, 0, 1), background-color 220ms ease, box-shadow 220ms ease",
        backdropFilter: "blur(20px)",
      }}
    >
      {/* Logo / Collapse header */}
      <Box
        sx={{
          mb: 3,
          px: isOpen ? 2 : 1,
          mt: 2,
          display: "flex",
          flexDirection: isOpen ? "row" : "column",
          justifyContent: isOpen ? "space-between" : "center",
          alignItems: "center",
          gap: isOpen ? 0 : 2,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            justifyContent: isOpen ? "flex-start" : "center",
          }}
        >
          {isOpen ? (
            <>
              <UserAvatar
                src={user?.avatar_url ?? user?.avatar}
                username={user?.username}
                size={32}
                sx={{
                  bgcolor: "primary.main",
                  transition: "all 0.2s ease",
                }}
              />
              <Typography
                variant="h6"
                fontWeight={700}
                sx={{
                  color: "text.primary",
                  letterSpacing: "-0.02em",
                  transition: "opacity 0.3s ease",
                }}
              >
                SICS
              </Typography>
            </>
          ) : (
            <IconButton
              onClick={handleDrawerToggle}
              sx={{
                color: "text.secondary",
                transition: "all 0.3s ease",
                "&:hover": {
                  transform: "rotate(90deg)",
                  bgcolor: "action.hover",
                },
              }}
            >
              <MenuIcon />
            </IconButton>
          )}
        </Box>
        {isOpen && (
          <IconButton
            onClick={handleDrawerToggle}
            sx={{
              color: "text.secondary",
              transition: "all 0.3s ease",
              "&:hover": {
                transform: "rotate(-90deg)",
                bgcolor: "action.hover",
              },
            }}
          >
            <MenuOpenIcon />
          </IconButton>
        )}
      </Box>

      {/* Navigation */}
      <List
        sx={{
          gap: 0.5,
          display: "flex",
          flexDirection: "column",
          px: isOpen ? 1.5 : 1,
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
        }}
      >
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);

          const listItemContent = (
            <ListItemButton
              onClick={() => navigate(item.path)}
              sx={{
                borderRadius: 1.5,
                minHeight: 44,
                justifyContent: isOpen ? "initial" : "center",
                px: isOpen ? 2 : 1,
                bgcolor: isActive ? "primary.main" : "transparent",
                color: isActive ? "primary.contrastText" : "text.primary",
                transition: "all 0.15s ease",
                position: "relative",
                overflow: "hidden",
                "&:hover": {
                  transform: isActive ? "none" : "translateX(2px)",
                  bgcolor: isActive ? "primary.dark" : "action.hover",
                },
                "&:active": {
                  transform: "scale(0.98)",
                },
                "&:focus-visible": {
                  outline: "2px solid",
                  outlineColor: "primary.main",
                  outlineOffset: "2px",
                },
              }}
            >
              <ListItemIcon
                sx={{
                  color: "inherit",
                  minWidth: 0,
                  mr: isOpen ? 1.5 : 0,
                  justifyContent: "center",
                }}
              >
                {item.icon}
              </ListItemIcon>
              {isOpen && (
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontWeight: isActive ? 600 : 500,
                    fontSize: "0.875rem",
                  }}
                />
              )}
            </ListItemButton>
          );

          return (
            <ListItem disablePadding key={item.path} sx={{ display: "block" }}>
              {isOpen ? (
                listItemContent
              ) : (
                <Tooltip title={item.label} placement="right">
                  {listItemContent}
                </Tooltip>
              )}
            </ListItem>
          );
        })}

        <ListItem disablePadding sx={{ display: "block", mt: "auto", pt: 1 }}>
          {isOpen ? (
            <ListItemButton
              onClick={handleOpenLogoutDialog}
              sx={{
                borderRadius: 1.5,
                minHeight: 44,
                px: 2,
                color: "text.primary",
                transition: "all 0.15s ease",
                "&:hover": {
                  bgcolor: "action.hover",
                },
              }}
            >
              <ListItemIcon sx={{ color: "inherit", minWidth: 0, mr: 1.5 }}>
                <LogoutIcon />
              </ListItemIcon>
              <ListItemText
                primary="Logout"
                primaryTypographyProps={{ fontWeight: 500, fontSize: "0.875rem" }}
              />
            </ListItemButton>
          ) : (
            <Tooltip title="Logout" placement="right">
              <ListItemButton
                onClick={handleOpenLogoutDialog}
                sx={{
                  borderRadius: 1.5,
                  minHeight: 44,
                  justifyContent: "center",
                  px: 1,
                  color: "text.primary",
                  "&:hover": {
                    bgcolor: "action.hover",
                  },
                }}
              >
                <ListItemIcon
                  sx={{ color: "inherit", minWidth: 0, justifyContent: "center" }}
                >
                  <LogoutIcon />
                </ListItemIcon>
              </ListItemButton>
            </Tooltip>
          )}
        </ListItem>
      </List>

      <Dialog
        open={logoutDialogOpen}
        onClose={handleCloseLogoutDialog}
        aria-labelledby="logout-dialog-title"
      >
        <DialogTitle id="logout-dialog-title">Confirm logout</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to log out of SICS?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseLogoutDialog}>Cancel</Button>
          <Button
            onClick={handleConfirmLogout}
            color="error"
            variant="contained"
          >
            Logout
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );

  return (
    <>
      {isMobile && isOpen && (
        <Box
          onClick={handleDrawerToggle}
          sx={{
            position: "fixed",
            inset: 0,
            bgcolor: "rgba(0,0,0,0.5)",
            zIndex: theme.zIndex.drawer,
          }}
        />
      )}
      {content}
    </>
  );
};
export default Sidebar;
