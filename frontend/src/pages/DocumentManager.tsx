import {
  Container,
  Paper,
  Box,
  Button,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Snackbar,
  Alert,
} from "@mui/material";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DeleteIcon from "@mui/icons-material/Delete";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import api from "../api/client";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Document {
  id: string;
  filename: string;
  content_type: string;
  file_size: number;
  clearance_level: number;
  status: "processing" | "completed" | "failed";
  chunk_count: number;
  created_at: string;
  error_message?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CLEARANCE_COLORS: Record<number, string> = {
  1: "#4caf50",
  2: "#2196f3",
  3: "#ff9800",
  4: "#f44336",
};

const CLEARANCE_LABELS: Record<number, string> = {
  1: "L1",
  2: "L2",
  3: "L3",
  4: "L4",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function DocumentManager() {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await api.get("/rag/documents/");
      const documentsData = response.data?.data ?? response.data;
      setDocuments(Array.isArray(documentsData) ? documentsData : []);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/rag/documents/${deleteTarget.id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setSnackbar({
        open: true,
        message: `"${deleteTarget.filename}" deleted successfully.`,
        severity: "success",
      });
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { detail?: string; message?: string } } };
      const message =
        apiErr.response?.data?.detail ??
        apiErr.response?.data?.message ??
        "Failed to delete document.";
      setSnackbar({ open: true, message, severity: "error" });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleSnackbarClose = (_: unknown, reason?: string) => {
    if (reason === "clickaway") return;
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  // ─── Status chip ────────────────────────────────────────────────────────────

  const renderStatusChip = (doc: Document) => {
    if (doc.status === "processing") {
      return (
        <Chip
          size="small"
          label={
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <CircularProgress size={12} sx={{ color: "inherit" }} />
              Processing
            </Box>
          }
          sx={{
            backgroundColor: "#fff3e0",
            color: "#e65100",
            fontWeight: 600,
            fontSize: "0.72rem",
          }}
        />
      );
    }
    if (doc.status === "completed") {
      return (
        <Chip
          label="Completed"
          size="small"
          sx={{
            backgroundColor: "#e8f5e9",
            color: "#2e7d32",
            fontWeight: 600,
            fontSize: "0.72rem",
          }}
        />
      );
    }
    return (
      <Chip
        label="Failed"
        size="small"
        sx={{
          backgroundColor: "#ffebee",
          color: "#c62828",
          fontWeight: 600,
          fontSize: "0.72rem",
        }}
      />
    );
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header row */}
      <Box
        sx={{
          mb: 3,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            sx={{ display: "flex", alignItems: "center", gap: 1 }}
          >
            <FolderOpenIcon />
            Documents
            {!loading && !error && (
              <Typography
                component="span"
                variant="h6"
                color="textSecondary"
                sx={{ fontWeight: 400, ml: 0.5 }}
              >
                ({documents.length})
              </Typography>
            )}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Manage your indexed knowledge base documents
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<UploadFileIcon />}
          onClick={() => navigate("/documents")}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontWeight: 600,
            boxShadow: 2,
            "&:hover": { boxShadow: 4 },
          }}
        >
          Upload Document
        </Button>
      </Box>

      {/* Content area */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 6 }}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={fetchDocuments}>
                Retry
              </Button>
            }
          >
            Failed to load documents. Please try again.
          </Alert>
        </Paper>
      ) : documents.length === 0 ? (
        <Paper
          sx={{
            p: 6,
            borderRadius: 2,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.5,
          }}
        >
          <FolderOpenIcon sx={{ fontSize: 56, color: "text.disabled" }} />
          <Typography variant="h6" color="textSecondary">
            No documents yet
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Upload your first document to get started.
          </Typography>
          <Button
            variant="contained"
            startIcon={<UploadFileIcon />}
            onClick={() => navigate("/documents")}
            sx={{
              mt: 1,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
              boxShadow: 2,
              "&:hover": { boxShadow: 4 },
            }}
          >
            Upload Document
          </Button>
        </Paper>
      ) : (
        <Paper sx={{ borderRadius: 2, overflow: "hidden" }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                  <TableCell sx={{ fontWeight: 600 }}>File</TableCell>
                  <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                    Clearance
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Chunks</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Size</TableCell>
                  <TableCell sx={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                    Uploaded
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documents.map((doc) => (
                  <TableRow key={doc.id} hover>
                    {/* File */}
                    <TableCell sx={{ maxWidth: 320 }}>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        sx={{ wordBreak: "break-all", lineHeight: 1.3 }}
                      >
                        {doc.filename}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="textSecondary"
                        sx={{ fontFamily: "monospace" }}
                      >
                        {doc.content_type}
                      </Typography>
                    </TableCell>

                    {/* Clearance */}
                    <TableCell>
                      <Chip
                        label={
                          CLEARANCE_LABELS[doc.clearance_level] ??
                          `L${doc.clearance_level}`
                        }
                        size="small"
                        sx={{
                          backgroundColor:
                            CLEARANCE_COLORS[doc.clearance_level] ?? "#9e9e9e",
                          color: "#fff",
                          fontWeight: 700,
                          fontSize: "0.72rem",
                          minWidth: 32,
                          "& .MuiChip-label": { px: 1 },
                        }}
                      />
                    </TableCell>

                    {/* Status */}
                    <TableCell>{renderStatusChip(doc)}</TableCell>

                    {/* Chunks */}
                    <TableCell>
                      <Typography variant="body2">
                        {doc.chunk_count > 0 ? doc.chunk_count : "—"}
                      </Typography>
                    </TableCell>

                    {/* Size */}
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Typography variant="body2">
                        {formatFileSize(doc.file_size)}
                      </Typography>
                    </TableCell>

                    {/* Uploaded */}
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Typography variant="body2">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </Typography>
                    </TableCell>

                    {/* Actions */}
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={() => setDeleteTarget(doc)}
                        sx={{
                          color: "error.main",
                          "&:hover": {
                            backgroundColor: "rgba(211, 47, 47, 0.08)",
                          },
                        }}
                        aria-label={`Delete ${doc.filename}`}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Delete confirmation dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>
          Delete Document
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete{" "}
            <Box
              component="span"
              sx={{ fontWeight: 600, color: "text.primary" }}
            >
              {deleteTarget?.filename}
            </Box>
            ? This will permanently remove the document and all its indexed
            chunks.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteConfirm}
            disabled={deleting}
            startIcon={
              deleting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <DeleteIcon />
              )
            }
            sx={{
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 1.5,
              minWidth: 96,
            }}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: "100%", borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
}
