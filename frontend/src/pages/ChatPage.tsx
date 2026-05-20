import {
  Box,
  TextField,
  Button,
  Stack,
  Typography,
  useTheme,
  Card,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  InputAdornment,
  ListItemButton,
  Badge,
  Tabs,
  Tab,
  Chip,
  Tooltip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Divider,
} from '@mui/material'
import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import ChatIcon from '@mui/icons-material/Chat'
import SendIcon from '@mui/icons-material/Send'
import SearchIcon from '@mui/icons-material/Search'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import GroupIcon from '@mui/icons-material/Group'
import PersonIcon from '@mui/icons-material/Person'
import AddIcon from '@mui/icons-material/Add'
import LockIcon from '@mui/icons-material/Lock'
import io, { Socket } from 'socket.io-client'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

// ─── Types ────────────────────────────────────────────────────────────────────

interface CitationSource {
  title?: string
  document_title?: string
  content?: string
  url?: string
}

interface Message {
  id: string
  sender_id: string
  username: string
  content: string
  timestamp: string
  type?: 'TEXT' | 'CITATION'
  is_citation?: boolean
  citation_data?: {
    answer: string
    sources: CitationSource[]
  }
  conversation_id?: string
  channel_id?: string
}

interface Participant {
  id?: string
  userId?: string
  username: string
  email?: string
  role?: string
  clearance_level?: number
  avatar_url?: string | null
}

interface Conversation {
  id: string
  participants: Participant[]
  messages: Message[]
}

interface Channel {
  id: string
  name: string
  description: string
  is_private: boolean
  clearance_required: number
  members: Array<{ id: number; username: string }>
}

interface ApiUser {
  id: string
  username: string
  email: string
  role: string
  clearance_level: number
  avatar_url?: string | null
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CLEARANCE_COLORS: Record<number, string> = {
  1: '#4caf50',
  2: '#2196f3',
  3: '#ff9800',
  4: '#f44336',
}

// ─── Component ────────────────────────────────────────────────────────────────

const ChatPage = () => {
  const theme = useTheme()
  const navigate = useNavigate()
  const { user: currentUser, accessToken } = useAuthStore()

  // ── Data state ──────────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [users, setUsers] = useState<ApiUser[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set())

  // ── UI state ────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState(0)
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [inputValue, setInputValue] = useState('')
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set())
  const [messagesLoading, setMessagesLoading] = useState(false)

  // ── New DM dialog ───────────────────────────────────────────────────────────
  const [dmDialogOpen, setDmDialogOpen] = useState(false)
  const [dmDialogSearch, setDmDialogSearch] = useState('')
  
    const [selectedNewUserId, setSelectedNewUserId] = useState<string | null>(null)
  const [creatingDm, setCreatingDm] = useState(false)

  // ── Socket ──────────────────────────────────────────────────────────────────
  const [socket, setSocket] = useState<Socket | null>(null)

  // ── Refs ────────────────────────────────────────────────────────────────────
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Kept in refs so the socket's new_message handler always sees fresh values
  const activeConversationIdRef = useRef<string | null>(null)
  const activeChannelIdRef = useRef<string | null>(null)

  const getParticipantId = useCallback((participant: Participant): string => {
    return String(participant.id ?? participant.userId ?? '')
  }, [])

  const getUserById = useCallback((userId: string) => {
    return users.find(u => String(u.id) === String(userId))
  }, [users])

  const normalizeMessage = useCallback((raw: any): Message => {
    const senderId = String(raw?.sender_id ?? raw?.senderId ?? '')
    const sourceList = raw?.citation_data?.sources
    const normalizedSources = Array.isArray(sourceList)
      ? sourceList.map((source: any) => ({
          title: source?.title,
          document_title: source?.document_title ?? source?.filename,
          content: source?.content,
          url: source?.url,
        }))
      : undefined

    return {
      id: String(raw?.id ?? ''),
      sender_id: senderId,
      username: raw?.username ?? getUserById(senderId)?.username ?? 'Unknown',
      content: String(raw?.content ?? ''),
      timestamp: raw?.timestamp ?? raw?.sent_at ?? raw?.created_at ?? new Date().toISOString(),
      type: raw?.type,
      is_citation: raw?.is_citation,
      citation_data: raw?.citation_data
        ? {
            ...raw.citation_data,
            sources: normalizedSources ?? raw.citation_data.sources ?? [],
          }
        : undefined,
      conversation_id: raw?.conversation_id ?? raw?.conversationId,
      channel_id: raw?.channel_id ?? raw?.channelId,
    }
  }, [getUserById])

