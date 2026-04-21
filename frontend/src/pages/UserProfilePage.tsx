import { Box, Typography, Paper, Avatar, useTheme, Grid, Button, CircularProgress, Divider } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import BadgeIcon from '@mui/icons-material/Badge';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ChatIcon from '@mui/icons-material/Chat';

export default function UserProfilePage() {
    const { userId } = useParams();
    const theme = useTheme();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    // In a real app, you would fetch the user's data from the backend here.
    // For now, we use a placeholder mock to demonstrate restricted visibility.
    const [profileData, setProfileData] = useState<any>(null);

    useEffect(() => {
        // Simulate API fetch delay
        const timer = setTimeout(() => {
            setProfileData({
                id: userId,
                username: `User_${userId?.substring(0, 4) || 'Unknown'}`,
                role: 'USER',
                // Notice we deliberately omit sensitive fields like email, 2FA status, and exact security sessions.
            });
            setLoading(false);
        }, 500);
        return () => clearTimeout(timer);
    }, [userId]);

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 3, p: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Button
                    startIcon={<ArrowBackIcon />}
                    onClick={() => navigate(-1)}
                    sx={{ color: theme.palette.text.secondary }}
                >
                    Back
                </Button>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>Public Profile</Typography>
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    <Paper
                        sx={{
                            width: 280,
                            display: 'flex',
                            flexDirection: 'column',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            border: `1px solid ${theme.palette.divider}`,
                            p: 3,
                            alignItems: 'center',
                            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
                        }}
                        elevation={0}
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
                            {profileData?.username?.charAt(0).toUpperCase() || 'U'}
                        </Avatar>
                        <Typography variant="h6">{profileData?.username}</Typography>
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
                                {profileData?.role}
                            </Box>
                        </Box>

                        <Divider sx={{ w: '100%', my: 3, width: '100%' }} />

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%' }}>
                            <Button
                                variant="contained"
                                startIcon={<ChatIcon />}
                                fullWidth
                                sx={{ borderRadius: '100px' }}
                                onClick={() => navigate(`/chat?user=${profileData?.id}`)}
                            >
                                Message
                            </Button>
                        </Box>
                    </Paper>

                    <Paper
                        sx={{
                            flex: 1,
                            minWidth: 300,
                            borderRadius: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            border: `1px solid ${theme.palette.divider}`,
                            p: 4,
                        }}
                        elevation={0}
                    >
                        <Typography variant="h6" sx={{ mb: 4, fontWeight: 700 }}>Public Information</Typography>

                        <Grid container spacing={3} sx={{ maxWidth: 800 }}>
                            <Grid item xs={12} md={6}>
                                <Paper sx={{ p: 2.5, borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }} elevation={0}>
                                    <BadgeIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>Username</Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 600 }}>{profileData?.username}</Typography>
                                    </Box>
                                </Paper>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <Paper sx={{ p: 2.5, borderRadius: '12px', display: 'flex', alignItems: 'flex-start', gap: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }} elevation={0}>
                                    <VerifiedUserIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>Role</Typography>
                                        <Box sx={{ display: 'inline-block', px: 1.5, py: 0.5, borderRadius: '100px', backgroundColor: `${theme.palette.primary.main}20`, color: theme.palette.primary.main, fontSize: '0.8rem', fontWeight: 700 }}>
                                            {profileData?.role}
                                        </Box>
                                    </Box>
                                </Paper>
                            </Grid>
                        </Grid>

                        <Typography variant="body2" color="text.secondary" sx={{ mt: 4, fontStyle: 'italic' }}>
                            Some details are hidden due to privacy settings.
                        </Typography>
                    </Paper>
                </Box>
            )}
        </Box>
    );
}