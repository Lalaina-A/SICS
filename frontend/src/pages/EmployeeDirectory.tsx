import { Box, Typography, Paper, Avatar, useTheme, Grid, TextField, InputAdornment, Button, CircularProgress } from '@mui/material';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';

interface Employee {
    id: number;
    username: string;
    role: string;
}

const mockEmployees: Employee[] = [
    { id: 1, username: 'Admin_Super', role: 'ADMIN' },
    { id: 2, username: 'Alice', role: 'MANAGER' },
    { id: 3, username: 'Bob', role: 'ADMIN' },
    { id: 4, username: 'Charlie', role: 'USER' },
    { id: 5, username: 'Dave', role: 'USER' },
    { id: 6, username: 'Eve', role: 'MANAGER' },
    { id: 7, username: 'Frank', role: 'USER' },
    { id: 8, username: 'Grace', role: 'USER' },
];

export default function EmployeeDirectory() {
    const theme = useTheme();
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [employees, setEmployees] = useState<Employee[]>([]);

    useEffect(() => {
        // Simulate API fetch delay
        const timer = setTimeout(() => {
            setEmployees(mockEmployees);
            setLoading(false);
        }, 500);
        return () => clearTimeout(timer);
    }, []);

    const filteredEmployees = employees.filter(emp =>
        emp.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.role.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'ADMIN': return '#d32f2f';
            case 'MANAGER': return '#f57c00';
            case 'USER': return '#388e3c';
            default: return theme.palette.primary.main;
        }
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 3, p: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>Employee Directory</Typography>
                <TextField
                    placeholder="Search by name or role..."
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
                        sx: { borderRadius: '100px', backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', '& fieldset': { border: 'none' } }
                    }}
                />
            </Box>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <Box sx={{ flex: 1, overflowY: 'auto', p: 1, '&::-webkit-scrollbar': { width: '6px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '6px' } }}>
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
                                            boxShadow: theme.palette.mode === 'dark' ? '0 8px 24px rgba(0,0,0,0.4)' : '0 8px 24px rgba(0,0,0,0.08)',
                                            borderColor: theme.palette.primary.main,
                                        }
                                    }}
                                    onClick={() => navigate(`/profile/${emp.id}`)}
                                >
                                    <Avatar
                                        sx={{
                                            width: 64,
                                            height: 64,
                                            bgcolor: getRoleColor(emp.role),
                                            fontSize: 24,
                                            fontWeight: 700,
                                            mb: 2,
                                        }}
                                    >
                                        {emp.username.charAt(0).toUpperCase()}
                                    </Avatar>
                                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5, textAlign: 'center' }}>
                                        {emp.username}
                                    </Typography>
                                    <Box
                                        sx={{
                                            px: 1.5,
                                            py: 0.5,
                                            borderRadius: '100px',
                                            backgroundColor: `${getRoleColor(emp.role)}20`,
                                            color: getRoleColor(emp.role),
                                            fontSize: '0.7rem',
                                            fontWeight: 700,
                                            mb: 2,
                                        }}
                                    >
                                        {emp.role}
                                    </Box>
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
                    {filteredEmployees.length === 0 && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', py: 10, opacity: 0.5 }}>
                            <SearchIcon sx={{ fontSize: 64, mb: 2 }} />
                            <Typography variant="h6">No employees found.</Typography>
                        </Box>
                    )}
                </Box>
            )}
        </Box>
    );
}