  // Keep refs in sync
  useEffect(() => { activeConversationIdRef.current = activeConversationId }, [activeConversationId])
  useEffect(() => { activeChannelIdRef.current = activeChannelId }, [activeChannelId])

  // ─── Initial data fetch ──────────────────────────────────────────────────────

  const fetchInitialData = useCallback(async () => {
    try {
      const [convsRes, channelsRes, usersRes, onlineRes] = await Promise.allSettled([
        api.get('/social/chat/conversations'),
        api.get('/social/chat/channels'),
        api.get('/auth/users'),
        api.get('/social/chat/online'),
      ])
      
            if (convsRes.status === 'fulfilled') {
              const conversationData = convsRes.value.data
              setConversations(Array.isArray(conversationData) ? conversationData : [])
            }
      
            if (channelsRes.status === 'fulfilled') {
              const channelData = channelsRes.value.data
              setChannels(Array.isArray(channelData) ? channelData : [])
            }
      if (usersRes.status === 'fulfilled') {
        const usersData = (usersRes.value.data as any)?.data ?? usersRes.value.data
        setUsers(Array.isArray(usersData) ? usersData : [])
      }
      if (onlineRes.status === 'fulfilled')
        setOnlineUserIds(new Set<string>((onlineRes.value.data?.online ?? []).map(String)))
    } catch (err) {
      console.error('[Chat] Failed to fetch initial data:', err)
    }
  }, [])

  // ─── Socket setup (mount only) ───────────────────────────────────────────────

