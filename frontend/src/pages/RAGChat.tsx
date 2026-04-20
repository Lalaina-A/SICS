import { Container, Paper, Box, TextField, Button, Stack, Typography, CircularProgress } from '@mui/material'
import { useState, useEffect, useRef } from 'react'
import ChatBubbleIcon from '@mui/icons-material/ChatBubble'
import SendIcon from '@mui/icons-material/Send'
import api from '../api/client'

interface Message {
  id?: string
  role: 'user' | 'assistant'
  content: string
  timestamp?: string
}

const RAGChat = () => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello! Ask me anything about your documents.' },
  ])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    // Add user message
    const userMessage: Message = { role: 'user', content: inputValue }
    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      // Call RAG API
      const response = await api.post('/rag/generate', { query: inputValue })
      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.answer,
      }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (error: any) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          <ChatBubbleIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
          RAG Chat
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Ask questions about your uploaded documents
        </Typography>
      </Box>

      <Paper elevation={2} sx={{ height: '500px', display: 'flex', flexDirection: 'column', mb: 2 }}>
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          <Stack spacing={2}>
            {messages.map((msg, index) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  mb: 1,
                }}
              >
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: '70%',
                    backgroundColor: msg.role === 'user' ? '#e3f2fd' : '#f5f5f5',
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="body2">{msg.content}</Typography>
                </Paper>
              </Box>
            ))}
            {loading && <CircularProgress size={24} />}
            <div ref={messagesEndRef} />
          </Stack>
        </Box>

        <Box sx={{ p: 2, borderTop: '1px solid #eee' }}>
          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              placeholder="Ask a question..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              disabled={loading}
              size="small"
            />
            <Button
              variant="contained"
              endIcon={<SendIcon />}
              onClick={handleSendMessage}
              disabled={loading || !inputValue.trim()}
            >
              Send
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Container>
  )
}

export default RAGChat
