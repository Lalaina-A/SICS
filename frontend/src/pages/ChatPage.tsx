import { Box, TextField, Button, Stack, Typography, useTheme, Card, Avatar, List, ListItem, ListItemAvatar, ListItemText, InputAdornment, ListItemButton, Badge, Tabs, Tab, IconButton, Tooltip } from '@mui/material'
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import ChatIcon from '@mui/icons-material/Chat'
import SendIcon from '@mui/icons-material/Send'
import SearchIcon from '@mui/icons-material/Search'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import GroupIcon from '@mui/icons-material/Group'
import PersonIcon from '@mui/icons-material/Person'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import io from 'socket.io-client'

interface ChatMessage {
  id: string
  sender_id: number
  username: string
  content: string
  timestamp: string
  is_citation?: boolean
  citation_data?: any
}

interface User {
  id: number
  username: string
  status: 'online' | 'offline'
  role?: string
}

const mockUsers: User[] = [
  { id: 2, username: 'Alice', status: 'online', role: 'MANAGER' },
  { id: 3, username: 'Bob', status: 'online', role: 'ADMIN' },
  { id: 4, username: 'Charlie', status: 'offline', role: 'USER' },
]

const mockChannels = [
  { id: '1', name: 'General (L1)', type: 'channel' },
  { id: '2', name: 'Secret Ops (L4)', type: 'channel' },
]

