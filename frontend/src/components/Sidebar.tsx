import { List, ListItem, ListItemButton, ListItemIcon, ListItemText, Box, useTheme, Typography, IconButton, Avatar, Tooltip } from '@mui/material'
import { useNavigate, useLocation } from 'react-router-dom'
import DashboardIcon from '@mui/icons-material/Dashboard'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import ChatIcon from '@mui/icons-material/Chat'
import FolderIcon from '@mui/icons-material/Folder'
import SettingsIcon from '@mui/icons-material/Settings'
import MenuIcon from '@mui/icons-material/Menu'
import MenuOpenIcon from '@mui/icons-material/MenuOpen'
import { useAuthStore } from '../store/authStore'

const drawerWidth = 280
const collapsedDrawerWidth = 88

export const Sidebar = ({ open, setOpen }: { open?: boolean; setOpen?: (val: boolean) => void }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const theme = useTheme()
  const { user } = useAuthStore()
  const isOpen = open !== undefined ? open : true

  const handleDrawerToggle = () => {
    if (setOpen) setOpen(!isOpen)
  }

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon /> },
    { label: 'RAG Chat', path: '/rag', icon: <SmartToyIcon /> },
    { label: 'Chat', path: '/chat', icon: <ChatIcon /> },
    { label: 'Documents', path: '/documents', icon: <FolderIcon /> },
  ]

  if (user?.role === 'ADMIN' || user?.role === 'MANAGER') {
    navItems.push({ label: 'Admin', path: '/admin', icon: <SettingsIcon /> })
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        left: 0,
        top: 0,
        bottom: 0,
        width: isOpen ? drawerWidth : collapsedDrawerWidth,
        flexShrink: 0,
        zIndex: theme.zIndex.drawer + 1,
        overflow: 'hidden',
        backgroundColor: theme.palette.mode === 'dark' ? '#1f1d24' : '#f3edf7',
        borderRight: `1px solid ${theme.palette.divider}`,
        boxShadow: theme.palette.mode === 'dark'
          ? '0 0 0 1px rgba(255,255,255,0.04), 16px 0 32px rgba(0,0,0,0.3)'
          : '0 0 0 1px rgba(0,0,0,0.05), 16px 0 32px rgba(0,0,0,0.08)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 220ms cubic-bezier(0.2, 0, 0, 1), background-color 220ms ease, box-shadow 220ms ease',
        backdropFilter: 'blur(20px)',
      }}
    >
      <Box sx={{ mb: 4, px: isOpen ? 2 : 1, mt: 2, display: 'flex', flexDirection: isOpen ? 'row' : 'column', justifyContent: isOpen ? 'space-between' : 'center', alignItems: 'center', gap: isOpen ? 0 : 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, justifyContent: isOpen ? 'flex-start' : 'center' }}>
          {isOpen ? (
            <>
              <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.primary.main, fontSize: 16, transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)', boxShadow: theme.palette.mode === 'dark' ? '0 2px 8px rgba(208,188,255,0.2)' : '0 2px 8px rgba(103,80,164,0.15)' }}>
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </Avatar>
              <Typography variant="h6" fontWeight="700" sx={{ color: theme.palette.text.primary, letterSpacing: '-0.5px', transition: 'opacity 0.3s ease' }}>
                SICS
              </Typography>
            </>
          ) : (
            <IconButton onClick={handleDrawerToggle} sx={{ color: theme.palette.text.secondary, transition: 'all 0.3s ease', '&:hover': { transform: 'rotate(90deg)', backgroundColor: theme.palette.action.hover } }}>
              <MenuIcon />
            </IconButton>
          )}
        </Box>
        {isOpen && (
          <IconButton onClick={handleDrawerToggle} sx={{ color: theme.palette.text.secondary, transition: 'all 0.3s ease', '&:hover': { transform: 'rotate(-90deg)', backgroundColor: theme.palette.action.hover } }}>
            <MenuOpenIcon />
          </IconButton>
        )}
      </Box>

      <List sx={{ gap: 1, display: 'flex', flexDirection: 'column', px: isOpen ? 2 : 1, flex: 1 }}>
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path)

          const listItemContent = (
            <ListItemButton
              onClick={() => navigate(item.path)}
              sx={{
                borderRadius: '100px',
                minHeight: 48,
                justifyContent: isOpen ? 'initial' : 'center',
                px: isOpen ? 2.5 : 1,
                backgroundColor: isActive ? theme.palette.primary.light : 'transparent',
                color: isActive ? theme.palette.primary.dark : theme.palette.text.primary,
                transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)',
                position: 'relative',
                overflow: 'hidden',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  inset: 0,
                  background: isActive ? 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 100%)' : 'none',
                  pointerEvents: 'none',
                },
                '&:hover': {
                  transform: 'translateX(4px)',
                  backgroundColor: isActive ? theme.palette.primary.light : theme.palette.action.hover,
                  boxShadow: isActive ? `inset 0 0 0 1px ${theme.palette.primary.main}40` : 'none',
                },
                '&:active': {
                  transform: 'scale(0.98)',
                },
              }}
            >
              <ListItemIcon sx={{
                color: 'inherit',
                minWidth: 0,
                mr: isOpen ? 2 : 0,
                justifyContent: 'center',
                transition: 'margin 0.2s ease',
              }}>
                {item.icon}
              </ListItemIcon>
              {isOpen && (
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{ fontWeight: isActive ? 600 : 500, fontSize: '0.95rem' }}
                  sx={{ opacity: isOpen ? 1 : 0, transition: 'opacity 0.2s ease' }}
                />
              )}
            </ListItemButton>
          )

          return (
            <ListItem disablePadding key={item.path} sx={{ display: 'block' }}>
              {isOpen ? (
                listItemContent
              ) : (
                <Tooltip title={item.label} placement="right">
                  {listItemContent}
                </Tooltip>
              )}
            </ListItem>
          )
        })}
      </List>
    </Box>
  )
}
export default Sidebar
