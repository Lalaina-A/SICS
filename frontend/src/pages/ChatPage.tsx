import { Container, Paper, Box, TextField, Button, Stack, Typography } from '@mui/material'
import { useState, useEffect, useRef } from 'react'
import ChatIcon from '@mui/icons-material/Chat'
import SendIcon from '@mui/icons-material/Send'
import io from 'socket.io-client'

interface ChatMessage {
  id: string
  sender_id: number
  username: string
  content: string
  timestamp: string
}

const ChatPage = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [socket, setSocket] = useState<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const userId = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : null

  useEffect(() => {
    const accessToken = localStorage.getItem('access_token')
    const newSocket = io('/chat', {
      path: '/api/social/chat/socket.io',
      auth: accessToken ? { token: accessToken } : undefined,
    })

    newSocket.on('connect', () => {
      console.log('Connected to chat server')
    })

    newSocket.on('message', (message: ChatMessage) => {
      setMessages((prev) => [...prev, message])
    })

    newSocket.on('disconnect', () => {
      console.log('Disconnected from chat server')
    })

    setSocket(newSocket)

    return () => {
      newSocket.close()
    }
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = () => {
    if (!inputValue.trim() || !socket) return

    const message = {
      content: inputValue,
    }

    socket.emit('send_message', message)
    setInputValue('')
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          <ChatIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          Real-time Chat
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Communicate with team members in real-time
        </Typography>
      </Box>

      <Paper elevation={2} sx={{ height: '500px', display: 'flex', flexDirection: 'column', mb: 2 }}>
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          <Stack spacing={2}>
            {messages.map((msg, index) => (
              <Box key={index} sx={{ mb: 1 }}>
                <Typography variant="caption" color="textSecondary">
                  {msg.username} · {new Date(msg.timestamp).toLocaleTimeString()}
                </Typography>
                <Paper
                  sx={{
                    p: 1.5,
                    backgroundColor: msg.sender_id === userId ? '#e3f2fd' : '#f5f5f5',
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="body2">{msg.content}</Typography>
                </Paper>
              </Box>
            ))}
            <div ref={messagesEndRef} />
          </Stack>
        </Box>

        <Box sx={{ p: 2, borderTop: '1px solid #eee' }}>
          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              placeholder="Type a message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              size="small"
            />
            <Button
              variant="contained"
              endIcon={<SendIcon />}
              onClick={handleSendMessage}
              disabled={!inputValue.trim()}
            >
              Send
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Container>
  )
}

export default ChatPage
