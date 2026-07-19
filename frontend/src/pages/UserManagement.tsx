import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  Snackbar,
  InputAdornment,
  useTheme,
  Grid,
  Tooltip,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PeopleIcon from '@mui/icons-material/People';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BlockIcon from '@mui/icons-material/Block';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LockResetIcon from '@mui/icons-material/LockReset';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';
import UserAvatar from '../components/UserAvatar';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface UserRow {
  id: string;
  username: string;
  email: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
  status: string;
  is_active: boolean;
  avatar_url?: string | null;
  created_at: string;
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

interface CreateForm {
  username: string;
  email: string;
  password: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
  employee_id: string;
  first_name: string;
  last_name: string;
  display_name: string;
  job_title: string;
  department: string;
  team: string;
  phone: string;
  office_location: string;
  hired_at: string;
}

interface EditForm {
  username: string;
  email: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
  employee_id: string;
  first_name: string;
  last_name: string;
  display_name: string;
  job_title: string;
  department: string;
  team: string;
  phone: string;
  office_location: string;
}

interface SnackbarState {
  open: boolean;
  message: string;
  severity: 'success' | 'error';
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

const ROLE_COLORS: Record<string, string> = {
  ADMIN:   '#dc2626',
  MANAGER: '#d97706',
  USER:    '#16a34a',
};

const CLEARANCE: Record<number, { bg: string; text: string }> = {
  1: { bg: 'rgba(22,163,74,0.12)',   text: '#16a34a' },
  2: { bg: 'rgba(37,99,235,0.12)',   text: '#2563eb' },
  3: { bg: 'rgba(217,119,6,0.12)',   text: '#d97706' },
  4: { bg: 'rgba(220,38,38,0.12)',   text: '#dc2626' },
};

const CLEARANCE_LABELS: Record<number, string> = {
  1: 'Public',
  2: 'Internal',
  3: 'Confidential',
  4: 'Secret',
};

const EMPTY_CREATE: CreateForm = {
  username: '',
  email: '',
  password: '',
  role: 'USER',
  clearance_level: 1,
  employee_id: '',
  first_name: '',
  last_name: '',
  display_name: '',
  job_title: '',
  department: '',
  team: '',
  phone: '',
  office_location: '',
  hired_at: '',
};

const EMPTY_EDIT: EditForm = {
  username: '',
  email: '',
  role: 'USER',
  clearance_level: 1,
  employee_id: '',
  first_name: '',
  last_name: '',
  display_name: '',
  job_title: '',
  department: '',
  team: '',
  phone: '',
  office_location: '',
};

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export default function UserManagement() {
  const theme    = useTheme();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // ── User list ────────────────────────────────────────────────────────────
  const [users,   setUsers]   = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // ── Create dialog ────────────────────────────────────────────────────────
  const [createOpen,    setCreateOpen]    = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [showPassword,  setShowPassword]  = useState(false);
  const [createForm,    setCreateForm]    = useState<CreateForm>(EMPTY_CREATE);

  // ── Edit dialog ──────────────────────────────────────────────────────────
  const [editUser,    setEditUser]    = useState<UserRow | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm,    setEditForm]    = useState<EditForm>(EMPTY_EDIT);

  // ── Delete dialog ────────────────────────────────────────────────────────
  const [deleteUser,    setDeleteUser]    = useState<UserRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Reset password dialog ────────────────────────────────────────────────
  const [resetPwUser,    setResetPwUser]    = useState<UserRow | null>(null);
  const [resetPwLoading, setResetPwLoading] = useState(false);
  const [resetPwResult,  setResetPwResult]  = useState<string | null>(null);

  // ── Snackbar ─────────────────────────────────────────────────────────────
  const [snackbar, setSnackbar] = useState<SnackbarState>({
    open: false, message: '', severity: 'success',
  });

  // ── Data fetching ─────────────────────────────────────────────────────────
  const fetchUsers = () => {
    setLoading(true);
    setError(null);
    api.get<UserRow[]>('/auth/users')
      .then(res => {
        const usersData = (res.data as any)?.data ?? res.data;
        setUsers(Array.isArray(usersData) ? usersData : []);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load users. Please try again.');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchUsers();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Non-admin guard (all hooks are already called above) ─────────────────
  if (user?.role !== 'ADMIN') {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100%',
          p: 4,
        }}
      >
        <Box
          sx={{
            maxWidth: 480,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Alert severity="error" sx={{ width: '100%' }}>
            This page is restricted to administrators.
          </Alert>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
          >
            Go Back
          </Button>
        </Box>
      </Box>
    );
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  const showSnackbar = (message: string, severity: 'success' | 'error') =>
    setSnackbar({ open: true, message, severity });

  const paginatedUsers = users.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const getEmployeeName = (row: UserRow) => {
    const profile = row.employee_profile;
    return profile?.display_name?.trim()
      || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim()
      || row.username;
  };

  const openEdit = (u: UserRow) => {
    setEditUser(u);
    setEditForm({
      username: u.username,
      email: u.email,
      role: u.role,
      clearance_level: u.clearance_level,
      employee_id: u.employee_profile?.employee_id || '',
      first_name: u.employee_profile?.first_name || '',
      last_name: u.employee_profile?.last_name || '',
      display_name: u.employee_profile?.display_name || '',
      job_title: u.employee_profile?.job_title || '',
      department: u.employee_profile?.department || '',
      team: u.employee_profile?.team || '',
      phone: u.employee_profile?.phone || '',
      office_location: u.employee_profile?.office_location || '',
    });
  };

  const closeCreate = () => {
    if (createLoading) return;
    setCreateOpen(false);
    setCreateForm(EMPTY_CREATE);
    setShowPassword(false);
  };

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    setCreateLoading(true);
    try {
      const payload = Object.fromEntries(
        Object.entries(createForm).filter(([, value]) => value !== '')
      );
      const res = await api.post<UserRow>('/auth/admin/users', payload);
      const createdUser = (res.data as any)?.data ?? res.data;
      setUsers(prev => [...prev, createdUser]);
      closeCreate();
      showSnackbar(`User "${getEmployeeName(createdUser)}" created successfully.`, 'success');
    } catch (err) {
      console.error('Failed to create user:', err);
      showSnackbar('Failed to create user. Please try again.', 'error');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleEdit = async () => {
    if (!editUser) return;
    setEditLoading(true);
    const { id } = editUser;
    try {
      const res = await api.put(`/auth/admin/users/${id}`, editForm);
      const updatedUser = (res.data as any)?.data ?? (res.data as any);
      setUsers(prev =>
        prev.map(u => u.id === id ? { ...u, ...updatedUser } : u)
      );
      setEditUser(null);
      showSnackbar(`User "${editForm.username}" updated successfully.`, 'success');
    } catch (err) {
      console.error('Failed to update user:', err);
      showSnackbar('Failed to update user. Please try again.', 'error');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    setDeleteLoading(true);
    const { id, username } = deleteUser;
    try {
      await api.delete(`/auth/admin/users/${id}`);
      setUsers(prev => prev.filter(u => u.id !== id));
      setDeleteUser(null);
      showSnackbar(`User "${username}" deleted successfully.`, 'success');
    } catch (err) {
      console.error('Failed to delete user:', err);
      showSnackbar('Failed to delete user. Please try again.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeactivate = async (target: UserRow) => {
    try {
      const res = await api.put(`/auth/admin/users/${target.id}/deactivate`);
      const updatedUser = (res.data as any)?.data ?? (res.data as any);
      setUsers(prev =>
        prev.map(u => u.id === target.id ? { ...u, ...updatedUser } : u)
      );
      const action = target.is_active ? 'deactivated' : 'activated';
      showSnackbar(`User "${target.username}" ${action} successfully.`, 'success');
    } catch (err) {
      console.error('Failed to toggle user status:', err);
      showSnackbar('Failed to update user status. Please try again.', 'error');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPwUser) return;
    setResetPwLoading(true);
    setResetPwResult(null);
    try {
      const res = await api.post(`/auth/admin/users/${resetPwUser.id}/reset-password`);
      const message = (res.data as any)?.message || 'Password reset successful';
      setResetPwResult(message);
      showSnackbar(`Password reset for "${resetPwUser.username}".`, 'success');
    } catch (err) {
      console.error('Failed to reset password:', err);
      showSnackbar('Failed to reset password. Please try again.', 'error');
    } finally {
      setResetPwLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 3, p: 1 }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>
              User Management
            </Typography>
            {!loading && (
              <Box
                sx={{
                  px: 1.5,
                  py: 0.25,
                  borderRadius: '100px',
                  bgcolor: theme.palette.mode === 'dark'
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(0,0,0,0.06)',
                  color: 'text.secondary',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                {users.length} {users.length === 1 ? 'user' : 'users'}
              </Box>
            )}
          </Box>
          <Typography variant="body2" color="textSecondary">
            Create and manage user accounts
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={() => setCreateOpen(true)}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
        >
          Create User
        </Button>
      </Box>

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <CircularProgress />
        </Box>

      ) : error ? (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            gap: 2,
          }}
        >
          <Alert severity="error" sx={{ maxWidth: 480, width: '100%' }}>
            {error}
          </Alert>
          <Button variant="outlined" onClick={fetchUsers}>
            Retry
          </Button>
        </Box>

      ) : users.length === 0 ? (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            gap: 2,
            py: 8,
          }}
        >
          <PeopleIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 1 }} />
          <Typography variant="h6" color="textSecondary">
            No users found
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
            Get started by creating the first user account.
          </Typography>
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            Create User
          </Button>
        </Box>

      ) : (
        <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow
                  sx={{
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'rgba(255,255,255,0.04)'
                        : theme.palette.action.hover,
                  }}
                >
                  <TableCell sx={{ fontWeight: 600 }}>Employee</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Department</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Clearance</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Joined</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedUsers.map(row => {
                  const roleColor  = ROLE_COLORS[row.role] ?? theme.palette.primary.main;
                  const clearance  = CLEARANCE[row.clearance_level];
                  const isSelf     = user.id === row.id;

                  return (
                    <TableRow key={row.id} hover sx={{ '& td': { py: 1.75 } }}>

                      {/* Avatar + Name */}
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <UserAvatar
                            src={row.avatar_url}
                            username={getEmployeeName(row)}
                            size={34}
                            sx={{
                              bgcolor: roleColor,
                              flexShrink: 0,
                            }}
                          />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {getEmployeeName(row)}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {row.employee_profile?.employee_id || row.username}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>

                      {/* Email */}
                      <TableCell>
                        <Typography variant="body2" color="textSecondary">
                          {row.email}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {row.employee_profile?.department || '-'}
                        </Typography>
                        {row.employee_profile?.job_title && (
                          <Typography variant="caption" color="textSecondary">
                            {row.employee_profile.job_title}
                          </Typography>
                        )}
                      </TableCell>

                      {/* Role chip */}
                      <TableCell>
                        <Box
                          sx={{
                            display: 'inline-flex',
                            px: 1.5,
                            py: 0.25,
                            borderRadius: '100px',
                            bgcolor: `${roleColor}22`,
                            color: roleColor,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                          }}
                        >
                          {row.role}
                        </Box>
                      </TableCell>

                      {/* Clearance chip */}
                      <TableCell>
                        <Box
                          sx={{
                            display: 'inline-flex',
                            px: 1.5,
                            py: 0.25,
                            borderRadius: '100px',
                            bgcolor: clearance?.bg ?? 'rgba(0,0,0,0.06)',
                            color: clearance?.text ?? 'text.primary',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                          }}
                        >
                          L{row.clearance_level}
                        </Box>
                      </TableCell>

                      {/* Status */}
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              flexShrink: 0,
                              bgcolor: row.is_active ? '#4caf50' : '#9e9e9e',
                            }}
                          />
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 500,
                              color: row.is_active ? '#4caf50' : '#9e9e9e',
                            }}
                          >
                            {row.is_active ? 'Active' : 'Inactive'}
                          </Typography>
                        </Box>
                      </TableCell>

                      {/* Joined */}
                      <TableCell>
                        <Typography
                          variant="body2"
                          color="textSecondary"
                          sx={{ whiteSpace: 'nowrap' }}
                        >
                          {new Date(row.created_at).toLocaleDateString()}
                        </Typography>
                      </TableCell>

                      {/* Actions */}
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                          {isSelf ? (
                            <Tooltip title="Cannot modify your own account">
                              <Box sx={{ display: 'flex', gap: 0.5 }}>
                                <IconButton size="small" disabled sx={{ color: 'text.disabled' }}>
                                  <EditIcon fontSize="small" />
                                </IconButton>
                                <IconButton size="small" disabled sx={{ color: 'text.disabled' }}>
                                  <BlockIcon fontSize="small" />
                                </IconButton>
                              </Box>
                            </Tooltip>
                          ) : (
                            <>
                              <Tooltip title="Edit user">
                                <IconButton
                                  size="small"
                                  onClick={() => openEdit(row)}
                                  sx={{ color: 'text.secondary' }}
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title={row.is_active ? 'Deactivate' : 'Activate'}>
                                <IconButton
                                  size="small"
                                  onClick={() => handleDeactivate(row)}
                                  sx={{ color: row.is_active ? '#e65100' : '#388e3c' }}
                                >
                                  {row.is_active
                                    ? <BlockIcon fontSize="small" />
                                    : <CheckCircleIcon fontSize="small" />
                                  }
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Reset password">
                                <IconButton
                                  size="small"
                                  onClick={() => { setResetPwUser(row); setResetPwResult(null); }}
                                  sx={{ color: 'text.secondary' }}
                                >
                                  <LockResetIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete user">
                                <IconButton
                                  size="small"
                                  onClick={() => setDeleteUser(row)}
                                  sx={{ color: '#dc2626' }}
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={users.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
          />
        </Paper>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          Create User Dialog
      ════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={createOpen}
        onClose={closeCreate}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Create Employee Account</DialogTitle>

        <DialogContent
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            pt: '12px !important',
          }}
        >
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField label="First name" value={createForm.first_name} onChange={e => setCreateForm(f => ({ ...f, first_name: e.target.value }))} required fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Last name" value={createForm.last_name} onChange={e => setCreateForm(f => ({ ...f, last_name: e.target.value }))} required fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Employee ID" value={createForm.employee_id} onChange={e => setCreateForm(f => ({ ...f, employee_id: e.target.value.toUpperCase() }))} required fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Display name" value={createForm.display_name} onChange={e => setCreateForm(f => ({ ...f, display_name: e.target.value }))} fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Job title" value={createForm.job_title} onChange={e => setCreateForm(f => ({ ...f, job_title: e.target.value }))} fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Department" value={createForm.department} onChange={e => setCreateForm(f => ({ ...f, department: e.target.value }))} fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Team" value={createForm.team} onChange={e => setCreateForm(f => ({ ...f, team: e.target.value }))} fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Office" value={createForm.office_location} onChange={e => setCreateForm(f => ({ ...f, office_location: e.target.value }))} fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Phone" value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Hire date" type="date" value={createForm.hired_at} onChange={e => setCreateForm(f => ({ ...f, hired_at: e.target.value }))} fullWidth size="small" InputLabelProps={{ shrink: true }} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Username" value={createForm.username} onChange={e => setCreateForm(f => ({ ...f, username: e.target.value }))} required fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Email" type="email" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} required fullWidth size="small" autoComplete="off" />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={createForm.password}
                onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
                required fullWidth size="small" autoComplete="new-password"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton size="small" edge="end" onClick={() => setShowPassword(v => !v)}>
                        {showPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>

          <FormControl size="small" fullWidth>
            <InputLabel>Role</InputLabel>
            <Select value={createForm.role} label="Role" onChange={(e: SelectChangeEvent) => setCreateForm(f => ({ ...f, role: e.target.value as CreateForm['role'] }))}>
              <MenuItem value="USER">User</MenuItem>
              <MenuItem value="MANAGER">Manager</MenuItem>
              <MenuItem value="ADMIN">Admin</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Clearance Level</InputLabel>
            <Select value={String(createForm.clearance_level)} label="Clearance Level" onChange={(e: SelectChangeEvent) => setCreateForm(f => ({ ...f, clearance_level: Number(e.target.value) as CreateForm['clearance_level'] }))}>
              {([1, 2, 3, 4] as const).map(lvl => (
                <MenuItem key={lvl} value={String(lvl)}>L{lvl} — {CLEARANCE_LABELS[lvl]}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={closeCreate} disabled={createLoading}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={createLoading || !createForm.username.trim() || !createForm.email.trim() || !createForm.password || !createForm.employee_id.trim() || !createForm.first_name.trim() || !createForm.last_name.trim()}
            sx={{ minWidth: 88 }}
          >
            {createLoading ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════
          Edit User Dialog (Full Edit)
      ════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!editUser}
        onClose={() => !editLoading && setEditUser(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Edit {editUser?.username}
        </DialogTitle>

        <DialogContent
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            pt: '12px !important',
          }}
        >
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField label="Username" value={editForm.username} onChange={e => setEditForm(f => ({ ...f, username: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Email" type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="First name" value={editForm.first_name} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Last name" value={editForm.last_name} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Employee ID" value={editForm.employee_id} onChange={e => setEditForm(f => ({ ...f, employee_id: e.target.value.toUpperCase() }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Display name" value={editForm.display_name} onChange={e => setEditForm(f => ({ ...f, display_name: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Job title" value={editForm.job_title} onChange={e => setEditForm(f => ({ ...f, job_title: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Department" value={editForm.department} onChange={e => setEditForm(f => ({ ...f, department: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Team" value={editForm.team} onChange={e => setEditForm(f => ({ ...f, team: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Phone" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField label="Office" value={editForm.office_location} onChange={e => setEditForm(f => ({ ...f, office_location: e.target.value }))} fullWidth size="small" autoComplete="off" disabled={editLoading} />
            </Grid>
          </Grid>

          <FormControl size="small" fullWidth>
            <InputLabel>Role</InputLabel>
            <Select value={editForm.role} label="Role" onChange={(e: SelectChangeEvent) => setEditForm(f => ({ ...f, role: e.target.value as EditForm['role'] }))} disabled={editLoading}>
              <MenuItem value="USER">User</MenuItem>
              <MenuItem value="MANAGER">Manager</MenuItem>
              <MenuItem value="ADMIN">Admin</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Clearance Level</InputLabel>
            <Select value={String(editForm.clearance_level)} label="Clearance Level" onChange={(e: SelectChangeEvent) => setEditForm(f => ({ ...f, clearance_level: Number(e.target.value) as EditForm['clearance_level'] }))} disabled={editLoading}>
              {([1, 2, 3, 4] as const).map(lvl => (
                <MenuItem key={lvl} value={String(lvl)}>L{lvl} — {CLEARANCE_LABELS[lvl]}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEditUser(null)} disabled={editLoading}>Cancel</Button>
          <Button variant="contained" onClick={handleEdit} disabled={editLoading} sx={{ minWidth: 88 }}>
            {editLoading ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════
          Delete Confirm Dialog
      ════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!deleteUser}
        onClose={() => !deleteLoading && setDeleteUser(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Delete {deleteUser?.username}?
        </DialogTitle>

        <DialogContent>
          <DialogContentText>
            This action cannot be undone and will permanently remove the user account.
          </DialogContentText>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setDeleteUser(null)} disabled={deleteLoading}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleteLoading} sx={{ minWidth: 88 }}>
            {deleteLoading ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════
          Reset Password Dialog
      ════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!resetPwUser}
        onClose={() => !resetPwLoading && setResetPwUser(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Reset Password for {resetPwUser?.username}
        </DialogTitle>

        <DialogContent>
          {resetPwResult ? (
            <Box>
              <Alert severity="success" sx={{ mb: 2 }}>
                Password has been reset successfully.
              </Alert>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Temporary password:
              </Typography>
              <Paper
                variant="outlined"
                sx={{
                  p: 2,
                  fontFamily: 'monospace',
                  fontSize: '1rem',
                  wordBreak: 'break-all',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
                }}
              >
                {resetPwResult.replace(/.*Temporary password: /, '')}
              </Paper>
              <Typography variant="caption" color="textSecondary" sx={{ mt: 1, display: 'block' }}>
                Share this password securely with the user. They should change it after first login.
              </Typography>
            </Box>
          ) : (
            <DialogContentText>
              This will generate a temporary password for the user. They will need to change it on next login.
            </DialogContentText>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setResetPwUser(null)} disabled={resetPwLoading}>
            {resetPwResult ? 'Close' : 'Cancel'}
          </Button>
          {!resetPwResult && (
            <Button
              variant="contained"
              onClick={handleResetPassword}
              disabled={resetPwLoading}
              sx={{ minWidth: 88 }}
            >
              {resetPwLoading ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : 'Reset'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════
          Snackbar
      ════════════════════════════════════════════════════════════════════ */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snackbar.severity}
          variant="filled"
          onClose={() => setSnackbar(s => ({ ...s, open: false }))}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
