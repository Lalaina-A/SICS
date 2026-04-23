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
  Avatar,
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
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PeopleIcon from '@mui/icons-material/People';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuthStore } from '../store/authStore';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface UserRow {
  id: number;
  username: string;
  email: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
  status: string;
  is_active: boolean;
  created_at: string;
}

interface CreateForm {
  username: string;
  email: string;
  password: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
}

interface EditForm {
  role: 'USER' | 'MANAGER' | 'ADMIN';
  clearance_level: 1 | 2 | 3 | 4;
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
  ADMIN:   '#d32f2f',
  MANAGER: '#f57c00',
  USER:    '#388e3c',
};

const CLEARANCE: Record<number, { bg: string; text: string }> = {
  1: { bg: 'rgba(56,142,60,0.12)',  text: '#388e3c' },
  2: { bg: 'rgba(21,101,192,0.12)', text: '#1565c0' },
  3: { bg: 'rgba(230,81,0,0.12)',   text: '#e65100' },
  4: { bg: 'rgba(198,40,40,0.12)',  text: '#c62828' },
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

  // ── Create dialog ────────────────────────────────────────────────────────
  const [createOpen,    setCreateOpen]    = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [showPassword,  setShowPassword]  = useState(false);
  const [createForm,    setCreateForm]    = useState<CreateForm>(EMPTY_CREATE);

  // ── Edit dialog ──────────────────────────────────────────────────────────
  const [editUser,    setEditUser]    = useState<UserRow | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm,    setEditForm]    = useState<EditForm>({ role: 'USER', clearance_level: 1 });

  // ── Delete dialog ────────────────────────────────────────────────────────
  const [deleteUser,    setDeleteUser]    = useState<UserRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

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

  const openEdit = (u: UserRow) => {
    setEditUser(u);
    setEditForm({ role: u.role, clearance_level: u.clearance_level });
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
      const res = await api.post<UserRow>('/auth/admin/users', createForm);
      const createdUser = (res.data as any)?.data ?? res.data;
      setUsers(prev => [...prev, createdUser]);
      closeCreate();
      showSnackbar(`User "${createdUser.username}" created successfully.`, 'success');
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
    const { id, username } = editUser;
    try {
      await api.put(`/auth/admin/users/${id}/role`, editForm);
      setUsers(prev =>
        prev.map(u =>
          u.id === id
            ? { ...u, role: editForm.role, clearance_level: editForm.clearance_level }
            : u
        )
      );
      setEditUser(null);
      showSnackbar(`User "${username}" updated successfully.`, 'success');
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
                    bgcolor: theme.palette.mode === 'dark'
                      ? 'rgba(255,255,255,0.04)'
                      : '#f5f5f5',
                  }}
                >
                  <TableCell sx={{ fontWeight: 600 }}>User</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Clearance</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Joined</TableCell>
                  <TableCell sx={{ fontWeight: 600 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map(row => {
                  const roleColor  = ROLE_COLORS[row.role] ?? theme.palette.primary.main;
                  const clearance  = CLEARANCE[row.clearance_level];
                  const isSelf     = user.id === row.id;

                  return (
                    <TableRow key={row.id} hover>

                      {/* Avatar + Name */}
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar
                            sx={{
                              bgcolor: roleColor,
                              width: 34,
                              height: 34,
                              fontSize: 15,
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {row.username.charAt(0).toUpperCase()}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {row.username}
                          </Typography>
                        </Box>
                      </TableCell>

                      {/* Email */}
                      <TableCell>
                        <Typography variant="body2" color="textSecondary">
                          {row.email}
                        </Typography>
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
                        {!isSelf && (
                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                            <IconButton
                              size="small"
                              onClick={() => openEdit(row)}
                              title="Edit user"
                              sx={{ color: 'text.secondary' }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => setDeleteUser(row)}
                              title="Delete user"
                              sx={{ color: '#d32f2f' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* ════════════════════════════════════════════════════════════════════
          Create User Dialog
      ════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={createOpen}
        onClose={closeCreate}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Create User</DialogTitle>

        <DialogContent
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            pt: '12px !important',
          }}
        >
          <TextField
            label="Username"
            value={createForm.username}
            onChange={e => setCreateForm(f => ({ ...f, username: e.target.value }))}
            required
            fullWidth
            size="small"
            autoComplete="off"
          />

          <TextField
            label="Email"
            type="email"
            value={createForm.email}
            onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))}
            required
            fullWidth
            size="small"
            autoComplete="off"
          />

          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={createForm.password}
            onChange={e => setCreateForm(f => ({ ...f, password: e.target.value }))}
            required
            fullWidth
            size="small"
            autoComplete="new-password"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    edge="end"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword
                      ? <VisibilityOffIcon fontSize="small" />
                      : <VisibilityIcon   fontSize="small" />
                    }
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <FormControl size="small" fullWidth>
            <InputLabel>Role</InputLabel>
            <Select
              value={createForm.role}
              label="Role"
              onChange={(e: SelectChangeEvent) =>
                setCreateForm(f => ({
                  ...f,
                  role: e.target.value as CreateForm['role'],
                }))
              }
            >
              <MenuItem value="USER">User</MenuItem>
              <MenuItem value="MANAGER">Manager</MenuItem>
              <MenuItem value="ADMIN">Admin</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Clearance Level</InputLabel>
            <Select
              value={String(createForm.clearance_level)}
              label="Clearance Level"
              onChange={(e: SelectChangeEvent) =>
                setCreateForm(f => ({
                  ...f,
                  clearance_level: Number(e.target.value) as CreateForm['clearance_level'],
                }))
              }
            >
              {([1, 2, 3, 4] as const).map(lvl => (
                <MenuItem key={lvl} value={String(lvl)}>
                  L{lvl} — {CLEARANCE_LABELS[lvl]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={closeCreate} disabled={createLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={
              createLoading ||
              !createForm.username.trim() ||
              !createForm.email.trim() ||
              !createForm.password
            }
            sx={{ minWidth: 88 }}
          >
            {createLoading
              ? <CircularProgress size={18} sx={{ color: 'inherit' }} />
              : 'Create'
            }
          </Button>
        </DialogActions>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════
          Edit Role Dialog
      ════════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={!!editUser}
        onClose={() => !editLoading && setEditUser(null)}
        maxWidth="xs"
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
          <FormControl size="small" fullWidth>
            <InputLabel>Role</InputLabel>
            <Select
              value={editForm.role}
              label="Role"
              onChange={(e: SelectChangeEvent) =>
                setEditForm(f => ({
                  ...f,
                  role: e.target.value as EditForm['role'],
                }))
              }
            >
              <MenuItem value="USER">User</MenuItem>
              <MenuItem value="MANAGER">Manager</MenuItem>
              <MenuItem value="ADMIN">Admin</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Clearance Level</InputLabel>
            <Select
              value={String(editForm.clearance_level)}
              label="Clearance Level"
              onChange={(e: SelectChangeEvent) =>
                setEditForm(f => ({
                  ...f,
                  clearance_level: Number(e.target.value) as EditForm['clearance_level'],
                }))
              }
            >
              {([1, 2, 3, 4] as const).map(lvl => (
                <MenuItem key={lvl} value={String(lvl)}>
                  L{lvl} — {CLEARANCE_LABELS[lvl]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEditUser(null)} disabled={editLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleEdit}
            disabled={editLoading}
            sx={{ minWidth: 88 }}
          >
            {editLoading
              ? <CircularProgress size={18} sx={{ color: 'inherit' }} />
              : 'Save'
            }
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
          <Button onClick={() => setDeleteUser(null)} disabled={deleteLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={deleteLoading}
            sx={{ minWidth: 88 }}
          >
            {deleteLoading
              ? <CircularProgress size={18} sx={{ color: 'inherit' }} />
              : 'Delete'
            }
          </Button>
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
