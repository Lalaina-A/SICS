import {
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
  TablePagination,
  Paper,
  LinearProgress,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Collapse,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import { useState, useEffect, useRef, useCallback } from "react";
import DeleteIcon from "@mui/icons-material/Delete";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import VisibilityIcon from "@mui/icons-material/Visibility";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CloseIcon from "@mui/icons-material/Close";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";
import {
  SicsPageContainer,
  SicsSectionHeader,
  SicsStatusChip,
  SicsLoadingState,
  SicsEmptyState,
  SicsPrimaryButton,
  SicsSecondaryButton,
} from "../components/sics";
import {
  CLEARANCE_COLORS,
  CLEARANCE_SHORT,
  DOCUMENT_STATUS,
} from "../theme/colors";

interface Document {
  id: string;
  filename: string;
  content_type: string;
  file_size: number;
  clearance_level: number;
  status: "processing" | "completed" | "failed";
  chunk_count: number;
  progress_current: number;
  progress_total: number;
  processing_phase: string | null;
  error_message?: string;
  created_at: string;
}

interface Chunk {
  id: string;
  document_id: string;
  content: string;
  chunk_index: number;
  char_count: number;
  token_count: number | null;
  created_at: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function getStatusVariant(status: Document["status"]): "warning" | "success" | "error" {
  const map: Record<Document["status"], "warning" | "success" | "error"> = {
    processing: "warning",
    completed: "success",
    failed: "error",
  };
  return map[status];
}

const EXTENSION_COLORS: Record<string, string> = {
  pdf: "#dc2626",
  docx: "#2563eb",
  doc: "#2563eb",
  xlsx: "#16a34a",
  xls: "#16a34a",
  txt: "#6b7280",
};

function getExt(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return ext;
}

const PHASE_LABELS: Record<string, string> = {
  extracting: "Extracting text",
  chunking: "Splitting into chunks",
  embedding: "Generating embeddings & indexing",
};

interface UploadedFile {
  name: string;
  size: number;
  status: "success" | "uploading" | "error";
  message?: string;
}

export default function DocumentManager() {
  const { user } = useAuthStore();

  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [clearanceTarget, setClearanceTarget] = useState<Document | null>(null);
  const [newClearance, setNewClearance] = useState<number>(1);
  const [clearanceLoading, setClearanceLoading] = useState(false);

  const [detailDoc, setDetailDoc] = useState<Document | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [chunksLoading, setChunksLoading] = useState(false);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: "success" | "error";
  }>({ open: false, message: "", severity: "success" });

  // ── Upload state ──────────────────────────────────────────────────────────
  const [uploadPanelOpen, setUploadPanelOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<UploadedFile[]>([]);
  const [, setUploadLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [clearanceLevel, setClearanceLevel] = useState<number>(
    user?.clearance_level ?? 1,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Upload handlers ────────────────────────────────────────────────────────
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = async (fileList: FileList) => {
    setUploadLoading(true);
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const uploadedFile: UploadedFile = {
        name: file.name,
        size: file.size,
        status: "uploading",
      };
      setUploadFiles((prev) => [...prev, uploadedFile]);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("clearance_level", String(clearanceLevel));
        await api.post("/rag/documents/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setUploadFiles((prev) =>
          prev.map((f) =>
            f.name === file.name
              ? { ...f, status: "success", message: "Uploaded successfully" }
              : f,
          ),
        );
        // Refresh document list after successful upload
        fetchDocuments();
      } catch (err: unknown) {
        const apiErr = err as {
          response?: { data?: { detail?: string; message?: string } };
        };
        const message =
          apiErr.response?.data?.detail ??
          apiErr.response?.data?.message ??
          "Upload failed";
        setUploadFiles((prev) =>
          prev.map((f) =>
            f.name === file.name ? { ...f, status: "error", message } : f,
          ),
        );
      }
    }
    setUploadLoading(false);
  };

  const fetchDocuments = useCallback(async () => {
    try {
      const response = await api.get("/rag/documents/");
      const documentsData = response.data?.data ?? response.data;
      setDocuments(Array.isArray(documentsData) ? documentsData : []);
      setError(false);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
      setError(true);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchDocuments().finally(() => setLoading(false));
  }, [fetchDocuments]);

  // Auto-poll while any document is still processing
  const hasProcessing = documents.some((d) => d.status === "processing");

  useEffect(() => {
    if (hasProcessing) {
      pollRef.current = setInterval(fetchDocuments, 2000);
    } else if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [hasProcessing, fetchDocuments]);

  const fetchChunks = async (docId: string) => {
    setChunksLoading(true);
    try {
      const response = await api.get(`/rag/documents/${docId}/chunks`);
      const data = response.data?.data ?? response.data;
      setChunks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch chunks:", err);
      setChunks([]);
    } finally {
      setChunksLoading(false);
    }
  };

  const handleViewDocument = (doc: Document) => {
    setDetailDoc(doc);
    if (doc.status === "completed") {
      fetchChunks(doc.id);
    } else {
      setChunks([]);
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
      const apiErr = err as {
        response?: { data?: { detail?: string; message?: string } };
      };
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

  const handleClearanceChange = async () => {
    if (!clearanceTarget) return;
    setClearanceLoading(true);
    try {
      await api.patch(`/rag/documents/${clearanceTarget.id}/clearance`, {
        clearance_level: newClearance,
      });
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === clearanceTarget.id ? { ...d, clearance_level: newClearance } : d,
        ),
      );
      const direction = newClearance < clearanceTarget.clearance_level ? "downgraded" : "upgraded";
      setSnackbar({
        open: true,
        message: `"${clearanceTarget.filename}" ${direction} to L${newClearance}.`,
        severity: "success",
      });
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { detail?: string; message?: string } };
      };
      const message =
        apiErr.response?.data?.detail ??
        apiErr.response?.data?.message ??
        "Failed to update clearance.";
      setSnackbar({ open: true, message, severity: "error" });
    } finally {
      setClearanceLoading(false);
      setClearanceTarget(null);
    }
  };

  const handleSnackbarClose = (_: unknown, reason?: string) => {
    if (reason === "clickaway") return;
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const paginatedDocuments = documents.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  const renderProgress = (doc: Document) => {
    if (doc.status !== "processing") return null;
    const pct = doc.progress_total > 0
      ? Math.round((doc.progress_current / doc.progress_total) * 100)
      : 0;
    const phase = doc.processing_phase
      ? PHASE_LABELS[doc.processing_phase] ?? doc.processing_phase
      : "Starting\u2026";

    return (
      <Box sx={{ mt: 0.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.25 }}>
          <CircularProgress size={12} />
          <Typography variant="caption" color="text.secondary">
            {phase}
            {doc.progress_total > 0 && ` \u2014 ${doc.progress_current}/${doc.progress_total} chunks`}
          </Typography>
        </Box>
        <LinearProgress
          variant={doc.progress_total > 0 ? "determinate" : "indeterminate"}
          value={pct}
          sx={{ height: 4, borderRadius: 2 }}
        />
      </Box>
    );
  };

  return (
    <SicsPageContainer paddingY={4}>
      <SicsSectionHeader
        title="Documents"
        icon={<FolderOpenIcon />}
        action={
          uploadPanelOpen ? (
            <SicsSecondaryButton
              startIcon={<CloseIcon />}
              onClick={() => setUploadPanelOpen(false)}
              size="small"
            >
              Close
            </SicsSecondaryButton>
          ) : (
            <SicsPrimaryButton
              startIcon={<CloudUploadIcon />}
              onClick={() => setUploadPanelOpen(true)}
              size="small"
            >
              Upload Document
            </SicsPrimaryButton>
          )
        }
      />

      {/* ── Upload Panel ────────────────────────────────────────────────────── */}
      <Collapse in={uploadPanelOpen}>
        <Paper
          elevation={0}
          sx={{
            mb: 3,
            p: 3,
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            overflow: "hidden",
          }}
        >
          <Box sx={{ mb: 2.5, display: "flex", alignItems: "center", gap: 1.5 }}>
            <CloudUploadIcon color="primary" fontSize="small" />
            <Typography variant="subtitle1" fontWeight={700}>
              Upload Documents
            </Typography>
          </Box>

          {/* Clearance dropdown — anchored with label */}
          <Box sx={{ mb: 2.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.75, fontWeight: 600 }}>
              Document Clearance Level
            </Typography>
            <FormControl size="small" sx={{ minWidth: 220 }}>
              <InputLabel id="clearance-level-label">Clearance Level</InputLabel>
              <Select
                labelId="clearance-level-label"
                value={clearanceLevel}
                label="Clearance Level"
                onChange={(e) => setClearanceLevel(Number(e.target.value))}
              >
                {(
                  [
                    { value: 1, label: "1 — Public" },
                    { value: 2, label: "2 — Internal" },
                    { value: 3, label: "3 — Confidential" },
                    { value: 4, label: "4 — Secret" },
                  ] as const
                )
                  .filter((opt) => opt.value <= (user?.clearance_level ?? 1))
                  .map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>
          </Box>

          {/* Drop zone — flex column layout */}
          <Paper
            elevation={0}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            sx={{
              p: 4,
              minHeight: 150,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
              cursor: "pointer",
              backgroundColor: dragActive ? "action.hover" : "grey.50",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              border: dragActive
                ? "2px dashed primary.main"
                : "2px dashed grey.400",
              borderRadius: 1,
            }}
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              onChange={handleChange}
              accept=".pdf,.docx,.doc,.xlsx,.xls,.txt"
            />
            <CloudUploadIcon sx={{ fontSize: 40, color: "primary.main" }} />
            <Typography variant="subtitle2">
              {dragActive ? "Drop files here" : "Drag and drop files here"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              or click to select files
            </Typography>
            <Typography variant="caption" color="text.disabled">
              Supported: PDF, DOCX, XLSX, TXT
            </Typography>
            <Button
              variant="contained"
              size="small"
              component="span"
              sx={{ mt: 1, borderRadius: 1.5, textTransform: "none", fontWeight: 600 }}
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
            >
              Select Files
            </Button>
          </Paper>

          {uploadFiles.length > 0 && (
            <Stack spacing={0.75}>
              {uploadFiles.map((file, index) => (
                <Box
                  key={index}
                  sx={{
                    p: 1.5,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    bgcolor:
                      file.status === "success"
                        ? "success.light"
                        : file.status === "error"
                          ? "error.light"
                          : "grey.100",
                    borderRadius: 1,
                  }}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={500}>
                      {file.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: "right" }}>
                    {file.status === "uploading" ? (
                      <CircularProgress size={18} />
                    ) : (
                      <Typography
                        variant="caption"
                        fontWeight={600}
                        color={
                          file.status === "success"
                            ? "success.main"
                            : file.status === "error"
                              ? "error.main"
                              : "text.secondary"
                        }
                      >
                        {file.message || file.status}
                      </Typography>
                    )}
                  </Box>
                </Box>
              ))}
            </Stack>
          )}
        </Paper>
      </Collapse>

      {loading ? (
        <SicsLoadingState />
      ) : error ? (
        <Paper sx={{ p: 3 }}>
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
        <SicsEmptyState
          icon={<FolderOpenIcon />}
          title="No documents yet"
          description="Upload your first document to get started."
          action={
            <SicsPrimaryButton
              startIcon={<UploadFileIcon />}
              onClick={() => setUploadPanelOpen(true)}
              sx={{ mt: 1 }}
            >
              Upload Document
            </SicsPrimaryButton>
          }
        />
      ) : (
        <Paper sx={{ overflow: "hidden" }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>File</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>Clearance</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Chunks</TableCell>
                  <TableCell>Size</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>Uploaded</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedDocuments.map((doc) => (
                  <TableRow
                    key={doc.id}
                    hover
                    sx={{ cursor: "pointer" }}
                    onClick={() => handleViewDocument(doc)}
                  >
                    <TableCell sx={{ maxWidth: 320 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Chip
                          label={getExt(doc.filename).toUpperCase()}
                          size="small"
                          sx={{
                            height: 22,
                            fontSize: "0.65rem",
                            fontWeight: 700,
                            bgcolor: EXTENSION_COLORS[getExt(doc.filename)] ?? "#6b7280",
                            color: "#fff",
                            "& .MuiChip-label": { px: 0.75 },
                            minWidth: 42,
                          }}
                        />
                        <Typography
                          variant="body2"
                          fontWeight={600}
                          noWrap
                          sx={{ lineHeight: 1.3 }}
                        >
                          {doc.filename}
                        </Typography>
                      </Box>
                      {doc.error_message && doc.status === "failed" && (
                        <Typography
                          variant="caption"
                          color="error.main"
                          sx={{ display: "block", mt: 0.5, fontSize: "0.7rem" }}
                        >
                          {doc.error_message.length > 100
                            ? doc.error_message.slice(0, 100) + "\u2026"
                            : doc.error_message}
                        </Typography>
                      )}
                      {renderProgress(doc)}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {user?.role === "ADMIN" ? (
                        <Tooltip title="Click to change clearance">
                          <Chip
                            label={
                              CLEARANCE_SHORT[doc.clearance_level] ??
                              `L${doc.clearance_level}`
                            }
                            size="small"
                            clickable
                            onClick={() => {
                              setClearanceTarget(doc);
                              setNewClearance(doc.clearance_level);
                            }}
                            sx={{
                              bgcolor: CLEARANCE_COLORS[doc.clearance_level] ?? "#8b949e",
                              color: "#fff",
                              fontWeight: 700,
                              fontSize: "0.6875rem",
                              minWidth: 32,
                              "& .MuiChip-label": { px: 1 },
                              "&:hover": { opacity: 0.85 },
                            }}
                          />
                        </Tooltip>
                      ) : (
                        <Chip
                          label={
                            CLEARANCE_SHORT[doc.clearance_level] ??
                            `L${doc.clearance_level}`
                          }
                          size="small"
                          sx={{
                            bgcolor: CLEARANCE_COLORS[doc.clearance_level] ?? "#8b949e",
                            color: "#fff",
                            fontWeight: 700,
                            fontSize: "0.6875rem",
                            minWidth: 32,
                            "& .MuiChip-label": { px: 1 },
                          }}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <SicsStatusChip
                        variant={getStatusVariant(doc.status)}
                        label={DOCUMENT_STATUS[doc.status]?.label ?? doc.status}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {doc.chunk_count > 0 ? doc.chunk_count : "\u2014"}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Typography variant="body2">
                        {formatFileSize(doc.file_size)}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      <Typography variant="body2">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="View document">
                        <IconButton
                          size="small"
                          onClick={() => handleViewDocument(doc)}
                          sx={{ color: "text.secondary" }}
                          aria-label={`View ${doc.filename}`}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          onClick={() => setDeleteTarget(doc)}
                          sx={{
                            color: "error.main",
                            "&:hover": {
                              bgcolor: "rgba(248, 81, 73, 0.08)",
                            },
                          }}
                          aria-label={`Delete ${doc.filename}`}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={documents.length}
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

      {/* ── Document Detail Dialog ──────────────────────────────────── */}
      <Dialog
        open={Boolean(detailDoc)}
        onClose={() => { setDetailDoc(null); setChunks([]); }}
        maxWidth="md"
        fullWidth
      >
        {detailDoc && (
          <>
            <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <FolderOpenIcon color="primary" />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h6" fontWeight={700} noWrap>
                  {detailDoc.filename}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.25 }}>
                  <Chip
                    label={getExt(detailDoc.filename).toUpperCase()}
                    size="small"
                    sx={{
                      height: 18,
                      fontSize: "0.6rem",
                      fontWeight: 700,
                      bgcolor: EXTENSION_COLORS[getExt(detailDoc.filename)] ?? "#6b7280",
                      color: "#fff",
                      "& .MuiChip-label": { px: 0.5 },
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {formatFileSize(detailDoc.file_size)}
                  </Typography>
                </Box>
              </Box>
              <SicsStatusChip
                variant={getStatusVariant(detailDoc.status)}
                label={DOCUMENT_STATUS[detailDoc.status]?.label ?? detailDoc.status}
              />
            </DialogTitle>

            <DialogContent dividers>
              {/* Processing progress */}
              {detailDoc.status === "processing" && (
                <Box sx={{ mb: 3 }}>
                  {renderProgress(detailDoc)}
                </Box>
              )}

              {/* Error message */}
              {detailDoc.status === "failed" && detailDoc.error_message && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {detailDoc.error_message}
                </Alert>
              )}

              {/* Metadata grid */}
              <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 2, mb: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Clearance</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {CLEARANCE_SHORT[detailDoc.clearance_level] ?? `Level ${detailDoc.clearance_level}`}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Chunks</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {detailDoc.chunk_count}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Uploaded</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {new Date(detailDoc.created_at).toLocaleString()}
                  </Typography>
                </Box>
              </Box>

              {/* Chunks */}
              {detailDoc.status === "completed" && (
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                    Chunks ({chunks.length})
                  </Typography>
                  {chunksLoading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
                      <CircularProgress size={24} />
                    </Box>
                  ) : chunks.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>
                      No chunks found.
                    </Typography>
                  ) : (
                    <Box sx={{ maxHeight: 400, overflow: "auto" }}>
                      {chunks.map((chunk) => (
                        <Accordion key={chunk.id} disableGutters sx={{ mb: 0.5 }}>
                          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, width: "100%" }}>
                              <Chip
                                label={`#${chunk.chunk_index + 1}`}
                                size="small"
                                sx={{ minWidth: 36, fontWeight: 700, fontSize: "0.7rem" }}
                              />
                              <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{
                                  flex: 1,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {chunk.content.slice(0, 120)}{chunk.content.length > 120 ? "\u2026" : ""}
                              </Typography>
                              <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                                {chunk.char_count} chars
                              </Typography>
                            </Box>
                          </AccordionSummary>
                          <AccordionDetails>
                            <Paper variant="outlined" sx={{ p: 2, bgcolor: "grey.50" }}>
                              <Typography
                                variant="body2"
                                sx={{
                                  whiteSpace: "pre-wrap",
                                  wordBreak: "break-word",
                                  fontFamily: "monospace",
                                  fontSize: "0.8125rem",
                                  lineHeight: 1.6,
                                }}
                              >
                                {chunk.content}
                              </Typography>
                            </Paper>
                            <Box sx={{ display: "flex", gap: 2, mt: 1 }}>
                              <Typography variant="caption" color="text.secondary">
                                {chunk.char_count} characters
                              </Typography>
                              {chunk.token_count != null && (
                                <Typography variant="caption" color="text.secondary">
                                  ~{chunk.token_count} tokens
                                </Typography>
                              )}
                            </Box>
                          </AccordionDetails>
                        </Accordion>
                      ))}
                    </Box>
                  )}
                </Box>
              )}
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => { setDetailDoc(null); setChunks([]); }}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* ── Delete Confirmation Dialog ──────────────────────────────── */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete Document</DialogTitle>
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
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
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
            sx={{ minWidth: 96 }}
          >
            {deleting ? "Deleting\u2026" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Clearance Change Dialog ──────────────────────────────── */}
      <Dialog
        open={Boolean(clearanceTarget)}
        onClose={() => !clearanceLoading && setClearanceTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Change Clearance Level</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Change clearance for{" "}
            <Box
              component="span"
              sx={{ fontWeight: 600, color: "text.primary" }}
            >
              {clearanceTarget?.filename}
            </Box>
          </DialogContentText>

          {clearanceTarget && newClearance < clearanceTarget.clearance_level && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              <Typography variant="body2" fontWeight={600}>
                Downgrading clearance
              </Typography>
              <Typography variant="caption">
                This will make the document accessible to users with lower clearance levels.
                This action is logged for audit purposes.
              </Typography>
            </Alert>
          )}

          <FormControl fullWidth size="small">
            <InputLabel id="clearance-select-label">Clearance Level</InputLabel>
            <Select
              labelId="clearance-select-label"
              value={newClearance}
              label="Clearance Level"
              onChange={(e) => setNewClearance(Number(e.target.value))}
            >
              {[
                { value: 1, label: "L1 — Public" },
                { value: 2, label: "L2 — Internal" },
                { value: 3, label: "L3 — Confidential" },
                { value: 4, label: "L4 — Secret" },
              ]
                .filter((opt) => opt.value <= (user?.clearance_level ?? 1))
                .map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setClearanceTarget(null)}
            disabled={clearanceLoading}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleClearanceChange}
            disabled={clearanceLoading || !clearanceTarget || newClearance === clearanceTarget.clearance_level}
            startIcon={
              clearanceLoading ? (
                <CircularProgress size={16} color="inherit" />
              ) : undefined
            }
            sx={{ minWidth: 96 }}
          >
            {clearanceLoading ? "Updating\u2026" : "Update"}
          </Button>
        </DialogActions>
      </Dialog>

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
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </SicsPageContainer>
  );
}
