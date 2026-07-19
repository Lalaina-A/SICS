import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import ChatIcon from "@mui/icons-material/Chat";
import FolderIcon from "@mui/icons-material/Folder";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import { SicsPageContainer } from "../components/sics";

const quickActions = [
  {
    title: "Ask Assistant",
    description: "Query your documents with RAG",
    icon: <SmartToyIcon sx={{ fontSize: 32 }} />,
    color: "primary.main",
    path: "/rag",
  },
  {
    title: "Team Chat",
    description: "Collaborate with your channels",
    icon: <ChatIcon sx={{ fontSize: 32 }} />,
    color: "secondary.main",
    path: "/chat",
  },
  {
    title: "My Documents",
    description: "Upload or manage files",
    icon: <FolderIcon sx={{ fontSize: 32 }} />,
    color: "info.main",
    path: "/manage-documents",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();

  return (
    <SicsPageContainer paddingY={4}>
      <Box>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Welcome Back
        </Typography>
        <Typography variant="body1" color="text.secondary">
          What would you like to do today?
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {quickActions.map((action) => (
          <Grid item xs={12} md={4} key={action.title}>
            <Card
              onClick={() => navigate(action.path)}
              sx={{
                cursor: "pointer",
                transition: "all 0.2s cubic-bezier(0.2, 0, 0, 1)",
                "&:hover": {
                  transform: "translateY(-4px)",
                  boxShadow: (theme) => {
                    const c = (theme.palette as any)[action.color.replace("theme.palette.", "").replace(".main", "")] ?? theme.palette.primary.main;
                    return theme.palette.mode === "dark"
                      ? `0 8px 24px ${c}22`
                      : `0 8px 24px ${c}33`;
                  },
                  borderColor: action.color,
                },
              }}
            >
              <CardContent
                sx={{
                  p: 3,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 2,
                }}
              >
                <Box
                  sx={{
                    bgcolor: (theme) => {
                      const key = action.color.replace("theme.palette.", "").replace(".main", "");
                      const c = (theme.palette as any)[key] ?? action.color;
                      return `${c}12`;
                    },
                    color: action.color,
                    p: 1.75,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {action.icon}
                </Box>
                <Box>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {action.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {action.description}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </SicsPageContainer>
  );
}
