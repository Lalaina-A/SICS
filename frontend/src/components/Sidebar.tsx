import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Divider,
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
  Badge,
} from "@mui/material";
import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";
import ChatBubbleOutlineOutlinedIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import MenuIcon from "@mui/icons-material/Menu";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import { useAuthStore } from "../store/authStore";
import api from "../api/client";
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
  const [unreadCount, setUnreadCount] = useState(0);

  // Poll unread counts every 30 seconds
  const fetchUnreadCounts = useCallback(async () => {
    try {
      const [convsRes, channelsRes] = await Promise.allSettled([
        api.get('/social/chat/conversations'),
        api.get('/social/chat/channels'),
      ]);
      let total = 0;
      if (convsRes.status === 'fulfilled') {
        const convs = convsRes.value.data;
        if (Array.isArray(convs)) {
          total += convs.reduce((sum: number, c: any) => sum + (c.unread_count ?? 0), 0);
        }
      }
      if (channelsRes.status === 'fulfilled') {
        const chans = channelsRes.value.data;
        if (Array.isArray(chans)) {
          total += chans.reduce((sum: number, c: any) => sum + (c.unread_count ?? 0), 0);
        }
      }
      setUnreadCount(total);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    fetchUnreadCounts();
    const interval = setInterval(fetchUnreadCounts, 30000);
    // Listen for instant updates from ChatPage (debounced to let backend mark-as-read finish)
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const handler = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(fetchUnreadCounts, 500);
    };
    window.addEventListener('unread-changed', handler);
    return () => {
      clearInterval(interval);
      window.removeEventListener('unread-changed', handler);
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, [fetchUnreadCounts]);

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

  const workspaceItems = [
    ...(!isAdmin
      ? [{ label: "Dashboard", path: "/dashboard", icon: <DashboardOutlinedIcon /> }]
      : [{ label: "Dashboard", path: "/admin", icon: <DashboardOutlinedIcon /> }]
    ),
    { label: "RAG Chat", path: "/rag", icon: <SmartToyOutlinedIcon /> },
    { label: "Query History", path: "/query-history", icon: <HistoryOutlinedIcon /> },
    { label: "Chat", path: "/chat", icon: <ChatBubbleOutlineOutlinedIcon /> },
    { label: "Channels", path: "/channels", icon: <ForumOutlinedIcon /> },
    { label: "Directory", path: "/directory", icon: <BadgeOutlinedIcon /> },
    { label: "Documents", path: "/manage-documents", icon: <FolderOpenOutlinedIcon /> },
    { label: "Submit Feedback", path: "/feedback/submit", icon: <RateReviewOutlinedIcon /> },
  ];

  const managementItems: { label: string; path: string; icon: React.ReactNode }[] = [];

  if (isManager && !isAdmin) {
    managementItems.push({
      label: "Admin Dashboard",
      path: "/admin",
      icon: <SettingsOutlinedIcon />,
    });
  }

  if (isManager) {
    managementItems.push(
      { label: "Feedback Logs", path: "/feedback", icon: <RateReviewOutlinedIcon /> },
      { label: "Audit Logs", path: "/audit-logs", icon: <ListAltOutlinedIcon /> },
      { label: "Gap Analysis", path: "/gaps", icon: <InsightsOutlinedIcon /> },
    );
  }

  if (isAdmin) {
    managementItems.push({
      label: "User Management",
      path: "/users",
      icon: <ManageAccountsOutlinedIcon />,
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
          "width 280ms cubic-bezier(0.4, 0, 0.2, 1), background-color 220ms ease, box-shadow 220ms ease",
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
                transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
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
              transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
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
        {workspaceItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);

          const listItemContent = (
            <ListItemButton
              onClick={() => navigate(item.path)}
              sx={{
                borderRadius: 1.5,
                minHeight: 44,
                justifyContent: isOpen ? "initial" : "center",
                px: isOpen ? 2 : 1,
                bgcolor: isActive
                  ? (theme) => theme.palette.mode === "dark"
                    ? "rgba(99, 102, 241, 0.12)"
                    : "rgba(99, 102, 241, 0.08)"
                  : "transparent",
                color: isActive ? "primary.main" : "text.primary",
                borderLeft: "3px solid",
                borderColor: isActive ? "primary.main" : "transparent",
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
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
                {item.path === '/chat' && unreadCount > 0 ? (
                  <Badge badgeContent={unreadCount} color="error" max={99} sx={{ '& .MuiBadge-badge': { fontSize: '0.65rem', height: 16, minWidth: 16 } }}>
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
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

        {managementItems.length > 0 && isOpen && (
          <>
            <Divider sx={{ my: 1, mx: 1 }} />
            <Typography
              variant="caption"
              color="text.disabled"
              sx={{ px: 2, pt: 0.5, pb: 0.25, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", fontSize: "0.65rem" }}
            >
              Management
            </Typography>
          </>
        )}

        {managementItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);

          const listItemContent = (
            <ListItemButton
              onClick={() => navigate(item.path)}
              sx={{
                borderRadius: 1.5,
                minHeight: 44,
                justifyContent: isOpen ? "initial" : "center",
                px: isOpen ? 2 : 1,
                bgcolor: isActive
                  ? (theme) => theme.palette.mode === "dark"
                    ? "rgba(99, 102, 241, 0.12)"
                    : "rgba(99, 102, 241, 0.08)"
                  : "transparent",
                color: isActive ? "primary.main" : "text.primary",
                borderLeft: "3px solid",
                borderColor: isActive ? "primary.main" : "transparent",
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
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
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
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
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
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
