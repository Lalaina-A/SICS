import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Box, CssBaseline, ThemeProvider, createTheme, useMediaQuery, IconButton, Avatar, Typography, Chip } from '@mui/material'
import Brightness4Icon from '@mui/icons-material/Brightness4'
import Brightness7Icon from '@mui/icons-material/Brightness7'
import { useAuthStore } from './store/authStore'
import { useEffect, useState, useMemo } from 'react'

// Pages
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import Dashboard from './pages/Dashboard'
import ChatPage from './pages/ChatPage'
import RAGChat from './pages/RAGChat'
import DocumentUpload from './pages/DocumentUpload'
import GapAnalysis from './pages/GapAnalysis'
import AdminDashboard from './pages/AdminDashboard'

// Components
import { Sidebar } from './components/Sidebar'

function AppContent({ toggleTheme, isDarkMode, theme }: { toggleTheme: () => void; isDarkMode: boolean; theme: any }) {
  const location = useLocation()
  const { isAuthenticated, user } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const showSidebar = !location.pathname.startsWith('/login') && !location.pathname.startsWith('/signup')
  const sidebarWidth = sidebarOpen ? 280 : 88

  // Role color mapping
  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return '#d32f2f'
      case 'MANAGER':
        return '#f57c00'
      case 'USER':
        return '#388e3c'
      default:
        return '#6750a4'
    }
  }

  // Clearance level color mapping
  const getClearanceColor = (level?: number) => {
    if (!level) return '#999999'
    if (level >= 4) return '#d32f2f'
    if (level === 3) return '#f57c00'
    if (level === 2) return '#fbc02d'
    return '#388e3c'
  }

  const getClearanceLabel = (level?: number) => {
    switch (level) {
      case 4:
        return 'SECRET'
      case 3:
        return 'CONFIDENTIAL'
      case 2:
        return 'INTERNAL'
      case 1:
        return 'PUBLIC'
      default:
        return 'UNCLASSIFIED'
    }
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: theme.palette.background.default }}>
      {showSidebar && <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />}
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          ml: showSidebar ? `${sidebarWidth}px` : 0,
          transition: 'margin-left 220ms cubic-bezier(0.2, 0, 0, 1)',
        }}
      >
        {showSidebar && (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              p: 2.5,
              backgroundColor: theme.palette.background.default,
              borderBottom: `1px solid ${theme.palette.divider}`,
              backdropFilter: 'blur(10px)',
              background: isDarkMode
                ? 'linear-gradient(135deg, rgba(20,18,24,0.95) 0%, rgba(43,41,48,0.5) 100%)'
                : 'linear-gradient(135deg, rgba(254,247,255,0.95) 0%, rgba(236,230,240,0.5) 100%)',
              gap: 2,
              position: 'sticky',
              top: 0,
              zIndex: 10,
            }}
          >
            {/* Left side - User Info */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: theme.palette.primary.main,
                  fontSize: 16,
                  fontWeight: 700,
                  transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                  '&:hover': {
                    transform: 'scale(1.05)',
                    boxShadow: isDarkMode
                      ? '0 4px 12px rgba(208,188,255,0.2)'
                      : '0 4px 12px rgba(103,80,164,0.2)',
                  }
                }}
              >
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </Avatar>
              <Box>
                <Typography
                  sx={{
                    fontSize: '1.3rem',
                    fontWeight: 700,
                    color: theme.palette.text.primary,
                    letterSpacing: '-0.5px',
                  }}
                >
                  {user?.username || 'User'}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 0.75 }}>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.3,
                      borderRadius: '100px',
                      backgroundColor: getRoleColor(user?.role),
                      color: 'white',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      letterSpacing: '0.3px',
                      transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                      boxShadow: `0 2px 8px ${getRoleColor(user?.role)}40`,
                    }}
                  >
                    {user?.role || 'USER'}
                  </Box>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.3,
                      borderRadius: '100px',
                      backgroundColor: getClearanceColor(user?.clearance_level),
                      color: 'white',
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      letterSpacing: '0.3px',
                      transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                      boxShadow: `0 2px 8px ${getClearanceColor(user?.clearance_level)}40`,
                    }}
                  >
                    {getClearanceLabel(user?.clearance_level)}
                  </Box>
                </Box>
              </Box>
            </Box>

            {/* Right side - Theme Toggle */}
            <IconButton
              onClick={toggleTheme}
              sx={{
                borderRadius: '100px',
                border: `1.5px solid ${theme.palette.divider}`,
                backgroundColor: isDarkMode
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(103,80,164,0.08)',
                color: theme.palette.text.secondary,
                transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                width: 44,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                '&:hover': {
                  backgroundColor: isDarkMode
                    ? 'rgba(255,255,255,0.12)'
                    : 'rgba(103,80,164,0.12)',
                  transform: 'scale(1.08) rotate(20deg)',
                  boxShadow: isDarkMode
                    ? '0 4px 16px rgba(0,0,0,0.3)'
                    : '0 4px 16px rgba(103,80,164,0.15)',
                },
                '&:active': {
                  transform: 'scale(0.96)',
                },
              }}
            >
              {isDarkMode ? <Brightness7Icon sx={{ transition: 'transform 0.4s ease-in-out' }} /> : <Brightness4Icon sx={{ transition: 'transform 0.4s ease-in-out' }} />}
            </IconButton>
          </Box>
        )}
        <Box
          sx={{
            flex: 1,
            overflow: 'auto',
            p: 3,
          }}
        >
          <Routes>
            {/* Public routes */}
            <Route
              path="/login"
              element={!isAuthenticated ? <LoginPage /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/signup"
              element={!isAuthenticated ? <SignupPage /> : <Navigate to="/dashboard" />}
            />

            {/* Protected routes */}
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/rag" element={<RAGChat />} />
            <Route path="/documents" element={<DocumentUpload />} />
            <Route path="/gaps" element={<GapAnalysis />} />
            <Route path="/admin" element={<AdminDashboard />} />

            {/* Default route */}
            <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} />
          </Routes>
        </Box>
      </Box>
    </Box>
  )
}

