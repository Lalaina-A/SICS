import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Switch,
  CircularProgress,
  Tooltip,
  Avatar,
  Divider,
  InputAdornment,
  useTheme,
  Alert,
  List,
  ListItem,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
} from "@mui/material";
import { useState, useEffect, useCallback } from "react";
import AddIcon from "@mui/icons-material/Add";
import GroupIcon from "@mui/icons-material/Group";
import LockIcon from "@mui/icons-material/Lock";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import SearchIcon from "@mui/icons-material/Search";
import PersonIcon from "@mui/icons-material/Person";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";
import UserAvatar from "../components/UserAvatar";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChannelMember {
  id: string;
  username: string;
}

interface Channel {
  id: string;
  name: string;
  description: string;
  is_private: boolean;
  clearance_required: number;
  members: ChannelMember[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CLEARANCE_COLORS: Record<number, string> = {
  1: "#4caf50",
  2: "#2196f3",
  3: "#ff9800",
  4: "#f44336",
};

const CLEARANCE_LABELS: Record<number, string> = {
  1: "Level 1 — Public",
  2: "Level 2 — Restricted",
  3: "Level 3 — Confidential",
  4: "Level 4 — Top Secret",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ChannelsManager() {
  const theme = useTheme();
  const { user } = useAuthStore();

  // ── Data state ──────────────────────────────────────────────────────────────
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  // ── Create dialog state ────────────────────────────────────────────────────
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formClearance, setFormClearance] = useState<number>(1);
  const [formPrivate, setFormPrivate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [nameError, setNameError] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  // ── Invite dialog state ────────────────────────────────────────────────────
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteChannelId, setInviteChannelId] = useState<string | null>(null);
  const [inviteChannelName, setInviteChannelName] = useState("");
  const [inviteSearch, setInviteSearch] = useState("");
  const [inviteUsers, setInviteUsers] = useState<any[]>([]);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviting, setInviting] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // ─── Derived ─────────────────────────────────────────────────────────────────

  const canCreate = user?.role === "ADMIN" || user?.role === "MANAGER";
  const maxClearance = user?.clearance_level ?? 1;

  const isMember = (channel: Channel) =>
    channel.members?.some((m) => m.id === user?.id) ?? false;

  const hasRequiredClearance = (channel: Channel) =>
    (user?.clearance_level ?? 0) >= channel.clearance_required;

  const filteredChannels = channels.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // ─── Data fetching ────────────────────────────────────────────────────────────

  const fetchChannels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/social/chat/channels");
      setChannels(res.data ?? []);
    } catch (err) {
      console.error("[ChannelsManager] Failed to fetch channels:", err);
      setError("Failed to load channels. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  // ─── Join channel ──────────────────────────────────────────────────────────

  const handleJoin = async (channelId: string) => {
    setJoiningId(channelId);
    try {
      await api.post(`/social/chat/channels/${channelId}/join`);
      await fetchChannels();
    } catch (err) {
      console.error("[ChannelsManager] Failed to join channel:", err);
    } finally {
      setJoiningId(null);
    }
  };

  // ─── Create channel ────────────────────────────────────────────────────────

  const handleCreate = async () => {
    if (!formName.trim()) {
      setNameError("Channel name is required.");
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      await api.post("/social/chat/channels", {
        name: formName.trim(),
        description: formDescription.trim(),
        is_private: formPrivate,
        clearance_required: formClearance,
      });
      await fetchChannels();
      handleCloseDialog();
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ??
        err?.response?.data?.message ??
        "Failed to create channel. Please try again.";
      setCreateError(String(msg));
      console.error("[ChannelsManager] Failed to create channel:", err);
    } finally {
      setCreating(false);
    }
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setFormName("");
    setFormDescription("");
    setFormClearance(1);
    setFormPrivate(false);
    setNameError("");
    setCreateError(null);
  };

  // ─── Invite to channel ────────────────────────────────────────────────────

  const openInviteDialog = (channelId: string, channelName: string) => {
    setInviteChannelId(channelId);
    setInviteChannelName(channelName);
    setInviteSearch("");
    setInviteUsers([]);
    setInviteSuccess(null);
    setInviteError(null);
    setInviteDialogOpen(true);
  };

  const closeInviteDialog = () => {
    setInviteDialogOpen(false);
    setInviteChannelId(null);
    setInviteChannelName("");
    setInviteSearch("");
    setInviteUsers([]);
    setInviteSuccess(null);
    setInviteError(null);
  };

  const searchUsersForInvite = useCallback(async (query: string) => {
    if (!query.trim()) {
      setInviteUsers([]);
      return;
    }
    setInviteLoading(true);
    try {
      const res = await api.get("/auth/users");
      const allUsers = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      const filtered = allUsers.filter((u: any) =>
        u.id !== user?.id &&
        (u.username?.toLowerCase().includes(query.toLowerCase()) ||
         u.email?.toLowerCase().includes(query.toLowerCase()))
      );
      setInviteUsers(filtered);
    } catch {
      setInviteUsers([]);
    } finally {
      setInviteLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    const timer = setTimeout(() => searchUsersForInvite(inviteSearch), 300);
    return () => clearTimeout(timer);
  }, [inviteSearch, searchUsersForInvite]);

  const handleInviteUser = async (targetUserId: string) => {
    if (!inviteChannelId) return;
    setInviting(targetUserId);
    setInviteError(null);
    setInviteSuccess(null);
    try {
      await api.post(`/social/chat/channels/${inviteChannelId}/invite`, { userId: targetUserId });
      const invitedUser = inviteUsers.find((u: any) => u.id === targetUserId);
      setInviteSuccess(`${invitedUser?.username ?? 'User'} has been added to the channel.`);
      setInviteUsers(prev => prev.filter((u: any) => u.id !== targetUserId));
      await fetchChannels();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.response?.data?.detail ?? 'Failed to invite user.';
      setInviteError(String(msg));
    } finally {
      setInviting(null);
    }
  };

  // ─── Render helpers ───────────────────────────────────────────────────────────

  const renderJoinButton = (channel: Channel) => {
    const joined = isMember(channel);
    const clearanceOk = hasRequiredClearance(channel);

    if (joined) {
      return (
        <Chip
          icon={<CheckCircleIcon sx={{ fontSize: "1rem !important" }} />}
          label="Joined"
          size="small"
          sx={{
            fontWeight: 600,
            fontSize: "0.75rem",
            bgcolor:
              theme.palette.mode === "dark"
                ? "rgba(76,175,80,0.15)"
                : "rgba(76,175,80,0.1)",
            color: "#4caf50",
            border: "1px solid rgba(76,175,80,0.3)",
          }}
        />
      );
    }

    return (
      <Tooltip
        title={
          !clearanceOk
            ? `Requires clearance level ${channel.clearance_required}. You have level ${user?.clearance_level ?? 0}.`
            : "Join this channel"
        }
      >
        <span>
          <Button
            variant="contained"
            size="small"
            disabled={!clearanceOk || joiningId === channel.id}
            onClick={() => handleJoin(channel.id)}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
              fontSize: "0.8rem",
              px: 2,
              minWidth: 72,
              boxShadow: "none",
              "&:hover": { boxShadow: "none" },
            }}
          >
            {joiningId === channel.id ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              "Join"
            )}
          </Button>
        </span>
      </Tooltip>
    );
  };

