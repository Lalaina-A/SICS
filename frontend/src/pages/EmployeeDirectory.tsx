import {
  Box,
  Typography,
  Paper,
  Avatar,
  Grid,
  TextField,
  InputAdornment,
  Button,
} from "@mui/material";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SearchIcon from "@mui/icons-material/Search";
import api from "../api/client";
import {
  SicsPageContainer,
  SicsSectionHeader,
  SicsLoadingState,
  SicsEmptyState,
} from "../components/sics";
import {
  getRoleColor,
  getRoleBg,
  getStatusColor,
  CLEARANCE_COLORS,
} from "../theme/colors";

interface Employee {
  id: string;
  username: string;
  email: string;
  role: string;
  clearance_level: number;
  status: "ONLINE" | "OFFLINE" | "AWAY";
  avatar_url: string | null;
  employee_profile?: {
    employee_id: string;
    first_name: string;
    last_name: string;
    display_name?: string | null;
    job_title?: string | null;
    department?: string | null;
    team?: string | null;
    office_location?: string | null;
  } | null;
}

export default function EmployeeDirectory() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const fetchEmployees = () => {
    setLoading(true);
    setError(null);
    api
      .get<Employee[]>("/auth/users")
      .then((res) => {
        const usersData = (res.data as any)?.data ?? res.data;
        setEmployees(Array.isArray(usersData) ? usersData : []);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load employees. Please try again.");
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const getEmployeeName = (emp: Employee) => {
    const profile = emp.employee_profile;
    return (
      profile?.display_name?.trim() ||
      [profile?.first_name, profile?.last_name]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      emp.username
    );
  };

  const filteredEmployees = employees.filter((emp) => {
    const profile = emp.employee_profile;
    const haystack = [
      getEmployeeName(emp),
      emp.username,
      emp.email,
      emp.role,
      profile?.employee_id,
      profile?.job_title,
      profile?.department,
      profile?.team,
      profile?.office_location,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(searchQuery.toLowerCase());
  });

  return (
    <SicsPageContainer paddingY={2}>
      <SicsSectionHeader
        title="Employee Directory"
        action={
          <TextField
            placeholder="Search employees..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            size="small"
            sx={{ minWidth: 280 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        }
      />

      {loading ? (
        <SicsLoadingState />
      ) : error ? (
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
            py: 6,
          }}
        >
          <Typography variant="h6" color="error" sx={{ textAlign: "center" }}>
            {error}
          </Typography>
          <Button variant="outlined" onClick={fetchEmployees}>
            Retry
          </Button>
        </Box>
      ) : (
        <Box sx={{ flex: 1, overflowY: "auto" }}>
          <Grid container spacing={3}>
            {filteredEmployees.map((emp) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={emp.id}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    borderRadius: 2,
                    border: 1,
                    borderColor: "divider",
                    transition: "all 0.2s ease",
                    cursor: "pointer",
                    "&:hover": {
                      transform: "translateY(-4px)",
                      boxShadow: (theme) =>
                        theme.palette.mode === "dark"
                          ? "0 8px 24px rgba(0,0,0,0.4)"
                          : "0 8px 24px rgba(0,0,0,0.08)",
                      borderColor: "primary.main",
                    },
                  }}
                  onClick={() => navigate(`/profile/${emp.id}`)}
                >
                  <Box sx={{ position: "relative", mb: 2 }}>
                    <Avatar
                      src={emp.avatar_url ?? undefined}
                      sx={{
                        width: 64,
                        height: 64,
                        bgcolor: getRoleColor(emp.role),
                        fontSize: 24,
                        fontWeight: 700,
                      }}
                    >
                      {!emp.avatar_url &&
                        getEmployeeName(emp).charAt(0).toUpperCase()}
                    </Avatar>
                    <Box
                      sx={{
                        position: "absolute",
                        bottom: 2,
                        right: 2,
                        width: 14,
                        height: 14,
                        borderRadius: "50%",
                        bgcolor: getStatusColor(emp.status),
                        border: 2,
                        borderColor: "background.paper",
                      }}
                    />
                  </Box>

                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, mb: 0.5, textAlign: "center" }}
                  >
                    {getEmployeeName(emp)}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1, textAlign: "center", minHeight: 22 }}
                  >
                    {emp.employee_profile?.job_title ||
                      emp.employee_profile?.department ||
                      emp.email}
                  </Typography>

                  <Box
                    sx={{
                      display: "flex",
                      gap: 1,
                      flexWrap: "wrap",
                      justifyContent: "center",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        px: 1.5,
                        py: 0.5,
                        borderRadius: "100px",
                        bgcolor: getRoleBg(emp.role),
                        color: getRoleColor(emp.role),
                        fontSize: "0.6875rem",
                        fontWeight: 700,
                      }}
                    >
                      {emp.role}
                    </Box>
                    <Box
                      sx={{
                        px: 1.5,
                        py: 0.5,
                        borderRadius: "100px",
                        bgcolor: `${CLEARANCE_COLORS[emp.clearance_level] ?? "#8b949e"}15`,
                        color: CLEARANCE_COLORS[emp.clearance_level] ?? "#8b949e",
                        fontSize: "0.6875rem",
                        fontWeight: 700,
                      }}
                    >
                      L{emp.clearance_level}
                    </Box>
                  </Box>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mb: 2, textAlign: "center" }}
                  >
                    {[
                      emp.employee_profile?.employee_id,
                      emp.employee_profile?.department,
                    ]
                      .filter(Boolean)
                      .join(" | ") || emp.email}
                  </Typography>

                  <Button
                    variant="outlined"
                    size="small"
                    fullWidth
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/profile/${emp.id}`);
                    }}
                    sx={{ py: 0.75 }}
                  >
                    View Profile
                  </Button>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {filteredEmployees.length === 0 && !loading && (
            <SicsEmptyState
              icon={<SearchIcon />}
              title="No employees found"
              description="Try adjusting your search query."
            />
          )}
        </Box>
      )}
    </SicsPageContainer>
  );
}