  useEffect(() => {
    const token = accessToken || localStorage.getItem('access_token')
    const newSocket = io('/chat', {
      path: '/api/social/socket.io',
      auth: token ? { token } : undefined,
      transports: ['websocket'],
    })

    newSocket.on('connect', () => console.log('[Chat] Socket connected:', newSocket.id))
    newSocket.on('disconnect', () => console.log('[Chat] Socket disconnected'))
    newSocket.on('connect_error', (err) => console.error('[Chat] Connection error:', err.message))

    newSocket.on('user_online', ({ userId }: { userId: string | number }) => {
      setOnlineUserIds(prev => new Set([...prev, String(userId)]))
    })

    newSocket.on('user_offline', ({ userId }: { userId: string | number }) => {
      setOnlineUserIds(prev => {
        const next = new Set(prev)
        next.delete(String(userId))
        return next
      })
    })

    newSocket.on('user_typing', ({ userId, isTyping }: { userId: string | number; isTyping: boolean }) => {
      setTypingUsers(prev => {
        const next = new Set(prev)
        if (isTyping) next.add(String(userId))
        else next.delete(String(userId))
        return next
      })
    })

    setSocket(newSocket)
    fetchInitialData()

    return () => {
      newSocket.close()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── new_message handler (re-registered when active chat changes) ─────────────

  useEffect(() => {
    if (!socket) return

      const handler = (rawMessage: Message) => {
      const msg = normalizeMessage(rawMessage)
      const isForActiveConv =
        activeConversationIdRef.current !== null &&
        (msg.conversation_id === activeConversationIdRef.current ||
          // Fallback: server may not include conversation_id in the message
          (msg.conversation_id === undefined && activeConversationIdRef.current !== null))
      const isForActiveChannel =
        activeChannelIdRef.current !== null &&
        msg.channel_id === activeChannelIdRef.current

      if (isForActiveConv || isForActiveChannel) {
        setMessages(prev => {
          // Prevent duplicate by id
          if (prev.some(m => m.id === msg.id)) return prev
          return [...prev, msg]
        })
      }
    }

    socket.on('new_message', handler)
    return () => { socket.off('new_message', handler) }
  }, [socket, activeConversationId, activeChannelId, normalizeMessage])

  // ─── Auto-scroll ──────────────────────────────────────────────────────────────

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ─── Conversation selection ──────────────────────────────────────────────────

  const selectConversation = useCallback(async (convId: string) => {
    setActiveConversationId(convId)
    setActiveChannelId(null)
    setMessages([])
    setTypingUsers(new Set())
    setMessagesLoading(true)
    try {
      socket?.emit('join_conversation', { conversationId: convId })
      const res = await api.get(`/social/chat/${convId}/messages`, { params: { limit: 50 } })
      const messageData = Array.isArray(res.data) ? res.data : []
      setMessages(messageData.map(normalizeMessage).reverse())
    } catch (err) {
      console.error('[Chat] Failed to load conversation messages:', err)
    } finally {
      setMessagesLoading(false)
    }
  }, [socket, normalizeMessage])

  // ─── Channel selection ────────────────────────────────────────────────────────

  const selectChannel = useCallback(async (channelId: string) => {
    setActiveChannelId(channelId)
    setActiveConversationId(null)
    setMessages([])
    setTypingUsers(new Set())
    setMessagesLoading(true)
    try {
      socket?.emit('join_channel', { channelId })
      const res = await api.get(`/social/chat/channels/${channelId}/messages`, { params: { limit: 50 } })
      const messageData = Array.isArray(res.data) ? res.data : []
      setMessages(messageData.map(normalizeMessage).reverse())
    } catch (err) {
      console.error('[Chat] Failed to load channel messages:', err)
    } finally {
      setMessagesLoading(false)
    }
  }, [socket, normalizeMessage])

  // ─── Send message ─────────────────────────────────────────────────────────────

  const handleSendMessage = useCallback(() => {
    if (!inputValue.trim() || !socket) return

    if (activeConversationId) {
      socket.emit('send_message', { content: inputValue.trim(), conversationId: activeConversationId })
    } else if (activeChannelId) {
      socket.emit('send_message', { content: inputValue.trim(), channelId: activeChannelId, type: 'TEXT' })
    } else {
      return
    }

    setInputValue('')

    // Stop typing indicator
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    socket.emit('typing', {
      ...(activeConversationId ? { conversationId: activeConversationId } : { channelId: activeChannelId }),
      isTyping: false,
    })
  }, [inputValue, socket, activeConversationId, activeChannelId])

  // ─── Typing indicator ──────────────────────────────────────────────────────

  const handleInputChange = useCallback((value: string) => {
    setInputValue(value)
    if (!socket || (!activeConversationId && !activeChannelId)) return

    socket.emit('typing', {
      ...(activeConversationId ? { conversationId: activeConversationId } : { channelId: activeChannelId }),
      isTyping: true,
    })

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', {
        ...(activeConversationId ? { conversationId: activeConversationId } : { channelId: activeChannelId }),
        isTyping: false,
      })
    }, 2000)
  }, [socket, activeConversationId, activeChannelId])

  // ─── New DM ───────────────────────────────────────────────────────────────────

  const handleStartDM = useCallback(async () => {
    if (!selectedNewUserId || !currentUser) return
    setCreatingDm(true)
    try {
      // Check for existing conversation
      const existing = conversations.find(c =>
        c.participants.some(p => getParticipantId(p) === selectedNewUserId) &&
        c.participants.some(p => getParticipantId(p) === String(currentUser.id))
      )
      if (existing) {
        closeDmDialog()
        setActiveTab(0)
        await selectConversation(existing.id)
        return
      }
      const res = await api.post('/social/chat/conversations', {
        participantIds: [String(currentUser.id), selectedNewUserId],
      })
      const newConv: Conversation = res.data
      setConversations(prev => [newConv, ...prev])
      closeDmDialog()
      setActiveTab(0)
      await selectConversation(newConv.id)
    } catch (err) {
      console.error('[Chat] Failed to create DM:', err)
    } finally {
      setCreatingDm(false)
    }
  
  }, [selectedNewUserId, currentUser, conversations, selectConversation, getParticipantId])

  const closeDmDialog = () => {
    setDmDialogOpen(false)
    setSelectedNewUserId(null)
    setDmDialogSearch('')
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────


  const getOtherParticipant = useCallback((conv: Conversation): Participant => {
    const me = String(currentUser?.id ?? '')
    const other = conv.participants.find(p => getParticipantId(p) !== me) ?? conv.participants[0]
    const otherId = getParticipantId(other)
    const otherUser = getUserById(otherId)

    return {
      ...other,
      id: otherId,
      username: other.username || otherUser?.username || 'Unknown',
      avatar_url: other.avatar_url ?? otherUser?.avatar_url ?? null,
    }
  }, [currentUser?.id, getParticipantId, getUserById])

  const resolveTypingLabel = (typingIds: string[]): string | null => {
    if (typingIds.length === 0) return null
    const names = typingIds.map(id => {
      const u = users.find(u => String(u.id) === id)
      return u?.username ?? 'Someone'
    })
    if (names.length === 1) return `${names[0]} is typing…`
    if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`
    return `${names.length} people are typing…`
  }

  const filteredConversations = conversations.filter(conv => {
    const other = getOtherParticipant(conv)
    const name = other?.username ?? ''
    return name.toLowerCase().includes(searchQuery.toLowerCase())
  })

  const filteredChannels = channels.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const activeConvObj = conversations.find(c => c.id === activeConversationId) ?? null
  const activeChannelObj = channels.find(c => c.id === activeChannelId) ?? null
  const activeOtherParticipant = activeConvObj ? getOtherParticipant(activeConvObj) : null
  const isChatSelected = activeConversationId !== null || activeChannelId !== null

  // Filter out self from typing users
  const typingUsersArr = Array.from(typingUsers).filter(uid => uid !== String(currentUser?.id))
  const typingLabel = resolveTypingLabel(typingUsersArr)

  const dmDialogUsers = users.filter(
    u => String(u.id) !== String(currentUser?.id) &&
      u.username.toLowerCase().includes(dmDialogSearch.toLowerCase())
  )

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <Box sx={{
      display: 'flex',
      height: 'calc(100vh - 89px)',
      overflow: 'hidden',
      p: 2,
      gap: 2,
      backgroundColor: theme.palette.mode === 'dark' ? '#141218' : '#fafaf9',
    }}>

      {/* ── Left Sidebar ─────────────────────────────────────────────────────── */}
      <Card sx={{
        width: 320,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '24px',
        border: 'none',
        boxShadow: theme.palette.mode === 'dark' ? '0 4px 24px rgba(0,0,0,0.4)' : '0 4px 24px rgba(0,0,0,0.06)',
        backgroundColor: theme.palette.background.paper,
        flexShrink: 0,
        overflow: 'hidden',
      }}>

        {/* Title + Search */}
        <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Typography variant="h6" fontWeight="700" sx={{ mb: 2, px: 1, letterSpacing: '-0.5px' }}>
            Chat & Collab
          </Typography>
          <TextField
            fullWidth
            placeholder="Search users or channels…"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
              sx: {
                borderRadius: '100px',
                backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                '& fieldset': { border: 'none' },
              },
            }}
          />
        </Box>

        {/* Tabs row — "+" button visible only on DMs tab */}
        <Box sx={{
          display: 'flex',
          alignItems: 'center',
          borderBottom: `1px solid ${theme.palette.divider}`,
        }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            variant="fullWidth"
            sx={{ flex: 1, minHeight: 48 }}
          >
            <Tab
              icon={<PersonIcon sx={{ mb: '0 !important' }} />}
              iconPosition="start"
              label="DMs"
              sx={{ textTransform: 'none', fontWeight: 600, minHeight: 48 }}
            />
            <Tab
              icon={<GroupIcon sx={{ mb: '0 !important' }} />}
              iconPosition="start"
              label="Channels"
              sx={{ textTransform: 'none', fontWeight: 600, minHeight: 48 }}
            />
          </Tabs>
          {activeTab === 0 && (
            <Tooltip title="New Direct Message">
              <IconButton
                size="small"
                onClick={() => setDmDialogOpen(true)}
                sx={{ mr: 1, color: 'text.secondary', flexShrink: 0 }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* Conversation / Channel list */}
        <List sx={{
          flex: 1,
          overflowY: 'auto',
          p: 1,
          '&::-webkit-scrollbar': { width: '4px' },
          '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '4px' },
        }}>
          {activeTab === 0 ? (
            filteredConversations.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 5, opacity: 0.45 }}>
                <PersonIcon sx={{ fontSize: 36, mb: 1 }} />
                <Typography variant="body2">No conversations yet</Typography>
                <Typography variant="caption">Press + to start a DM</Typography>
              </Box>
            ) : (
              filteredConversations.map(conv => {
                const other = getOtherParticipant(conv)
                const lastMsg = conv.messages?.[0]
                const otherId = getParticipantId(other)
                const isOnline = onlineUserIds.has(otherId)
                const preview = lastMsg?.content
                  ? lastMsg.content.length > 32
                    ? lastMsg.content.slice(0, 32) + '…'
                    : lastMsg.content
                  : 'No messages yet'

                return (
                  <ListItem disablePadding key={conv.id} sx={{ mb: 0.5 }}>
                    <ListItemButton
                      selected={activeConversationId === conv.id}
                      onClick={() => selectConversation(conv.id)}
                      sx={{
                        borderRadius: '12px',
                        '&.Mui-selected': {
                          backgroundColor: theme.palette.primary.light + (theme.palette.mode === 'dark' ? '20' : '40'),
                        },
                      }}
                    >
                      <ListItemAvatar sx={{ minWidth: 48 }}>
                        <Badge
                          overlap="circular"
                          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                          variant="dot"
                          sx={{
                            '& .MuiBadge-badge': {
                              backgroundColor: isOnline ? '#4caf50' : '#9e9e9e',
                              boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
                            },
                          }}
                        >
                          <Avatar sx={{
                            src: other?.avatar_url ?? undefined,
                            bgcolor: theme.palette.primary.main,
                            width: 36,
                            height: 36,
                            fontSize: '1rem',
                            fontWeight: 600,
                          }}>
                            {!other?.avatar_url && (other?.username?.[0]?.toUpperCase() ?? '?')}
                          </Avatar>
                        </Badge>
                      </ListItemAvatar>
                      <ListItemText
                        primary={other?.username ?? 'Unknown'}
                        secondary={preview}
                        primaryTypographyProps={{
                          fontWeight: activeConversationId === conv.id ? 700 : 500,
                          fontSize: '0.95rem',
                          noWrap: true,
                        }}
                        secondaryTypographyProps={{ fontSize: '0.75rem', noWrap: true }}
                      />
                    </ListItemButton>
                  </ListItem>
                )
              })
            )
          ) : (
            filteredChannels.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 5, opacity: 0.45 }}>
                <GroupIcon sx={{ fontSize: 36, mb: 1 }} />
                <Typography variant="body2">No channels available</Typography>
              </Box>
            ) : (
              filteredChannels.map(channel => (
                <ListItem disablePadding key={channel.id} sx={{ mb: 0.5 }}>
                  <ListItemButton
                    selected={activeChannelId === channel.id}
                    onClick={() => selectChannel(channel.id)}
                    sx={{
                      borderRadius: '12px',
                      '&.Mui-selected': {
                        backgroundColor: theme.palette.primary.light + (theme.palette.mode === 'dark' ? '20' : '40'),
                      },
                    }}
                  >
                    <ListItemAvatar sx={{ minWidth: 48 }}>
                      <Avatar sx={{ bgcolor: theme.palette.secondary.main, width: 36, height: 36 }}>
                        {channel.is_private ? <LockIcon fontSize="small" /> : <GroupIcon fontSize="small" />}
                      </Avatar>
                    </ListItemAvatar>
                    <Box sx={{ flex: 1, overflow: 'hidden' }}>
                      <Stack direction="row" alignItems="center" gap={0.75} sx={{ mb: 0.25 }}>
                        <Typography
                          variant="body2"
                          fontWeight={activeChannelId === channel.id ? 700 : 500}
                          noWrap
                          sx={{ fontSize: '0.95rem', flex: 1, minWidth: 0 }}
                        >
                          {channel.name}
                        </Typography>
                        {channel.clearance_required > 0 && (
                          <Chip
                            label={`L${channel.clearance_required}`}
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '0.6rem',
                              fontWeight: 700,
                              bgcolor: CLEARANCE_COLORS[channel.clearance_required] ?? '#9e9e9e',
                              color: '#fff',
                              flexShrink: 0,
                              '& .MuiChip-label': { px: 0.75 },
                            }}
                          />
                        )}
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                        {channel.members?.length ?? 0} member{(channel.members?.length ?? 0) !== 1 ? 's' : ''}
                      </Typography>
                    </Box>
                  </ListItemButton>
                </ListItem>
              ))
            )
          )}
        </List>
      </Card>

      {/* ── Main Chat Area ────────────────────────────────────────────────────── */}
      <Card sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '24px',
        border: 'none',
        boxShadow: theme.palette.mode === 'dark' ? '0 4px 24px rgba(0,0,0,0.4)' : '0 4px 24px rgba(0,0,0,0.06)',
        backgroundColor: theme.palette.background.paper,
        overflow: 'hidden',
      }}>

        {!isChatSelected ? (
          /* ── Empty / welcome state ─── */
          <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            opacity: 0.45,
            gap: 1.5,
          }}>
            <ChatIcon sx={{ fontSize: 64 }} />
            <Typography variant="h6" fontWeight="600">Select a conversation</Typography>
            <Typography variant="body2">Choose a DM or channel from the left to start chatting</Typography>
          </Box>
        ) : (
          <>
            {/* ── Chat Header ───────────────────────────────────────────────── */}
            <Box sx={{
              p: 2,
              px: 3,
              borderBottom: `1px solid ${theme.palette.divider}`,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
            }}>
              <Avatar
                onClick={() => activeConversationId && activeOtherParticipant && navigate(`/profile/${activeOtherParticipant.id}`)}
                sx={{
                  bgcolor: activeConversationId ? theme.palette.primary.main : theme.palette.secondary.main,
                  width: 40,
                  height: 40,
                  cursor: activeConversationId ? 'pointer' : 'default',
                  transition: 'transform 0.2s ease',
                  '&:hover': activeConversationId ? { transform: 'scale(1.1)' } : {},
                }}
              >
                {activeConversationId ? <PersonIcon /> : <GroupIcon />}
              </Avatar>

              <Box sx={{ flex: 1 }}>
                <Typography
                  variant="h6"
                  fontWeight="700"
                  onClick={() => activeConversationId && activeOtherParticipant && navigate(`/profile/${activeOtherParticipant.id}`)}
                  sx={{
                    lineHeight: 1.2,
                    fontSize: '1.05rem',
                    cursor: activeConversationId ? 'pointer' : 'default',
                    '&:hover': activeConversationId ? { textDecoration: 'underline' } : {},
                  }}
                >
                  {activeConversationId
                    ? (activeOtherParticipant?.username ?? 'Direct Message')
                    : (activeChannelObj?.name ?? 'Channel')}
                </Typography>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  {activeConversationId
                    ? (onlineUserIds.has(String(activeOtherParticipant?.id)) ? '● Online' : '○ Offline')
                    : `${activeChannelObj?.members?.length ?? 0} members${activeChannelObj?.is_private ? ' · Private' : ''}`}
                </Typography>
              </Box>

              {activeChannelId && activeChannelObj && activeChannelObj.clearance_required > 0 && (
                <Chip
                  label={`L${activeChannelObj.clearance_required}`}
                  size="small"
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    bgcolor: CLEARANCE_COLORS[activeChannelObj.clearance_required] ?? '#9e9e9e',
                    color: '#fff',
                  }}
                />
              )}
            </Box>

            {/* ── Messages ──────────────────────────────────────────────────── */}
            <Box sx={{
              flex: 1,
              overflowY: 'auto',
              p: 3,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              '&::-webkit-scrollbar': { width: '6px' },
              '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '6px' },
            }}>
              {messagesLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <CircularProgress size={32} />
                </Box>
              ) : messages.length === 0 ? (
                <Box sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  opacity: 0.5,
                }}>
                  <ChatIcon sx={{ fontSize: 48, mb: 2 }} />
                  <Typography variant="body1" fontWeight="500">No messages yet. Start the conversation!</Typography>
                </Box>
              ) : (
                messages.map((msg, index) => {
                  const isMine = String(msg.sender_id) === String(currentUser?.id ?? '')
                  const isCitation = msg.type === 'CITATION' || msg.is_citation === true

                  return (
                    <Box
                      key={msg.id ?? index}
                      sx={{
                        display: 'flex',
                        justifyContent: isMine ? 'flex-end' : 'flex-start',
                        alignItems: 'flex-end',
                        gap: 1.5,
                      }}
                    >
                      {!isMine && (
                        <Avatar
                          onClick={() => navigate(`/profile/${msg.sender_id}`)}
                          sx={{
                            width: 32,
                            height: 32,
                            bgcolor: theme.palette.primary.main,
                            fontSize: 13,
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'transform 0.2s ease',
                            '&:hover': { transform: 'scale(1.1)' },
                          }}
                        >
                          {msg.username?.[0]?.toUpperCase() ?? '?'}
                        </Avatar>
                      )}

                      <Box sx={{ maxWidth: '75%' }}>
                        {!isMine && (
                          <Typography
                            variant="caption"
                            onClick={() => navigate(`/profile/${msg.sender_id}`)}
                            sx={{
                              color: 'text.secondary',
                              display: 'block',
                              mb: 0.5,
                              ml: 1,
                              fontWeight: 500,
                              cursor: 'pointer',
                              '&:hover': { textDecoration: 'underline' },
                            }}
                          >
                            {msg.username}
                          </Typography>
                        )}

                        {isCitation ? (
                          /* ── Citation card ── */
                          <Card sx={{
                            p: 2,
                            borderRadius: '20px',
                            border: `1px solid ${theme.palette.divider}`,
                            bgcolor: theme.palette.mode === 'dark' ? '#2b2930' : '#f3edf7',
                            boxShadow: 'none',
                            maxWidth: 440,
                          }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5, color: theme.palette.primary.main }}>
                              <AutoAwesomeIcon fontSize="small" />
                              <Typography variant="subtitle2" fontWeight="700">RAG Citation</Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontStyle: 'italic', mb: 1.5, color: 'text.secondary', lineHeight: 1.6 }}>
                              "{msg.citation_data?.answer ?? msg.content}"
                            </Typography>
                            {msg.citation_data?.sources && msg.citation_data.sources.length > 0 && (
                              <>
                                <Divider sx={{ mb: 1.5 }} />
                                <Typography variant="caption" fontWeight="700" color="text.secondary" sx={{ display: 'block', mb: 0.75, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                  Sources
                                </Typography>
                                <Stack direction="row" flexWrap="wrap" gap={0.75}>
                                  {msg.citation_data.sources.map((src, i) => (
                                    <Chip
                                      key={i}
                                      label={src.title ?? src.document_title ?? `Source ${i + 1}`}
                                      variant="outlined"
                                      size="small"
                                      sx={{ fontSize: '0.7rem', height: 22 }}
                                    />
                                  ))}
                                </Stack>
                              </>
                            )}
                          </Card>
                        ) : (
                          /* ── Normal bubble ── */
                          <Box sx={{
                            p: 1.5,
                            px: 2,
                            backgroundColor: isMine
                              ? theme.palette.primary.main
                              : (theme.palette.mode === 'dark' ? '#2b2930' : '#f5f5f5'),
                            color: isMine ? "#ffffff" : theme.palette.text.primary,
                            borderRadius: isMine ? '24px 24px 4px 24px' : '24px 24px 24px 4px',
                            boxShadow: 'none',
                            lineHeight: 1.5,
                            fontSize: '0.95rem',
                            wordBreak: 'break-word',
                            whiteSpace: 'pre-wrap',
                          }}>
                            {msg.content}
                          </Box>
                        )}

                        <Typography variant="caption" sx={{
                          color: 'text.secondary',
                          display: 'block',
                          mt: 0.5,
                          textAlign: isMine ? 'right' : 'left',
                          mr: isMine ? 1 : 0,
                          ml: !isMine ? 1 : 0,
                          fontSize: '0.7rem',
                        }}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Typography>
                      </Box>
                    </Box>
                  )
                })
              )}

              {/* Typing indicator */}
              {typingLabel && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic', opacity: 0.75 }}>
                    {typingLabel}
                  </Typography>
                </Box>
              )}

              <div ref={messagesEndRef} />
            </Box>

            {/* ── Input area ────────────────────────────────────────────────── */}
            <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
              <Stack direction="row" spacing={1.5} alignItems="flex-end">
                <TextField
                  fullWidth
                  placeholder="Type a message…"
                  value={inputValue}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSendMessage()
                    }
                  }}
                  multiline
                  maxRows={4}
                  InputProps={{
                    sx: {
                      borderRadius: '24px',
                      backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                      '& fieldset': { border: 'none' },
                      px: 2.5,
                      py: 1.5,
                      fontSize: '0.95rem',
                    },
                  }}
                />
                <Button
                  variant="contained"
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim()}
                  sx={{
                    borderRadius: '50%',
                    minWidth: 48,
                    width: 48,
                    height: 48,
                    p: 0,
                    alignSelf: 'center',
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 4px 12px rgba(208,188,255,0.2)'
                      : '0 4px 16px rgba(103,80,164,0.25)',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      boxShadow: theme.palette.mode === 'dark'
                        ? '0 6px 16px rgba(208,188,255,0.3)'
                        : '0 6px 20px rgba(103,80,164,0.3)',
                    },
                  }}
                >
                  <SendIcon fontSize="small" sx={{ ml: 0.5 }} />
                </Button>
              </Stack>
            </Box>
          </>
        )}
      </Card>

      {/* ── New DM Dialog ──────────────────────────────────────────────────────── */}
      <Dialog
        open={dmDialogOpen}
        onClose={closeDmDialog}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '20px' } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>New Direct Message</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            fullWidth
            placeholder="Search users…"
            value={dmDialogSearch}
            onChange={e => setDmDialogSearch(e.target.value)}
            size="small"
            sx={{ mb: 2 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
              sx: { borderRadius: '10px' },
            }}
          />
          <List dense disablePadding sx={{ maxHeight: 300, overflowY: 'auto' }}>
            {dmDialogUsers.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 3, opacity: 0.5 }}>
                <Typography variant="body2">No users found</Typography>
              </Box>
            ) : (
              dmDialogUsers.map(u => (
                <ListItemButton
                  key={u.id}
                  selected={selectedNewUserId === u.id}
                  onClick={() => setSelectedNewUserId(u.id)}
                  sx={{ borderRadius: '10px', mb: 0.5 }}
                >
                  <ListItemAvatar>
                    <Badge
                      overlap="circular"
                      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                      variant="dot"
                      sx={{
                        '& .MuiBadge-badge': {
                          backgroundColor: onlineUserIds.has(String(u.id)) ? '#4caf50' : '#9e9e9e',
                          boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
                        },
                      }}
                    >
                      <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 36, height: 36, fontSize: '1rem' }}>
                        {u.username[0].toUpperCase()}
                      </Avatar>
                    </Badge>
                  </ListItemAvatar>
                  <ListItemText
                    primary={u.username}
                    secondary={u.role}
                    primaryTypographyProps={{ fontWeight: 500 }}
                    secondaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                </ListItemButton>
              ))
            )}
          </List>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={closeDmDialog} sx={{ borderRadius: '10px', textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!selectedNewUserId || creatingDm}
            onClick={handleStartDM}
            sx={{ borderRadius: '10px', fontWeight: 600, textTransform: 'none', minWidth: 100 }}
          >
            {creatingDm ? <CircularProgress size={18} color="inherit" /> : 'Start Chat'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default ChatPage
