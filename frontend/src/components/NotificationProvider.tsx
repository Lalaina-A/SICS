import { Snackbar, Alert, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useNotificationStore } from "../store/notificationStore";

export default function NotificationProvider() {
  const notifications = useNotificationStore((s) => s.notifications);
  const dismiss = useNotificationStore((s) => s.dismiss);

  return (
    <>
      {notifications.map((n, idx) => (
        <Snackbar
          key={n.id}
          open
          autoHideDuration={5000}
          onClose={() => dismiss(n.id)}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          sx={{ mb: idx * 7 }}
        >
          <Alert
            severity={n.severity}
            variant="filled"
            onClose={() => dismiss(n.id)}
            action={
              <IconButton
                size="small"
                color="inherit"
                onClick={() => dismiss(n.id)}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            }
            sx={{ width: "100%" }}
          >
            {n.message}
          </Alert>
        </Snackbar>
      ))}
    </>
  );
}