const ChatPage = () => {
  const theme = useTheme()
  const navigate = useNavigate()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [socket, setSocket] = useState<any>(null)
  const [onlineUsers, setOnlineUsers] = useState<Set<number>>(new Set())
  const [activeTab, setActiveTab] = useState(0) // 0 for DMs/Users, 1 for Channels
  const [activeChat, setActiveChat] = useState<string | number | null>(mockUsers[0].id)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const userId = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : null

  useEffect(() => {
    const accessToken = localStorage.getItem('access_token')
    const newSocket = io('/chat', {
      path: '/api/social/chat/socket.io',
      auth: accessToken ? { token: accessToken } : undefined,
    })

    newSocket.on('connect', () => console.log('Connected to chat server'))
    newSocket.on('message', (message: ChatMessage) => setMessages((prev) => [...prev, message]))
    newSocket.on('user_online', (data: { user_id: number }) => setOnlineUsers((prev) => new Set([...prev, data.user_id])))
    newSocket.on('user_offline', (data: { user_id: number }) => {
      setOnlineUsers((prev) => {
        const updated = new Set(prev)
        updated.delete(data.user_id)
        return updated
      })
    })
    newSocket.on('disconnect', () => console.log('Disconnected from chat server'))

    setSocket(newSocket)
    setOnlineUsers(new Set([2, 3])) // populate mock data for UI visualization

    return () => { newSocket.close() }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = () => {
    if (!inputValue.trim()) return
    const newMsg: ChatMessage = {
      id: Date.now().toString(),
      sender_id: userId || 1,
      username: JSON.parse(localStorage.getItem('user') || '{}')?.username || 'Me',
      content: inputValue,
      timestamp: new Date().toISOString()
    }
    setMessages(prev => [...prev, newMsg])

    if (socket) {
      socket.emit('send_message', { content: inputValue, target: activeChat })
    }
    setInputValue('')
  }

  const filteredUsers = mockUsers.filter(u => u.username.toLowerCase().includes(searchQuery.toLowerCase()))
  const filteredChannels = mockChannels.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <Box sx={{
      display: 'flex',
      height: 'calc(100vh - 89px)', // Header is roughly 89px to keep it entirely in window view
      overflow: 'hidden',
      p: 2,
      gap: 2,
      backgroundColor: theme.palette.mode === 'dark' ? '#141218' : '#fafaf9',
    }}>
      {/* Left Sidebar (Contacts/Channels) */}
      <Card sx={{
        width: 320,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '24px',
        border: 'none',
        boxShadow: theme.palette.mode === 'dark' ? '0 4px 24px rgba(0,0,0,0.4)' : '0 4px 24px rgba(0,0,0,0.06)',
        backgroundColor: theme.palette.background.paper,
        flexShrink: 0,
        overflow: 'hidden'
      }}>
        <Box sx={{ p: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Typography variant="h6" fontWeight="700" sx={{ mb: 2, px: 1, letterSpacing: '-0.5px' }}>Chat & Collab</Typography>
          <TextField
            fullWidth
            placeholder="Search users or group..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary' }} /></InputAdornment>,
              sx: { borderRadius: '100px', backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', '& fieldset': { border: 'none' } }
            }}
          />
        </Box>

        <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} variant="fullWidth" sx={{ borderBottom: `1px solid ${theme.palette.divider}`, minHeight: 48 }}>
          <Tab icon={<PersonIcon sx={{ mb: '0 !important' }} />} iconPosition="start" label="DMs" sx={{ textTransform: 'none', fontWeight: 600, minHeight: 48 }} />
          <Tab icon={<GroupIcon sx={{ mb: '0 !important' }} />} iconPosition="start" label="Channels" sx={{ textTransform: 'none', fontWeight: 600, minHeight: 48 }} />
        </Tabs>

        <List sx={{ flex: 1, overflowY: 'auto', p: 1, '&::-webkit-scrollbar': { width: '4px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '4px' } }}>
          {activeTab === 0 ? (
            filteredUsers.map(user => (
              <ListItem disablePadding key={user.id} sx={{ mb: 0.5 }}>
                <ListItemButton
                  selected={activeChat === user.id}
                  onClick={() => setActiveChat(user.id)}
                  sx={{ borderRadius: '12px', '&.Mui-selected': { backgroundColor: theme.palette.primary.light + (theme.palette.mode === 'dark' ? '20' : '40') } }}
                >
                  <ListItemAvatar sx={{ minWidth: 48 }}>
                    <Badge
                      overlap="circular"
                      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                      variant="dot"
                      sx={{ '& .MuiBadge-badge': { backgroundColor: onlineUsers.has(user.id) || user.status === 'online' ? '#4caf50' : '#9e9e9e', boxShadow: `0 0 0 2px ${theme.palette.background.paper}` } }}
                    >
                      <Avatar sx={{ bgcolor: theme.palette.primary.main, width: 36, height: 36, fontSize: '1rem', fontWeight: 600 }}>{user.username[0]}</Avatar>
                    </Badge>
                  </ListItemAvatar>
                  <ListItemText
                    primary={user.username}
                    secondary={user.role}
                    primaryTypographyProps={{ fontWeight: activeChat === user.id ? 700 : 500, fontSize: '0.95rem' }}
                    secondaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                  <Tooltip title="Add Friend">
                    <IconButton size="small" sx={{ color: 'text.secondary' }}><PersonAddIcon sx={{ fontSize: 18 }} /></IconButton>
                  </Tooltip>
                </ListItemButton>
              </ListItem>
            ))
          ) : (
            filteredChannels.map(channel => (
              <ListItem disablePadding key={channel.id} sx={{ mb: 0.5 }}>
                <ListItemButton
                  selected={activeChat === channel.id}
                  onClick={() => setActiveChat(channel.id)}
                  sx={{ borderRadius: '12px', '&.Mui-selected': { backgroundColor: theme.palette.primary.light + (theme.palette.mode === 'dark' ? '20' : '40') } }}
                >
                  <ListItemAvatar sx={{ minWidth: 48 }}>
                    <Avatar sx={{ bgcolor: theme.palette.secondary.main, width: 36, height: 36 }}><GroupIcon fontSize="small" /></Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={channel.name}
                    secondary="Clearance Gated"
                    primaryTypographyProps={{ fontWeight: activeChat === channel.id ? 700 : 500, fontSize: '0.95rem' }}
                    secondaryTypographyProps={{ fontSize: '0.75rem' }}
                  />
                </ListItemButton>
              </ListItem>
            ))
          )}
        </List>
      </Card>

      {/* Main Chat Area */}
      <Card sx={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '24px',
        border: 'none',
        boxShadow: theme.palette.mode === 'dark' ? '0 4px 24px rgba(0,0,0,0.4)' : '0 4px 24px rgba(0,0,0,0.06)',
        backgroundColor: theme.palette.background.paper,
        overflow: 'hidden'
      }}>
        {/* Chat Header */}
        <Box sx={{ p: 2, px: 3, borderBottom: `1px solid ${theme.palette.divider}`, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar
            onClick={() => activeTab === 0 && activeChat && navigate(`/profile/${activeChat}`)}
            sx={{
              bgcolor: activeTab === 0 ? theme.palette.primary.main : theme.palette.secondary.main,
              width: 40,
              height: 40,
              cursor: activeTab === 0 ? 'pointer' : 'default',
              transition: 'transform 0.2s ease',
              '&:hover': activeTab === 0 ? { transform: 'scale(1.1)' } : {}
            }}
          >
            {activeTab === 0 ? <PersonIcon /> : <GroupIcon />}
          </Avatar>
          <Box>
            <Typography
              variant="h6"
              fontWeight="700"
              onClick={() => activeTab === 0 && activeChat && navigate(`/profile/${activeChat}`)}
              sx={{
                lineHeight: 1.2,
                fontSize: '1.05rem',
                cursor: activeTab === 0 ? 'pointer' : 'default',
                '&:hover': activeTab === 0 ? { textDecoration: 'underline' } : {}
              }}
            >
              {activeTab === 0
                ? mockUsers.find(u => u.id === activeChat)?.username || 'Select a user'
                : mockChannels.find(c => c.id === activeChat)?.name || 'Select a channel'}
            </Typography>
            <Typography variant="caption" color="text.secondary" fontWeight={500}>
              {activeTab === 0 ? (onlineUsers.has(Number(activeChat)) ? 'Online' : 'Offline') : 'Group Collaboration'}
            </Typography>
          </Box>
        </Box>

        {/* Messages */}
        <Box sx={{ flex: 1, overflowY: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 2, '&::-webkit-scrollbar': { width: '6px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(0,0,0,0.1)', borderRadius: '6px' } }}>
          {messages.length === 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', opacity: 0.5 }}>
              <ChatIcon sx={{ fontSize: 48, mb: 2 }} />
              <Typography variant="body1" fontWeight="500">No messages yet. Start the conversation!</Typography>
            </Box>
          ) : (
            messages.map((msg, index) => {
              const isMine = msg.sender_id === userId
              return (
                <Box
                  key={index}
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
                        '&:hover': { transform: 'scale(1.1)' }
                      }}
                    >
                      {msg.username[0].toUpperCase()}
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
                          '&:hover': { textDecoration: 'underline' }
                        }}
                      >
                        {msg.username}
                      </Typography>
                    )}
                    {msg.is_citation ? (
                      <Card sx={{ p: 2, borderRadius: '20px', border: `1px solid ${theme.palette.divider}`, bgcolor: theme.palette.mode === 'dark' ? '#2b2930' : '#f3edf7', boxShadow: 'none' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: theme.palette.primary.main }}>
                          <AutoAwesomeIcon fontSize="small" />
                          <Typography variant="subtitle2" fontWeight="700">RAG Citation Shared</Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontStyle: 'italic', mb: 1, color: 'text.secondary' }}>"{msg.content}"</Typography>
                      </Card>
                    ) : (
                      <Box sx={{
                        p: 1.5,
                        px: 2,
                        backgroundColor: isMine ? theme.palette.primary.main : (theme.palette.mode === 'dark' ? '#2b2930' : '#f5f5f5'),
                        color: isMine ? '#fff' : theme.palette.text.primary,
                        borderRadius: isMine ? '24px 24px 4px 24px' : '24px 24px 24px 4px',
                        boxShadow: 'none',
                        lineHeight: 1.5,
                        fontSize: '0.95rem'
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
                      fontSize: '0.7rem'
                    }}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                  </Box>
                </Box>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </Box>

        {/* Input Area */}
        <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
          <Stack direction="row" spacing={1.5} alignItems="flex-end">
            <TextField
              fullWidth
              placeholder="Type a message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
              multiline
              maxRows={4}
              InputProps={{
                sx: {
                  borderRadius: '24px',
                  backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                  '& fieldset': { border: 'none' },
                  px: 2.5,
                  py: 1.5,
                  fontSize: '0.95rem'
                }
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
                boxShadow: theme.palette.mode === 'dark' ? '0 4px 12px rgba(208,188,255,0.2)' : '0 4px 16px rgba(103,80,164,0.25)',
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: theme.palette.mode === 'dark' ? '0 6px 16px rgba(208,188,255,0.3)' : '0 6px 20px rgba(103,80,164,0.3)',
                }
              }}
            >
              <SendIcon fontSize="small" sx={{ ml: 0.5 }} />
            </Button>
          </Stack>
        </Box>
      </Card>
    </Box>
  )
}

export default ChatPage
