import {
  Box,
  TextField,
  Button,
  Stack,
  Typography,
  CircularProgress,
  useTheme,
  Card,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Snackbar,
  Alert,
  Tooltip,
  Divider,
  useMediaQuery,
} from "@mui/material";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import ChatBubbleIcon from "@mui/icons-material/ChatBubble";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import IosShareIcon from "@mui/icons-material/IosShare";
import AddIcon from "@mui/icons-material/Add";
import ChatIcon from "@mui/icons-material/Chat";
import DeleteIcon from "@mui/icons-material/Delete";
import MenuIcon from "@mui/icons-material/Menu";
import DescriptionIcon from "@mui/icons-material/Description";
import ReactMarkdown from "react-markdown";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";

interface Message {
  id?: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  sources?: Array<{ chunk_id?: string; filename: string; score?: number; content?: string }>;
  confidence?: number;
  query?: string;
  loadingStep?: string;
}

interface ChatSession {
  id: string;
  name: string;
  updatedAt: number;
  messages: Message[];
}

interface Channel {
  id: string;
  name: string;
  clearance_required: number;
}

const RAGChat = () => {
  const theme = useTheme();
  const { user } = useAuthStore();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  // ─── Session Management ──────────────────────────────────────────────────
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const sessionsLoadedRef = useRef(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const key = `rag_sessions_${user.id}`;
    let loadedSessions: ChatSession[] = [];
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(key) : null;
      if (raw) loadedSessions = JSON.parse(raw);
    } catch {}

    sessionsLoadedRef.current = true;

    if (loadedSessions.length > 0) {
      setSessions(loadedSessions);
      const lastSession = loadedSessions.reduce((a, b) => (a.updatedAt > b.updatedAt ? a : b));
      setCurrentSessionId(lastSession.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      name: "New Chat",
      updatedAt: Date.now(),
      messages: [
        {
          role: "assistant",
          content: "Hello! Ask me anything about your documents.",
        },
      ],
    };
    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    if (isMobile) setSidebarOpen(false);
  }, [isMobile]);

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (filtered.length === 0) {
        return filtered;
      }
      if (currentSessionId === id) {
        setCurrentSessionId(filtered[0].id);
      }
      return filtered;
    });
  };

  useEffect(() => {
    if (sessionsLoadedRef.current && sessions.length === 0 && user?.id) {
      setCurrentSessionId(null);
    }
  }, [sessions.length, user?.id]);

  const messages = useMemo(() => {
    return sessions.find((s) => s.id === currentSessionId)?.messages || [];
  }, [sessions, currentSessionId]);

  const updateCurrentSession = (updater: (prevMessages: Message[]) => Message[]) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === currentSessionId) {
          const newMessages = updater(s.messages);
          let newName = s.name;
          if (newName === "New Chat" && newMessages.length > 1) {
            const firstUserMsg = newMessages.find((m) => m.role === "user");
            if (firstUserMsg) {
              newName =
                firstUserMsg.content.slice(0, 30) +
                (firstUserMsg.content.length > 30 ? "..." : "");
            }
          }
          return { ...s, messages: newMessages, updatedAt: Date.now(), name: newName };
        }
        return s;
      })
    );
  };

  const setMessages = (action: React.SetStateAction<Message[]>) => {
    updateCurrentSession((prev) => {
      if (typeof action === "function") {
        return action(prev);
      }
      return action;
    });
  };

  useEffect(() => {
    if (!user?.id || sessions.length === 0) return;
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(`rag_sessions_${user.id}`, JSON.stringify(sessions));
      }
    } catch (e) {}
  }, [sessions, user?.id]);
  // ───────────────────────────────────────────────────────────────────────────

  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [hoveredMessageIndex, setHoveredMessageIndex] = useState<number | null>(
    null,
  );

  // Share / citation state
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [sharingMessage, setSharingMessage] = useState<Message | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(
    null,
  );
  const [sharing, setSharing] = useState(false);
  const [shareSnackbar, setShareSnackbar] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ─── Streaming send ────────────────────────────────────────────────────────

  const handleSendMessage = async () => {
    if (!inputValue.trim() || loading) return;

    const query = inputValue.trim();

    setMessages((prev) => [
      ...prev,
      { role: "user", content: query },
      { role: "assistant", content: "", streaming: true, query, loadingStep: "Searching documents..." },
    ]);
    setInputValue("");
    setLoading(true);

    const token = localStorage.getItem("access_token");

    try {
      const response = await fetch("/api/rag/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          query,
          user_id: user?.id,
          user_clearance: user?.clearance_level ?? 1,
          include_sources: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No response body received");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          try {
            const event = JSON.parse(trimmed);

            if (event.type === "sources") {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (last?.role === "assistant" && last.streaming) {
                  const sources = event.data as Array<{ filename: string }>;
                  const docNames = [...new Set(sources.map((s) => s.filename))];
                  const label = docNames.length <= 2
                    ? docNames.join(" & ")
                    : `${docNames[0]} + ${docNames.length - 1} more`;
                  next[next.length - 1] = {
                    ...last,
                    sources,
                    loadingStep: `Found ${sources.length} source${sources.length > 1 ? "s" : ""} on ${label}`,
                  };
                }
                return next;
              });
            } else if (event.type === "content") {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (last?.role === "assistant" && last.streaming) {
                  const chunk = event.data as string;
                  next[next.length - 1] = {
                    ...last,
                    content: last.content + chunk,
                    loadingStep: undefined,
                  };
                }
                return next;
              });
            } else if (event.type === "complete") {
              setMessages((prev) => {
                const next = [...prev];
                const last = next[next.length - 1];
                if (last?.role === "assistant" && last.streaming) {
                  next[next.length - 1] = {
                    ...last,
                    streaming: false,
                    confidence: event.data?.confidence,
                  };
                }
                return next;
              });
            }
          } catch {
            console.warn("Failed to parse NDJSON line:", trimmed);
          }
        }
      }

      // Guarantee streaming flag is cleared when body ends
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === "assistant" && last.streaming) {
          next[next.length - 1] = { ...last, streaming: false };
        }
        return next;
      });
    } catch {
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last?.role === "assistant") {
          next[next.length - 1] = {
            ...last,
            content: "Sorry, I encountered an error. Please try again.",
            streaming: false,
          };
        } else {
          next.push({
            role: "assistant",
            content: "Sorry, I encountered an error. Please try again.",
          });
        }
        return next;
      });
    } finally {
      setLoading(false);
    }
  };

  // ─── Citation / share ──────────────────────────────────────────────────────

  const handleShareClick = async (msg: Message) => {
    setSharingMessage(msg);
    setSelectedChannelId(null);
    setShareError(null);
    setChannels([]);
    setShareDialogOpen(true);
    setChannelsLoading(true);

    try {
      const response = await api.get("/social/chat/channels");
      setChannels(response.data);
    } catch {
      setShareError("Failed to load channels. Please try again.");
    } finally {
      setChannelsLoading(false);
    }
  };

  const handleShareConfirm = async () => {
    if (!selectedChannelId || !sharingMessage) return;

    setSharing(true);
    setShareError(null);

    try {
      await api.post(`/social/chat/channels/${selectedChannelId}/messages`, {
        content: "RAG Answer shared from SICS Intelligence",
        type: "CITATION",
        citation_data: {
          query: sharingMessage.query ?? "",
          answer: sharingMessage.content,
          confidence: sharingMessage.confidence,
          sources: sharingMessage.sources ?? [],
        },
      });

      const channel = channels.find((c) => c.id === selectedChannelId);
      setShareSnackbar(`Answer shared to #${channel?.name ?? "channel"}`);
      setShareDialogOpen(false);
      setSharingMessage(null);
      setSelectedChannelId(null);
    } catch (err: any) {
      setShareError(
        err?.response?.data?.message ?? "Failed to share. Please try again.",
      );
    } finally {
      setSharing(false);
    }
  };

  const handleShareDialogClose = () => {
    if (sharing) return;
    setShareDialogOpen(false);
    setSharingMessage(null);
    setSelectedChannelId(null);
    setShareError(null);
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <Box
      sx={{
        display: "flex",
        height: "100%",
        minHeight: "100vh",
        position: "relative",
      }}
    >
      {/* Mobile sidebar backdrop */}
      {isMobile && sidebarOpen && (
        <Box
          onClick={() => setSidebarOpen(false)}
          sx={{
            position: "fixed",
            inset: 0,
            bgcolor: "rgba(0,0,0,0.5)",
            zIndex: theme.zIndex.drawer,
          }}
        />
      )}

      {/* Sidebar for chat history */}
      <Box
        sx={{
          width: 260,
          borderRight: `1px solid ${theme.palette.divider}`,
          display: "flex",
          flexDirection: "column",
          backgroundColor: theme.palette.background.paper,
          ...(isMobile
            ? {
                position: "fixed",
                left: 0,
                top: 0,
                bottom: 0,
                zIndex: theme.zIndex.drawer + 1,
                transform: sidebarOpen ? "translateX(0)" : "translateX(-260px)",
                transition: "transform 220ms cubic-bezier(0.2, 0, 0, 1)",
              }
            : {}),
        }}
      >
        <Box sx={{ p: 2 }}>
          <Button
            fullWidth
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={createNewSession}
            sx={{ borderRadius: "10px", fontWeight: "bold", textTransform: 'none' }}
          >
            New Chat
          </Button>
        </Box>
        <Divider />
        <List sx={{ flex: 1, overflowY: "auto", p: 1 }}>
          {sessions.map((session) => (
            <ListItem key={session.id} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                selected={currentSessionId === session.id}
                onClick={() => {
                  setCurrentSessionId(session.id);
                  if (isMobile) setSidebarOpen(false);
                }}
                sx={{
                  borderRadius: "10px",
                  "&.Mui-selected": {
                    backgroundColor: theme.palette.mode === "dark" ? "rgba(208,188,255,0.12)" : "rgba(103,80,164,0.10)",
                  },
                }}
              >
                <ChatIcon sx={{ fontSize: 18, mr: 1, color: "text.secondary" }} />
                <ListItemText
                  primary={session.name}
                  primaryTypographyProps={{
                    noWrap: true,
                    fontSize: "0.85rem",
                    fontWeight: currentSessionId === session.id ? 600 : 500,
                  }}
                />
                <IconButton
                  size="small"
                  onClick={(e) => deleteSession(session.id, e)}
                  sx={{ ml: 1, opacity: 0.7, "&:hover": { opacity: 1, color: "error.main" } }}
                >
                  <DeleteIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>

      {/* Main chat area */}
      <Box
        sx={{
          p: isMobile ? 1.5 : 3,
          display: "flex",
          flexDirection: "column",
          flex: 1,
          height: "100%",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Gradient background accent */}
      <Box
        sx={{
          position: "absolute",
          top: -200,
          right: -200,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background:
            theme.palette.mode === "dark"
              ? "radial-gradient(circle, rgba(208, 188, 255, 0.05) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(103, 80, 164, 0.05) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Header */}
      <Box sx={{ mb: isMobile ? 2 : 4, position: "relative", zIndex: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
          {isMobile && (
            <IconButton
              onClick={() => setSidebarOpen(true)}
              sx={{
                border: 1,
                borderColor: "divider",
                borderRadius: "12px",
              }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Box
            sx={{
              width: isMobile ? 40 : 56,
              height: isMobile ? 40 : 56,
              borderRadius: "16px",
              backgroundColor: theme.palette.primary.main,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              boxShadow:
                theme.palette.mode === "dark"
                  ? "0 4px 16px rgba(208, 188, 255, 0.2)"
                  : "0 4px 16px rgba(103, 80, 164, 0.2)",
            }}
          >
            <SmartToyIcon sx={{ fontSize: isMobile ? 22 : 28 }} />
          </Box>
          <Box>
            <Typography
              variant={isMobile ? "h6" : "h5"}
              fontWeight="700"
              sx={{
                color: theme.palette.text.primary,
                letterSpacing: "-0.5px",
              }}
            >
              RAG Chat
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: theme.palette.text.secondary, fontWeight: 500 }}
            >
              Ask questions about your uploaded documents
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Chat card */}
      <Card
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          mb: 2,
          borderRadius: "24px",
          position: "relative",
          zIndex: 1,
          overflow: "hidden",
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        {/* Message list */}
        <Box
          sx={{
            flex: 1,
            overflow: "auto",
            p: 3,
            display: "flex",
            flexDirection: "column",
            gap: 2,
            backgroundColor: theme.palette.background.default,
          }}
        >
          {messages.length === 0 ? (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: "100%",
                textAlign: "center",
              }}
            >
              <Box>
                <ChatBubbleIcon
                  sx={{
                    fontSize: 48,
                    color: theme.palette.text.secondary,
                    opacity: 0.3,
                    mb: 2,
                  }}
                />
                <Typography color="textSecondary" sx={{ fontStyle: "italic" }}>
                  Start a conversation by asking about your documents
                </Typography>
              </Box>
            </Box>
          ) : (
            messages.map((msg, index) => {
              const isAssistant = msg.role === "assistant";
              const isCompleted = isAssistant && !msg.streaming;
              const isHovered = hoveredMessageIndex === index;

              // Source chips with content preview
              const sourceChips =
                isAssistant && msg.sources && msg.sources.length > 0
                  ? msg.sources.map((source, i) => {
                      const name =
                        source.filename.length > 28
                          ? `${source.filename.slice(0, 28)}…`
                          : source.filename;
                      const snippet = source.content
                        ? source.content.length > 120
                          ? source.content.slice(0, 120) + "…"
                          : source.content
                        : null;
                      const tooltipContent = snippet ? (
                        <Box sx={{ maxWidth: 320 }}>
                          <Typography variant="caption" fontWeight={700} display="block" sx={{ mb: 0.5 }}>
                            {source.filename}
                          </Typography>
                          <Typography variant="caption" sx={{ opacity: 0.9 }}>
                            {snippet}
                          </Typography>
                        </Box>
                      ) : source.filename;
                      return (
                        <Tooltip key={source.chunk_id ?? i} title={tooltipContent} placement="top" arrow>
                          <Chip
                            icon={<DescriptionIcon sx={{ fontSize: 14 }} />}
                            label={
                              <Box component="span" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                <span>{name}</span>
                                {source.score != null && (
                                  <span style={{ opacity: 0.6, fontSize: "0.6rem" }}>
                                    · {(source.score * 100).toFixed(0)}%
                                  </span>
                                )}
                              </Box>
                            }
                            size="small"
                            variant="outlined"
                            sx={{
                              fontSize: "0.68rem",
                              height: 24,
                              borderRadius: "8px",
                              "& .MuiChip-icon": { color: "text.secondary" },
                            }}
                          />
                        </Tooltip>
                      );
                    })
                  : null;

              return (
                <Box
                  key={index}
                  onMouseEnter={() => setHoveredMessageIndex(index)}
                  onMouseLeave={() => setHoveredMessageIndex(null)}
                  sx={{
                    display: "flex",
                    justifyContent:
                      msg.role === "user" ? "flex-end" : "flex-start",
                    animation: `slideIn 0.3s cubic-bezier(0.2, 0, 0, 1)`,
                    "@keyframes slideIn": {
                      from: { opacity: 0, transform: "translateY(10px)" },
                      to: { opacity: 1, transform: "translateY(0)" },
                    },
                  }}
                >
                  <Card
                    sx={{
                      p: 2.5,
                      maxWidth: "70%",
                      backgroundColor:
                        msg.role === "user"
                          ? theme.palette.primary.main
                          : theme.palette.background.paper,
                      borderRadius: "20px",
                      boxShadow: "none",
                      border: `1px solid ${
                        msg.role === "user"
                          ? "transparent"
                          : theme.palette.divider
                      }`,
                      transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                      position: "relative",
                    }}
                  >
                    {/* Message content */}
                    <Typography
                      variant="body2"
                      sx={{
                        color:
                          msg.role === "user"
                            ? "#ffffff"
                            : theme.palette.text.primary,
                        fontWeight: 500,
                        // Reserve a bit of right padding when share icon is visible
                        pr: isCompleted ? "28px" : 0,
                        "& p": { m: 0 },
                        "& ul, & ol": { m: 0, pl: 2 },
                        "& strong": { fontWeight: 700 },
                      }}
                    >
                      {msg.role === "user" ? (
                        msg.content
                      ) : (
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      )}
                    {msg.streaming && !msg.content && (
                      <Box sx={{ display: "flex", gap: 0.5, alignItems: "center", py: 0.5 }}>
                        {[0, 1, 2].map((i) => (
                          <Box
                            key={i}
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              bgcolor: "text.secondary",
                              animation: "ragDotBounce 1.4s ease-in-out infinite",
                              animationDelay: `${i * 0.16}s`,
                              "@keyframes ragDotBounce": {
                                "0%, 80%, 100%": { opacity: 0.3, transform: "scale(0.8)" },
                                "40%": { opacity: 1, transform: "scale(1)" },
                              },
                            }}
                          />
                        ))}
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 0.75, fontStyle: "italic" }}>
                          {msg.loadingStep || "Thinking…"}
                        </Typography>
                      </Box>
                    )}
                    {msg.streaming && msg.content && (
                      <Box
                        component="span"
                        sx={{
                          display: "inline-block",
                          ml: "1px",
                          "@keyframes ragCursorBlink": {
                            "0%, 100%": { opacity: 1 },
                            "50%": { opacity: 0 },
                          },
                          animation: "ragCursorBlink 1s step-end infinite",
                        }}
                      >
                        ▋
                      </Box>
                    )}
                    </Typography>

                    {/* Confidence */}
                    {isAssistant && msg.confidence !== undefined && (
                      <Typography
                        variant="caption"
                        sx={{
                          display: "block",
                          mt: 0.75,
                          color: theme.palette.text.secondary,
                          fontWeight: 500,
                        }}
                      >
                        Confidence: {(msg.confidence * 100).toFixed(0)}%
                      </Typography>
                    )}

                    {/* Share button — appears on hover for completed assistant messages */}
                    {isCompleted && (
                      <Tooltip title="Share to Channel" placement="top">
                        <IconButton
                          size="small"
                          onClick={() => handleShareClick(msg)}
                          sx={{
                            position: "absolute",
                            top: 8,
                            right: 8,
                            opacity: isHovered ? 1 : 0,
                            transition: "opacity 0.2s ease",
                            color: theme.palette.text.secondary,
                            p: "4px",
                            "&:hover": {
                              color: theme.palette.primary.main,
                              backgroundColor:
                                theme.palette.mode === "dark"
                                  ? "rgba(208,188,255,0.08)"
                                  : "rgba(103,80,164,0.08)",
                            },
                          }}
                        >
                          <IosShareIcon sx={{ fontSize: 15 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Card>

                  {/* Source chips — outside the bubble for clarity */}
                  {sourceChips && (
                    <Box
                      sx={{
                        mt: 0.75,
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 0.5,
                        maxWidth: "70%",
                      }}
                    >
                      {sourceChips}
                    </Box>
                  )}
                </Box>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </Box>

        {/* Input area */}
        <Box
          sx={{
            p: 2.5,
            borderTop: `1px solid ${theme.palette.divider}`,
            backgroundColor: theme.palette.background.paper,
          }}
        >
          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              placeholder="Ask a question..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) =>
                e.key === "Enter" && !e.shiftKey && handleSendMessage()
              }
              disabled={loading}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "100px",
                  transition: "all 0.3s cubic-bezier(0.2, 0, 0, 1)",
                  "&:hover": {
                    boxShadow:
                      theme.palette.mode === "dark"
                        ? "0 4px 12px rgba(0,0,0,0.2)"
                        : "0 4px 12px rgba(103,80,164,0.1)",
                  },
                  "&.Mui-focused": {
                    boxShadow:
                      theme.palette.mode === "dark"
                        ? "0 8px 24px rgba(208,188,255,0.2)"
                        : "0 8px 24px rgba(103,80,164,0.2)",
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
                borderRadius: "100px",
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

      {/* ── Share to Channel dialog ─────────────────────────────────────────── */}
      <Dialog
        open={shareDialogOpen}
        onClose={handleShareDialogClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: "20px" } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          Share to Channel
        </DialogTitle>

        <DialogContent sx={{ pt: 1 }}>
          {shareError && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
              {shareError}
            </Alert>
          )}

          {channelsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          ) : channels.length === 0 && !shareError ? (
            <Typography
              variant="body2"
              color="textSecondary"
              sx={{ textAlign: "center", py: 3 }}
            >
              No channels available.
            </Typography>
          ) : (
            <List disablePadding>
              {channels.map((channel) => (
                <ListItem key={channel.id} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    selected={selectedChannelId === channel.id}
                    onClick={() => setSelectedChannelId(channel.id)}
                    sx={{
                      borderRadius: "10px",
                      "&.Mui-selected": {
                        backgroundColor:
                          theme.palette.mode === "dark"
                            ? "rgba(208,188,255,0.12)"
                            : "rgba(103,80,164,0.10)",
                        "&:hover": {
                          backgroundColor:
                            theme.palette.mode === "dark"
                              ? "rgba(208,188,255,0.18)"
                              : "rgba(103,80,164,0.16)",
                        },
                      },
                    }}
                  >
                    <ListItemText
                      primary={`#${channel.name}`}
                      primaryTypographyProps={{
                        fontWeight: 500,
                        variant: "body2",
                      }}
                    />
                    <Chip
                      label={`L${channel.clearance_required}`}
                      size="small"
                      sx={{
                        ml: 1,
                        height: 20,
                        fontSize: "0.68rem",
                        borderRadius: "6px",
                        fontWeight: 600,
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={handleShareDialogClose}
            disabled={sharing}
            sx={{ borderRadius: "100px" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleShareConfirm}
            disabled={!selectedChannelId || sharing}
            sx={{ borderRadius: "100px", minWidth: 90 }}
          >
            {sharing ? <CircularProgress size={18} color="inherit" /> : "Share"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Success snackbar ───────────────────────────────────────────────── */}
      <Snackbar
        open={!!shareSnackbar}
        autoHideDuration={4000}
        onClose={() => setShareSnackbar(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity="success"
          onClose={() => setShareSnackbar(null)}
          sx={{ borderRadius: "12px", fontWeight: 500 }}
        >
          {shareSnackbar}
        </Alert>
      </Snackbar>
      </Box>
    </Box>
  );
};

export default RAGChat;
