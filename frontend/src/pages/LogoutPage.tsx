import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import { useAuthStore } from "../store/authStore";

export default function LogoutPage() {
  const { logout } = useAuthStore();

  useEffect(() => {
    logout();
  }, [logout]);

  return (
    <>
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
      <Navigate to="/login" replace />
    </>
  );
}
