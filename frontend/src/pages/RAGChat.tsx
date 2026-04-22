import { Box, TextField, Button, Stack, Typography, CircularProgress, useTheme, Card, Chip } from '@mui/material'
import { useState, useEffect, useRef } from 'react'
import ChatBubbleIcon from '@mui/icons-material/ChatBubble'
import SendIcon from '@mui/icons-material/Send'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import api from '../api/client'
import { useAuthStore } from '../store/authStore'

interface Source {
  filename: string
  page?: number
}

interface Message {
  id?: string
  role: 'user' | 'assistant'
  content: string
  timestamp?: string
  sources?: Source[]
  confidence?: number
}

const RAGChat = () => {
  const theme = useTheme()
  const { user } = useAuthStore()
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

    const userMessage: Message = { role: 'user', content: inputValue }
    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const response = await api.post('/rag/generate', {
        query: inputValue,
        user_id: user?.id,
        user_clearance: user?.clearance_level ?? 1,
        include_sources: true,
      })
      const assistantMessage: Message = {
        role: 'assistant',
        content: response.data.answer,
        sources: response.data.sources,
        confidence: response.data.confidence_score,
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
    <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '100%', minHeight: '100vh', position: 'relative' }}>
      {/* Gradient background accent */}
      <Box
        sx={{
          position: 'absolute',
          top: -200,
          right: -200,
          width: 600,
          height: 600,
          borderRadius: '50%',
          background: theme.palette.mode === 'dark'
            ? 'radial-gradient(circle, rgba(208, 188, 255, 0.05) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(103, 80, 164, 0.05) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <Box sx={{ mb: 4, position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
          <Box sx={{
            width: 56,
            height: 56,
            borderRadius: '16px',
            backgroundColor: theme.palette.primary.main,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            boxShadow: theme.palette.mode === 'dark'
              ? '0 4px 16px rgba(208, 188, 255, 0.2)'
              : '0 4px 16px rgba(103, 80, 164, 0.2)',
          }}>
            <SmartToyIcon sx={{ fontSize: 28 }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="700" sx={{ color: theme.palette.text.primary, letterSpacing: '-0.5px' }}>
              RAG Chat
            </Typography>
            <Typography variant="body2" sx={{ color: theme.palette.text.secondary, fontWeight: 500 }}>
              Ask questions about your uploaded documents
            </Typography>
          </Box>
        </Box>
      </Box>

      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column', mb: 2, borderRadius: '24px', position: 'relative', zIndex: 1, overflow: 'hidden', border: `1px solid ${theme.palette.divider}` }}>
        <Box sx={{
          flex: 1,
          overflow: 'auto',
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          backgroundColor: theme.palette.background.default,
        }}>
          {messages.length === 0 ? (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center' }}>
              <Box>
                <ChatBubbleIcon sx={{ fontSize: 48, color: theme.palette.text.secondary, opacity: 0.3, mb: 2 }} />
                <Typography color="textSecondary" sx={{ fontStyle: 'italic' }}>
                  Start a conversation by asking about your documents
                </Typography>
              </Box>
            </Box>
          ) : (
            messages.map((msg, index) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  animation: `slideIn 0.3s cubic-bezier(0.2, 0, 0, 1)`,
                  '@keyframes slideIn': {
                    from: { opacity: 0, transform: 'translateY(10px)' },
                    to: { opacity: 1, transform: 'translateY(0)' },
                  },
                }}
              >
                <Card sx={{
                  p: 2,
                  maxWidth: '70%',
                  backgroundColor: msg.role === 'user'
                    ? theme.palette.primary.light
                    : theme.palette.background.paper,
                  borderRadius: '20px',
                  boxShadow: 'none',
                  border: `1px solid ${msg.role === 'user' ? 'transparent' : theme.palette.divider}`,
                  transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                }}>
                  <Typography
                    variant="body2"
                    sx={{
                      color: msg.role === 'user' ? theme.palette.primary.dark : theme.palette.text.primary,
                      fontWeight: 500,
                    }}
                  >
                    {msg.content}
                  </Typography>
                  {msg.role === 'assistant' && msg.confidence !== undefined && (
                    <Typography
                      variant="caption"
                      sx={{ display: 'block', mt: 0.75, color: theme.palette.text.secondary, fontWeight: 500 }}
                    >
                      Confidence: {Math.round(msg.confidence * 100)}%
                    </Typography>
                  )}
                  {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                    <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {msg.sources.map((source, i) => (
                        <Chip
                          key={i}
                          label={source.page != null ? `${source.filename} · p.${source.page}` : source.filename}
                          size="small"
                          variant="outlined"
                          sx={{ fontSize: '0.68rem', height: 20, borderRadius: '6px' }}
                        />
                      ))}
                    </Box>
                  )}
                </Card>
              </Box>
            ))
          )}
          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={24} />
              <Typography variant="body2" color="textSecondary">
                Thinking...
              </Typography>
            </Box>
          )}
          <div ref={messagesEndRef} />
        </Box>

        <Box sx={{ p: 2.5, borderTop: `1px solid ${theme.palette.divider}`, backgroundColor: theme.palette.background.paper }}>
          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              placeholder="Ask a question..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
              disabled={loading}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '100px',
                  transition: 'all 0.3s cubic-bezier(0.2, 0, 0, 1)',
                  '&:hover': {
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 4px 12px rgba(0,0,0,0.2)'
                      : '0 4px 12px rgba(103,80,164,0.1)',
                  },
                  '&.Mui-focused': {
                    boxShadow: theme.palette.mode === 'dark'
                      ? '0 8px 24px rgba(208,188,255,0.2)'
                      : '0 8px 24px rgba(103,80,164,0.2)',
                  },
                },
              }}
              multiline
              maxRows={3}
            />
            <Button
              variant="contained"
              onClick={handleSendMessage}
              disabled={loading || !inputValue.trim()}
              sx={{
                borderRadius: '100px',
                minWidth: 44,
                height: 44,
                px: 2,
              }}
            >
              <SendIcon />
            </Button>
          </Stack>
        </Box>
      </Card>
    </Box>
  )
}

export default RAGChat
