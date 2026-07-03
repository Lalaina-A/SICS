import {
    Box,
    Typography,
    Paper,
    Avatar,
    useTheme,
    Grid,
    TextField,
    InputAdornment,
    Button,
    CircularProgress,
} from '@mui/material';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';
import api from '../api/client';

interface Employee {
    id: string;
    username: string;
    email: string;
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
        office_location?: string | null;
    } | null;
}

export default function EmployeeDirectory() {
    const theme = useTheme();
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [employees, setEmployees] = useState<Employee[]>([]);

    const fetchEmployees = () => {
        setLoading(true);
        setError(null);
        api.get<Employee[]>('/auth/users')
            .then(res => {
                const usersData = (res.data as any)?.data ?? res.data;
                setEmployees(Array.isArray(usersData) ? usersData : []);
                setLoading(false);
            })
            .catch(() => {
                setError('Failed to load employees. Please try again.');
                setLoading(false);
            });
    };

    useEffect(() => {
        fetchEmployees();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const getEmployeeName = (emp: Employee) => {
        const profile = emp.employee_profile;
        return profile?.display_name?.trim()
            || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim()
            || emp.username;
    };

    const filteredEmployees = employees.filter(emp => {
        const profile = emp.employee_profile;
        const haystack = [
            getEmployeeName(emp),
            emp.username,
            emp.email,
            emp.role,
            profile?.employee_id,
            profile?.job_title,
            profile?.department,
            profile?.team,
            profile?.office_location,
        ].filter(Boolean).join(' ').toLowerCase();

        return haystack.includes(searchQuery.toLowerCase());
    });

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

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 3, p: 1 }}>
            {/* Header row */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>Employee Directory</Typography>
                <TextField
                    placeholder="Search employees..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    size="small"
                    sx={{ minWidth: 300 }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon color="action" />
                            </InputAdornment>
                        ),
                        sx: {
                            borderRadius: '100px',
                            backgroundColor: theme.palette.mode === 'dark'
                                ? 'rgba(255,255,255,0.05)'
                                : 'rgba(0,0,0,0.03)',
                            '& fieldset': { border: 'none' },
                        },
                    }}
                />
            </Box>

            {/* Body */}
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
                    <CircularProgress />
                </Box>
            ) : error ? (
                <Box sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 1,
                    gap: 2,
                }}>
                    <Typography variant="h6" color="error" sx={{ textAlign: 'center' }}>
                        {error}
                    </Typography>
                    <Button variant="outlined" onClick={fetchEmployees}>
                        Retry
                    </Button>
                </Box>
            ) : (
                <Box sx={{
                    flex: 1,
                    overflowY: 'auto',
                    p: 1,
                    '&::-webkit-scrollbar': { width: '6px' },
                    '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '6px' },
                }}>
                    <Grid container spacing={3}>
                        {filteredEmployees.map(emp => (
                            <Grid item xs={12} sm={6} md={4} lg={3} key={emp.id}>
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 3,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        borderRadius: '16px',
                                        border: `1px solid ${theme.palette.divider}`,
                                        transition: 'all 0.2s ease',
                                        cursor: 'pointer',
                                        '&:hover': {
                                            transform: 'translateY(-4px)',
                                            boxShadow: theme.palette.mode === 'dark'
                                                ? '0 8px 24px rgba(0,0,0,0.4)'
                                                : '0 8px 24px rgba(0,0,0,0.08)',
                                            borderColor: theme.palette.primary.main,
                                        },
                                    }}
                                    onClick={() => navigate(`/profile/${emp.id}`)}
                                >
                                    {/* Avatar with status dot */}
                                    <Box sx={{ position: 'relative', mb: 2 }}>
                                        <Avatar
                                            src={emp.avatar_url ?? undefined}
                                            sx={{
                                                width: 64,
                                                height: 64,
                                                bgcolor: getRoleColor(emp.role),
                                                fontSize: 24,
                                                fontWeight: 700,
                                            }}
                                        >
                                            {!emp.avatar_url && getEmployeeName(emp).charAt(0).toUpperCase()}
                                        </Avatar>
                                        {/* Status indicator dot */}
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                bottom: 2,
                                                right: 2,
                                                width: 14,
                                                height: 14,
                                                borderRadius: '50%',
                                                backgroundColor: getStatusColor(emp.status),
                                                border: `2px solid ${theme.palette.background.paper}`,
                                            }}
                                        />
                                    </Box>

                                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, textAlign: 'center' }}>
                                        {getEmployeeName(emp)}
                                    </Typography>

                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1, textAlign: 'center', minHeight: 22 }}>
                                        {emp.employee_profile?.job_title || emp.employee_profile?.department || emp.email}
                                    </Typography>

                                    {/* Role badge + Clearance badge */}
                                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center', mb: 2 }}>
                                        <Box
                                            sx={{
                                                px: 1.5,
                                                py: 0.5,
                                                borderRadius: '100px',
                                                backgroundColor: `${getRoleColor(emp.role)}20`,
                                                color: getRoleColor(emp.role),
                                                fontSize: '0.7rem',
                                                fontWeight: 700,
                                            }}
                                        >
                                            {emp.role}
                                        </Box>
                                        <Box
                                            sx={{
                                                px: 1.5,
                                                py: 0.5,
                                                borderRadius: '100px',
                                                backgroundColor: 'rgba(21,101,192,0.12)',
                                                color: '#1565c0',
                                                fontSize: '0.7rem',
                                                fontWeight: 700,
                                            }}
                                        >
                                            L{emp.clearance_level}
                                        </Box>
                                    </Box>

                                    <Typography variant="caption" color="text.secondary" sx={{ mb: 2, textAlign: 'center' }}>
                                        {[
                                            emp.employee_profile?.employee_id,
                                            emp.employee_profile?.department,
                                        ].filter(Boolean).join(' | ') || emp.email}
                                    </Typography>

                                    <Button
                                        variant="outlined"
                                        size="small"
                                        fullWidth
                                        sx={{ borderRadius: '100px' }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/profile/${emp.id}`);
                                        }}
                                    >
                                        View Profile
                                    </Button>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>

                    {filteredEmployees.length === 0 && !loading && (
                        <Box sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            py: 10,
                            opacity: 0.5,
                        }}>
                            <SearchIcon sx={{ fontSize: 64, mb: 2 }} />
                            <Typography variant="h6">No employees found.</Typography>
                        </Box>
                    )}
                </Box>
            )}
        </Box>
    );
}
