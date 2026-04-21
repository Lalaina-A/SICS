import { Box, Typography, Paper, Tabs, Tab, Avatar, Button, useTheme, Grid } from '@mui/material';
import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import TOTPSetup from './TOTPSetup';
import LockPersonIcon from '@mui/icons-material/LockPerson';
import PersonIcon from '@mui/icons-material/Person';
import SecurityIcon from '@mui/icons-material/Security';
import HistoryIcon from '@mui/icons-material/History';
import EmailIcon from '@mui/icons-material/Email';
import BadgeIcon from '@mui/icons-material/Badge';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import KeyIcon from '@mui/icons-material/Key';

interface TabPanelProps {
    children?: React.ReactNode;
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
            sx={{ flex: 1, height: '100%', overflow: 'auto', p: 3 }}
            {...other}
        >
            {value === index && children}
        </Box>
    );
}

function a11yProps(index: number) {
    return {
        id: `profile-tab-${index}`,
        'aria-controls': `profile-tabpanel-${index}`,
    };
}

export default function ProfilePage() {
    const theme = useTheme();
    const { user } = useAuthStore();
    const [tabValue, setTabValue] = useState(0);

    const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
        setTabValue(newValue);
    };

    return (
        <Box sx={{ display: 'flex', height: '100%', gap: 3 }}>
            {/* Profile Sidebar */}
            <Paper
                sx={{
                    width: 280,
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    border: `1px solid ${theme.palette.divider}`,
                }}
                elevation={0}
            >
                <Box
                    sx={{
                        p: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        borderBottom: `1px solid ${theme.palette.divider}`,
                        backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                    }}
                >
                    <Avatar
                        sx={{
                            width: 80,
                            height: 80,
                            bgcolor: theme.palette.primary.main,
                            fontSize: 32,
                            fontWeight: 700,
                            mb: 2,
                        }}
                    >
                        {user?.username?.charAt(0).toUpperCase() || 'U'}
                    </Avatar>
                    <Typography variant="h6">{user?.username || 'User'}</Typography>
                    <Typography variant="body2" color="text.secondary">
                        {user?.email || 'user@example.com'}
                    </Typography>
                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                        <Box
                            sx={{
                                px: 1.5,
                                py: 0.5,
                                borderRadius: '100px',
                                backgroundColor: theme.palette.primary.main,
                                color: 'white',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                            }}
                        >
                            {user?.role || 'USER'}
                        </Box>
                    </Box>
                </Box>

                <Tabs
                    orientation="vertical"
                    variant="scrollable"
                    value={tabValue}
                    onChange={handleTabChange}
                    sx={{
                        flex: 1,
                        borderRight: 1,
                        borderColor: 'divider',
                        '& .MuiTab-root': {
                            alignItems: 'flex-start',
                            textAlign: 'left',
                            px: 3,
                            py: 2,
                            minHeight: 56,
                            textTransform: 'none',
                            fontSize: '0.95rem',
                            fontWeight: 500,
                        },
                        '& .Mui-selected': {
                            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                        }
                    }}
                >
                    <Tab icon={<PersonIcon />} iconPosition="start" label="General Profile" {...a11yProps(0)} />
                    <Tab icon={<LockPersonIcon />} iconPosition="start" label="2FA Setup" {...a11yProps(1)} />
                    <Tab icon={<SecurityIcon />} iconPosition="start" label="Security Sessions" {...a11yProps(2)} />
                </Tabs>
            </Paper>

            {/* Main Content Area */}
            <Paper
                sx={{
                    flex: 1,
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    border: `1px solid ${theme.palette.divider}`,
                    overflow: 'hidden',
                }}
                elevation={0}
            >
                <CustomTabPanel value={tabValue} index={0}>
                    <Typography variant="h5" sx={{ mb: 4, fontWeight: 700 }}>General Profile</Typography>

                    <Grid container spacing={3} sx={{ maxWidth: 800 }}>
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2.5, borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }} elevation={0}>
                                <BadgeIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Username</Typography>
                                    <Typography variant="body1" sx={{ fontWeight: 600 }}>{user?.username || 'N/A'}</Typography>
                                </Box>
                            </Paper>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2.5, borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }} elevation={0}>
                                <EmailIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Email</Typography>
                                    <Typography variant="body1" sx={{ fontWeight: 600 }}>{user?.email || 'N/A'}</Typography>
                                </Box>
                            </Paper>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2.5, borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }} elevation={0}>
                                <VerifiedUserIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Role</Typography>
                                    <Box sx={{ display: 'inline-block', px: 1.5, py: 0.5, borderRadius: '100px', backgroundColor: `${theme.palette.primary.main}20`, color: theme.palette.primary.main, fontSize: '0.8rem', fontWeight: 700 }}>
                                        {user?.role || 'USER'}
                                    </Box>
                                </Box>
                            </Paper>
                        </Grid>
                        <Grid item xs={12} md={6}>
                            <Paper sx={{ p: 2.5, borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }} elevation={0}>
                                <KeyIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                <Box>
                                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Clearance Level</Typography>
                                    <Typography variant="body1" sx={{ fontWeight: 600 }}>Level {user?.clearance_level || '1'}</Typography>
                                </Box>
                            </Paper>
                        </Grid>
                    </Grid>
                </CustomTabPanel>

                <CustomTabPanel value={tabValue} index={1}>
                    <Box sx={{ maxWidth: '100%', display: 'flex', flexDirection: 'column' }}>
                        <TOTPSetup />
                    </Box>
                </CustomTabPanel>

                <CustomTabPanel value={tabValue} index={2}>
                    <Typography variant="h5" sx={{ mb: 3 }}>Login Sessions & Security</Typography>
                    <Typography variant="body2" color="text.secondary">
                        No active alternate sessions currently detected.
                    </Typography>
                </CustomTabPanel>
            </Paper>
        </Box>
    );
}