  // ─── Render ────────────────────────────────────────────────────────────────────

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: "auto" }}>
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        gap={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight="700"
            sx={{ letterSpacing: "-0.5px" }}
          >
            Channels
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {loading
              ? "Loading…"
              : `${channels.length} channel${channels.length !== 1 ? "s" : ""} available`}
          </Typography>
        </Box>

        <Stack direction="row" gap={1.5} alignItems="center">
          <TextField
            placeholder="Search channels…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon
                    fontSize="small"
                    sx={{ color: "text.secondary" }}
                  />
                </InputAdornment>
              ),
              sx: {
                borderRadius: "10px",
                backgroundColor:
                  theme.palette.mode === "dark"
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(0,0,0,0.03)",
                "& fieldset": { border: "none" },
                minWidth: 220,
              },
            }}
          />
          {canCreate && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setDialogOpen(true)}
              sx={{
                borderRadius: "10px",
                fontWeight: 600,
                textTransform: "none",
                whiteSpace: "nowrap",
                boxShadow: "none",
                "&:hover": { boxShadow: "none" },
              }}
            >
              Create Channel
            </Button>
          )}
        </Stack>
      </Stack>

      {/* ── Error alert ─────────────────────────────────────────────────────── */}
      {error && (
        <Alert
          severity="error"
          onClose={() => setError(null)}
          sx={{ mb: 2, borderRadius: "12px" }}
        >
          {error}
        </Alert>
      )}

      {/* ── Channel grid ────────────────────────────────────────────────────── */}
      {loading ? (
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            py: 12,
          }}
        >
          <CircularProgress />
        </Box>
      ) : filteredChannels.length === 0 ? (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            py: 12,
            opacity: 0.45,
            gap: 1.5,
          }}
        >
          <GroupIcon sx={{ fontSize: 64 }} />
          <Typography variant="h6" fontWeight="600">
            {searchQuery ? "No channels match your search" : "No channels yet"}
          </Typography>
          {canCreate && !searchQuery && (
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setDialogOpen(true)}
              sx={{
                mt: 1,
                borderRadius: "10px",
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Create the first channel
            </Button>
          )}
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "1fr 1fr",
              md: "1fr 1fr 1fr",
            },
            gap: 2,
          }}
        >
          {filteredChannels.map((channel) => {
            const joined = isMember(channel);
            const clearanceOk = hasRequiredClearance(channel);

            return (
              <Card
                key={channel.id}
                sx={{
                  borderRadius: "20px",
                  border: `1px solid ${
                    joined ? "rgba(76,175,80,0.25)" : theme.palette.divider
                  }`,
                  boxShadow: "none",
                  display: "flex",
                  flexDirection: "column",
                  transition: "transform 0.15s ease, box-shadow 0.15s ease",
                  opacity: !clearanceOk && !joined ? 0.65 : 1,
                  "&:hover": {
                    transform: "translateY(-2px)",
                    boxShadow:
                      theme.palette.mode === "dark"
                        ? "0 8px 32px rgba(0,0,0,0.35)"
                        : "0 8px 32px rgba(0,0,0,0.09)",
                  },
                }}
              >
                <CardContent
                  sx={{
                    p: 2.5,
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  {/* Card header row */}
                  <Stack
                    direction="row"
                    alignItems="flex-start"
                    gap={1.5}
                    sx={{ mb: 1.5 }}
                  >
                    <Avatar
                      sx={{
                        bgcolor: joined
                          ? "rgba(76,175,80,0.15)"
                          : theme.palette.mode === "dark"
                            ? "rgba(255,255,255,0.08)"
                            : "rgba(0,0,0,0.05)",
                        color: joined
                          ? "#4caf50"
                          : theme.palette.text.secondary,
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                      }}
                    >
                      {channel.is_private ? (
                        <LockIcon fontSize="small" />
                      ) : (
                        <GroupIcon fontSize="small" />
                      )}
                    </Avatar>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        gap={0.75}
                        flexWrap="wrap"
                      >
                        <Typography
                          variant="subtitle1"
                          fontWeight="700"
                          noWrap
                          sx={{ fontSize: "1rem", maxWidth: "100%" }}
                        >
                          {channel.name}
                        </Typography>
                        {channel.clearance_required > 0 && (
                          <Tooltip
                            title={
                              CLEARANCE_LABELS[channel.clearance_required] ??
                              `Level ${channel.clearance_required}`
                            }
                          >
                            <Chip
                              label={`L${channel.clearance_required}`}
                              size="small"
                              sx={{
                                height: 20,
                                fontSize: "0.65rem",
                                fontWeight: 700,
                                bgcolor:
                                  CLEARANCE_COLORS[
                                    channel.clearance_required
                                  ] ?? "#9e9e9e",
                                color: "#fff",
                                flexShrink: 0,
                                "& .MuiChip-label": { px: 0.75 },
                              }}
                            />
                          </Tooltip>
                        )}
                        {channel.is_private && (
                          <Tooltip title="Private channel">
                            <LockIcon
                              sx={{
                                fontSize: "0.875rem",
                                color: "text.disabled",
                                flexShrink: 0,
                              }}
                            />
                          </Tooltip>
                        )}
                      </Stack>

                      <Stack
                        direction="row"
                        alignItems="center"
                        gap={1}
                        sx={{ mt: 0.25 }}
                      >
                        <PersonIcon
                          sx={{ fontSize: "0.8rem", color: "text.disabled" }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {channel.members?.length ?? 0} member
                          {(channel.members?.length ?? 0) !== 1 ? "s" : ""}
                        </Typography>
                        {!channel.is_private && (
                          <>
                            <Typography variant="caption" color="text.disabled">
                              ·
                            </Typography>
                            <LockOpenIcon
                              sx={{
                                fontSize: "0.8rem",
                                color: "text.disabled",
                              }}
                            />
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              Public
                            </Typography>
                          </>
                        )}
                      </Stack>
                    </Box>
                  </Stack>

                  <Divider sx={{ mb: 1.5 }} />

                  {/* Description */}
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      flex: 1,
                      mb: 2,
                      lineHeight: 1.6,
                      fontSize: "0.875rem",
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      minHeight: "3.6em",
                    }}
                  >
                    {channel.description || (
                      <Box
                        component="span"
                        sx={{ fontStyle: "italic", opacity: 0.6 }}
                      >
                        No description provided.
                      </Box>
                    )}
                  </Typography>

                  {/* Clearance warning */}
                  {!clearanceOk && !joined && (
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        mb: 1.5,
                        color:
                          CLEARANCE_COLORS[channel.clearance_required] ??
                          "text.secondary",
                        fontWeight: 500,
                      }}
                    >
                      Requires clearance L{channel.clearance_required} — you
                      have L{user?.clearance_level ?? 0}
                    </Typography>
                  )}

                  {/* Actions row */}
                  <Stack direction="row" justifyContent="flex-end" gap={1}>
                    {joined && channel.is_private && (
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<PersonAddIcon sx={{ fontSize: '1rem !important' }} />}
                        onClick={() => openInviteDialog(channel.id, channel.name)}
                        sx={{
                          borderRadius: "8px",
                          textTransform: "none",
                          fontWeight: 600,
                          fontSize: "0.8rem",
                          px: 2,
                        }}
                      >
                        Invite
                      </Button>
                    )}
                    {renderJoinButton(channel)}
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}

      {/* ── Create Channel Dialog ───────────────────────────────────────────── */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: "20px", p: 0.5 },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "1.25rem", pb: 0.5 }}>
          Create Channel
        </DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          <Stack gap={2.5}>
            {createError && (
              <Alert severity="error" sx={{ borderRadius: "10px" }}>
                {createError}
              </Alert>
            )}

            {/* Name */}
            <TextField
              label="Channel Name"
              required
              fullWidth
              value={formName}
              onChange={(e) => {
                setFormName(e.target.value);
                if (nameError) setNameError("");
              }}
              error={!!nameError}
              helperText={
                nameError || "A short, descriptive name for the channel."
              }
              inputProps={{ maxLength: 80 }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
            />

            {/* Description */}
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              helperText="Optional — what is this channel for?"
              inputProps={{ maxLength: 500 }}
              sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
            />

            {/* Clearance level */}
            <FormControl fullWidth>
              <InputLabel id="clearance-select-label">
                Clearance Required
              </InputLabel>
              <Select
                labelId="clearance-select-label"
                value={formClearance}
                label="Clearance Required"
                onChange={(e) => setFormClearance(Number(e.target.value))}
                sx={{ borderRadius: "10px" }}
              >
                {[1, 2, 3, 4]
                  .filter((lvl) => lvl <= maxClearance)
                  .map((lvl) => (
                    <MenuItem key={lvl} value={lvl}>
                      <Stack direction="row" alignItems="center" gap={1.5}>
                        <Chip
                          label={`L${lvl}`}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            bgcolor: CLEARANCE_COLORS[lvl],
                            color: "#fff",
                            "& .MuiChip-label": { px: 0.75 },
                          }}
                        />
                        <Typography variant="body2">
                          {CLEARANCE_LABELS[lvl]}
                        </Typography>
                      </Stack>
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>

            {/* Private toggle */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                p: 1.5,
                borderRadius: "10px",
                border: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Box>
                <Stack direction="row" alignItems="center" gap={1}>
                  <LockIcon fontSize="small" sx={{ color: "text.secondary" }} />
                  <Typography variant="body2" fontWeight={600}>
                    Private Channel
                  </Typography>
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ ml: 3.5, display: "block" }}
                >
                  Only invited members can see and join this channel.
                </Typography>
              </Box>
              <Switch
                checked={formPrivate}
                onChange={(e) => setFormPrivate(e.target.checked)}
                color="primary"
              />
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={handleCloseDialog}
            disabled={creating}
            sx={{
              borderRadius: "10px",
              textTransform: "none",
              color: "text.secondary",
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={creating || !formName.trim()}
            sx={{
              borderRadius: "10px",
              fontWeight: 600,
              textTransform: "none",
              minWidth: 140,
              boxShadow: "none",
              "&:hover": { boxShadow: "none" },
            }}
          >
            {creating ? (
              <Stack direction="row" alignItems="center" gap={1}>
                <CircularProgress size={16} color="inherit" />
                <span>Creating…</span>
              </Stack>
            ) : (
              "Create Channel"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Invite Member Dialog ────────────────────────────────────────────── */}
      <Dialog
        open={inviteDialogOpen}
        onClose={closeInviteDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "20px", p: 0.5 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "1.25rem", pb: 0.5 }}>
          Invite to {inviteChannelName}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack gap={2}>
            <TextField
              fullWidth
              placeholder="Search by username or email…"
              value={inviteSearch}
              onChange={(e) => setInviteSearch(e.target.value)}
              size="small"
              autoFocus
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: "text.secondary" }} />
                  </InputAdornment>
                ),
                sx: { borderRadius: "10px" },
              }}
            />

            {inviteSuccess && (
              <Alert severity="success" sx={{ borderRadius: "10px" }}>{inviteSuccess}</Alert>
            )}
            {inviteError && (
              <Alert severity="error" sx={{ borderRadius: "10px" }}>{inviteError}</Alert>
            )}

            {inviteLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                <CircularProgress size={24} />
              </Box>
            ) : inviteUsers.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 3, opacity: 0.5 }}>
                <Typography variant="body2">
                  {inviteSearch ? "No users found" : "Type to search users"}
                </Typography>
              </Box>
            ) : (
              <List dense disablePadding sx={{ maxHeight: 300, overflowY: "auto" }}>
                {inviteUsers.map((u: any) => (
                  <ListItem
                    key={u.id}
                    disablePadding
                    secondaryAction={
                      <Button
                        variant="contained"
                        size="small"
                        disabled={inviting === u.id}
                        onClick={() => handleInviteUser(u.id)}
                        sx={{
                          borderRadius: "8px",
                          textTransform: "none",
                          fontWeight: 600,
                          fontSize: "0.75rem",
                          minWidth: 70,
                        }}
                      >
                        {inviting === u.id ? (
                          <CircularProgress size={14} color="inherit" />
                        ) : (
                          "Invite"
                        )}
                      </Button>
                    }
                  >
                    <ListItemButton sx={{ borderRadius: "10px" }}>
                      <ListItemAvatar sx={{ minWidth: 40 }}>
                        <UserAvatar
                          src={u.avatar_url}
                          username={u.username}
                          size={32}
                          sx={{ bgcolor: theme.palette.primary.main }}
                        />
                      </ListItemAvatar>
                      <ListItemText
                        primary={u.username}
                        secondary={u.role}
                        primaryTypographyProps={{ fontWeight: 500, fontSize: "0.9rem" }}
                        secondaryTypographyProps={{ fontSize: "0.7rem" }}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={closeInviteDialog}
            sx={{ borderRadius: "10px", textTransform: "none", color: "text.secondary" }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
