import { AppBar, Toolbar, Button, Box, Menu, MenuItem } from '@mui/material'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { useState } from 'react'
import LogoutIcon from '@mui/icons-material/Logout'
import UserAvatar from './UserAvatar'

const Navbar = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
    handleMenuClose()
  }

  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'RAG Chat', path: '/rag' },
    { label: 'Chat', path: '/chat' },
    { label: 'Documents', path: '/documents' },
    { label: 'Gap Analysis', path: '/gaps' },
  ]

  if (user?.role === 'ADMIN' || user?.role === 'MANAGER') {
    navItems.push({ label: 'Admin', path: '/admin' })
  }

  return (
    <AppBar position="sticky">
      <Toolbar>
        <Box sx={{ flexGrow: 1 }}>
          <Button
            color="inherit"
            onClick={() => navigate('/dashboard')}
            sx={{ fontSize: '1.25rem', fontWeight: 'bold' }}
          >
            SICS
          </Button>
        </Box>

        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2 }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              color="inherit"
              onClick={() => navigate(item.path)}
              variant={location.pathname === item.path ? 'outlined' : 'text'}
            >
              {item.label}
            </Button>
          ))}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, ml: 2 }}>
          <Button
            onClick={handleMenuOpen}
            sx={{ color: 'white', textTransform: 'none' }}
            startIcon={<UserAvatar src={user?.avatar_url ?? user?.avatar} username={user?.username} size={32} sx={{ bgcolor: 'primary.main' }} />}
          >
            {user?.username}
          </Button>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem disabled>
              {user?.role} (Clearance: {user?.clearance_level})
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <LogoutIcon sx={{ mr: 1 }} />
              Logout
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  )
}

export default Navbar
