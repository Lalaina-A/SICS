import {
  Container,
  Paper,
  Box,
  Button,
  Typography,
  Stack,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import { useState, useRef } from "react";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import api from "../api/client";
import { useAuthStore } from "../store/authStore";

interface UploadedFile {
  name: string;
  size: number;
  status: "success" | "uploading" | "error";
  message?: string;
}

const DocumentUpload = () => {
  const { user } = useAuthStore();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [clearanceLevel, setClearanceLevel] = useState<number>(
    user?.clearance_level ?? 1,
  );
  const inputRef = useRef<HTMLInputElement>(null);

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
    setLoading(true);

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const uploadedFile: UploadedFile = {
        name: file.name,
        size: file.size,
        status: "uploading",
      };
      setFiles((prev) => [...prev, uploadedFile]);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("clearance_level", String(clearanceLevel));
        await api.post("/rag/documents/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        setFiles((prev) =>
          prev.map((f) =>
            f.name === file.name
              ? { ...f, status: "success", message: "Uploaded successfully" }
              : f,
          ),
        );
      } catch (error: any) {
        setFiles((prev) =>
          prev.map((f) =>
            f.name === file.name
              ? {
                  ...f,
                  status: "error",
                  message: error.response?.data?.detail || "Upload failed",
                }
              : f,
          ),
        );
      }
    }

    setLoading(false);
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1">
          <FileUploadIcon sx={{ mr: 1, verticalAlign: "middle" }} />
          Document Upload
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Upload documents to expand your knowledge base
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
        elevation={2}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        sx={{
          p: 4,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 1,
          cursor: "pointer",
          backgroundColor: dragActive ? "action.hover" : "grey.50",
          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          border: dragActive ? "2px dashed primary.main" : "2px dashed grey.400",
          borderRadius: 2,
          mb: 2,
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
        <CloudUploadIcon sx={{ fontSize: 48, color: "primary.main" }} />
        <Typography variant="h6">
          {dragActive ? "Drop files here" : "Drag and drop files here"}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          or click to select files
        </Typography>
        <Typography variant="caption" color="text.disabled">
          Supported formats: PDF, DOCX, XLSX, TXT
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

      {files.length > 0 && (
        <Paper elevation={1} sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Upload History
          </Typography>
          <Stack spacing={1}>
            {files.map((file, index) => (
              <Box
                key={index}
                sx={{
                  p: 1.5,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  backgroundColor:
                    file.status === "success"
                      ? "#e8f5e9"
                      : file.status === "error"
                        ? "#ffebee"
                        : "#f5f5f5",
                  borderRadius: 1,
                }}
              >
                <Box>
                  <Typography variant="body2" fontWeight="500">
                    {file.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </Typography>
                </Box>
                <Box sx={{ textAlign: "right" }}>
                  {file.status === "uploading" ? (
                    <LinearProgress sx={{ width: 100 }} />
                  ) : (
                    <Typography
                      variant="caption"
                      sx={{
                        color:
                          file.status === "success"
                            ? "#2e7d32"
                            : file.status === "error"
                              ? "#c62828"
                              : "#666",
                      }}
                    >
                      {file.message || file.status}
                    </Typography>
                  )}
                </Box>
              </Box>
            ))}
          </Stack>
        </Paper>
      )}
    </Container>
  );
};

export default DocumentUpload;
