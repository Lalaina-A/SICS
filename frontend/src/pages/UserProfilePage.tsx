import { Box, Typography, Paper, Avatar, useTheme, Grid, Button, CircularProgress, Divider } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import BadgeIcon from '@mui/icons-material/Badge';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import SecurityIcon from '@mui/icons-material/Security';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ChatIcon from '@mui/icons-material/Chat';
import BusinessIcon from '@mui/icons-material/Business';
import WorkIcon from '@mui/icons-material/Work';
import PlaceIcon from '@mui/icons-material/Place';
import api from '../api/client';

interface UserProfile {
    id: string;
    username: string;
    email?: string;
    role: string;
    clearance_level: number;
    status: 'ONLINE' | 'OFFLINE' | 'AWAY';
    avatar_url: string | null;
    employee_profile?: {
        employee_id: string;
        first_name: string;
        last_name: string;
        display_name?: string | null;
        job_title?: string | null;
        department?: string | null;
        team?: string | null;
        phone?: string | null;
        office_location?: string | null;
        hired_at?: string | null;
    } | null;
}

export default function UserProfilePage() {
    const { userId } = useParams();
    const theme = useTheme();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<'not_found' | 'generic' | null>(null);
    const [profileData, setProfileData] = useState<UserProfile | null>(null);

    useEffect(() => {
        if (!userId) return;
        setLoading(true);
        setError(null);
        api.get<UserProfile>(`/auth/users/${userId}`)
            .then(res => {
                const profile = (res.data as any)?.data ?? res.data;
                setProfileData(profile);
                setLoading(false);
            })
            .catch((err: any) => {
                setError(err?.response?.status === 404 ? 'not_found' : 'generic');
                setLoading(false);
            });
    }, [userId]);

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'ADMIN':   return '#d32f2f';
            case 'MANAGER': return '#f57c00';
            case 'USER':    return '#388e3c';
            default:        return theme.palette.primary.main;
        }
    };

    const getStatusColor = (status?: string) => {
        switch (status) {
            case 'ONLINE':  return '#4caf50';
            case 'AWAY':    return '#ff9800';
            case 'OFFLINE':
            default:        return '#9e9e9e';
        }
    };

    const getStatusLabel = (status?: string) => {
        if (!status) return 'Unknown';
        return status.charAt(0) + status.slice(1).toLowerCase();
    };

    const getDisplayName = () => {
        const profile = profileData?.employee_profile;
        return profile?.display_name?.trim()
            || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim()
            || profileData?.username
            || 'User';
    };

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
            ) : error === 'not_found' ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 2 }}>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>User not found</Typography>
                    <Typography color="text.secondary">
                        This user doesn't exist or may have been removed.
                    </Typography>
                    <Button
                        variant="outlined"
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate(-1)}
                        sx={{ borderRadius: '100px', mt: 1 }}
                    >
                        Go Back
                    </Button>
                </Box>
            ) : error === 'generic' ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 2 }}>
                    <Typography variant="h6" color="error">
                        Failed to load profile. Please try again.
                    </Typography>
                    <Button
                        variant="outlined"
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate(-1)}
                        sx={{ borderRadius: '100px', mt: 1 }}
                    >
                        Go Back
                    </Button>
                </Box>
            ) : (
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    {/* ── Sidebar card ── */}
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
                            backgroundColor: theme.palette.mode === 'dark'
                                ? 'rgba(255,255,255,0.02)'
                                : 'rgba(0,0,0,0.02)',
                        }}
                        elevation={0}
                    >
                        {/* Avatar with status dot */}
                        <Box sx={{ position: 'relative', mb: 2 }}>
                            <Avatar
                                src={profileData?.avatar_url || undefined}
                                sx={{
                                    width: 80,
                                    height: 80,
                                    bgcolor: getRoleColor(profileData?.role ?? ''),
                                    fontSize: 32,
                                    fontWeight: 700,
                                }}
                            >
                                {!profileData?.avatar_url && (
                                    getDisplayName().charAt(0).toUpperCase()
                                )}
                            </Avatar>
                            <Box
                                title={getStatusLabel(profileData?.status)}
                                sx={{
                                    position: 'absolute',
                                    bottom: 3,
                                    right: 3,
                                    width: 16,
                                    height: 16,
                                    borderRadius: '50%',
                                    backgroundColor: getStatusColor(profileData?.status),
                                    border: `2.5px solid ${theme.palette.background.paper}`,
                                }}
                            />
                        </Box>

                        <Typography variant="h6" sx={{ textAlign: 'center' }}>{getDisplayName()}</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
                            {profileData?.employee_profile?.job_title || profileData?.employee_profile?.department || profileData?.username}
                        </Typography>

                        {/* Role + Clearance badges */}
                        <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
                            <Box
                                sx={{
                                    px: 1.5,
                                    py: 0.5,
                                    borderRadius: '100px',
                                    backgroundColor: getRoleColor(profileData?.role ?? ''),
                                    color: 'white',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                }}
                            >
                                {profileData?.role}
                            </Box>
                            <Box
                                sx={{
                                    px: 1.5,
                                    py: 0.5,
                                    borderRadius: '100px',
                                    backgroundColor: 'rgba(21,101,192,0.13)',
                                    color: theme.palette.mode === 'dark' ? '#90caf9' : '#1565c0',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                }}
                            >
                                L{profileData?.clearance_level}
                            </Box>
                        </Box>

                        <Divider sx={{ my: 3, width: '100%' }} />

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

                    {/* ── Main info panel ── */}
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
                        <Typography variant="h6" sx={{ mb: 4, fontWeight: 700 }}>Employee Information</Typography>

                        <Grid container spacing={3} sx={{ maxWidth: 800 }}>
                            {/* Employee identity */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    <BadgeIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Employee
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                            {getDisplayName()}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {profileData?.employee_profile?.employee_id || profileData?.username}
                                        </Typography>
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Job title */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    <WorkIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Position
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                            {profileData?.employee_profile?.job_title || 'Not specified'}
                                        </Typography>
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Department */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    <BusinessIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Department
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                            {profileData?.employee_profile?.department || 'Not specified'}
                                        </Typography>
                                        {profileData?.employee_profile?.team && (
                                            <Typography variant="body2" color="text.secondary">
                                                {profileData.employee_profile.team}
                                            </Typography>
                                        )}
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Location */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    <PlaceIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Office
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                            {profileData?.employee_profile?.office_location || 'Not specified'}
                                        </Typography>
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Role */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    <VerifiedUserIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Role
                                        </Typography>
                                        <Box
                                            sx={{
                                                display: 'inline-block',
                                                px: 1.5,
                                                py: 0.5,
                                                borderRadius: '100px',
                                                backgroundColor: `${getRoleColor(profileData?.role ?? '')}20`,
                                                color: getRoleColor(profileData?.role ?? ''),
                                                fontSize: '0.8rem',
                                                fontWeight: 700,
                                            }}
                                        >
                                            {profileData?.role}
                                        </Box>
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Clearance Level */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    <SecurityIcon sx={{ color: theme.palette.primary.main, mt: 0.5 }} />
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Clearance Level
                                        </Typography>
                                        <Box
                                            sx={{
                                                display: 'inline-block',
                                                px: 1.5,
                                                py: 0.5,
                                                borderRadius: '100px',
                                                backgroundColor: 'rgba(21,101,192,0.13)',
                                                color: theme.palette.mode === 'dark' ? '#90caf9' : '#1565c0',
                                                fontSize: '0.8rem',
                                                fontWeight: 700,
                                            }}
                                        >
                                            L{profileData?.clearance_level}
                                        </Box>
                                    </Box>
                                </Paper>
                            </Grid>

                            {/* Status */}
                            <Grid item xs={12} md={6}>
                                <Paper
                                    sx={{
                                        p: 2.5,
                                        borderRadius: '12px',
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: 2,
                                        bgcolor: theme.palette.mode === 'dark'
                                            ? 'rgba(255,255,255,0.02)'
                                            : 'rgba(0,0,0,0.01)',
                                    }}
                                    elevation={0}
                                >
                                    {/* Coloured status dot used as the row icon */}
                                    <Box
                                        sx={{
                                            mt: 0.5,
                                            width: 22,
                                            height: 22,
                                            flexShrink: 0,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                width: 14,
                                                height: 14,
                                                borderRadius: '50%',
                                                backgroundColor: getStatusColor(profileData?.status),
                                                boxShadow: `0 0 6px ${getStatusColor(profileData?.status)}88`,
                                            }}
                                        />
                                    </Box>
                                    <Box>
                                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                                            Status
                                        </Typography>
                                        <Typography
                                            variant="body1"
                                            sx={{
                                                fontWeight: 600,
                                                color: getStatusColor(profileData?.status),
                                            }}
                                        >
                                            {getStatusLabel(profileData?.status)}
                                        </Typography>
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