function App() {
  const { loadAuthFromStorage } = useAuthStore()

  // Material Design 3 Theme Sync Support
  const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)')
  const [mode, setMode] = useState<'light' | 'dark'>(prefersDarkMode ? 'dark' : 'light')

  useEffect(() => {
    setMode(prefersDarkMode ? 'dark' : 'light')
  }, [prefersDarkMode])

  const toggleTheme = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'))
  }

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: mode === 'dark' ? '#d0bcff' : '#6750a4',
            light: mode === 'dark' ? '#ebddff' : '#eaddff',
            dark: mode === 'dark' ? '#4f378b' : '#4f378b',
          },
          secondary: {
            main: mode === 'dark' ? '#ffb4eb' : '#f9a8d4',
          },
          background: {
            default: mode === 'dark' ? '#141218' : '#fef7ff',
            paper: mode === 'dark' ? '#2b2930' : '#ece6f0',
          },
        },
        shape: {
          borderRadius: 24,
        },
        typography: {
          fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
          h1: { fontWeight: 700, letterSpacing: '-1.5px' },
          h2: { fontWeight: 700, letterSpacing: '-0.5px' },
          h3: { fontWeight: 700, letterSpacing: '-0.3px' },
          h5: { fontWeight: 600, letterSpacing: '-0.2px' },
          h6: { fontWeight: 600, letterSpacing: '-0.1px' },
          body1: { fontWeight: 400, lineHeight: 1.6 },
          body2: { fontWeight: 500, lineHeight: 1.5 },
          button: {
            textTransform: 'none',
            fontWeight: 600,
            letterSpacing: '0.5px',
          },
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: '100px',
                padding: '10px 24px',
                boxShadow: 'none',
                transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                '&:hover': {
                  boxShadow: mode === 'dark'
                    ? '0 8px 24px rgba(0,0,0,0.4)'
                    : '0 8px 24px rgba(103, 80, 164, 0.2)',
                  transform: 'translateY(-2px)',
                },
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                borderRadius: '24px',
                backgroundImage: 'none',
                backgroundColor: mode === 'dark' ? '#2b2930' : '#ece6f0',
                border: `1px solid ${mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}`,
                transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
                backgroundColor: mode === 'dark' ? '#2b2930' : '#ece6f0',
              },
            },
          },
          MuiListItem: {
            styleOverrides: {
              root: {
                transition: 'all 0.2s cubic-bezier(0.2, 0, 0, 1)',
              },
            },
          },
        },
      }),
    [mode],
  )

  useEffect(() => {
    loadAuthFromStorage()
  }, [loadAuthFromStorage])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <AppContent toggleTheme={toggleTheme} isDarkMode={mode === 'dark'} theme={theme} />
      </Router>
    </ThemeProvider>
  )
}

export default App
