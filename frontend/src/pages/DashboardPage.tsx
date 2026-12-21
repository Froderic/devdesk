import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { BarChart } from "@mui/x-charts/BarChart";
import { useAuth } from "../context/AuthContext";
import { type Page, type Project, type ProjectStats } from "../types/ticket";
import { Chip } from "@mui/material";
import { statusColor } from "../utils/status";

export default function DashboardPage() {
  const { authFetch } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number | "">("");
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Effect 1: Initial load, pre-select first project
  useEffect(() => {
    let ignore = false;
    authFetch<Page<Project>>("/api/projects?page=0&size=100")
      .then((result) => {
        if (ignore) return;
        setProjects(result.content);
        if (result.content.length > 0) {
          setProjectId((prev) => (prev === "" ? result.content[0].id : prev));
        }
      })
      .catch((err) => {
        if (!ignore)
          setError(err instanceof Error ? err.message : "Something went wrong");
      });
    return () => {
      ignore = true;
    };
  }, [authFetch]);

  // Effect 2: Project change
  useEffect(() => {
    if (projectId === "") return;
    let ignore = false;
    setLoading(true);
    setError(null);
    authFetch<ProjectStats>(`/api/projects/${projectId}/stats`)
      .then((result) => {
        if (!ignore) setStats(result);
      })
      .catch((err) => {
        if (!ignore)
          setError(err instanceof Error ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [projectId, authFetch]);

  return (
    <Stack spacing={3} sx={{ p: 4 }}>
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center" }}
      >
        <Typography variant="h4">Dashboard</Typography>
        <TextField
          select
          label="Project"
          size="small"
          sx={{ width: 240 }}
          value={projectId}
          onChange={(e) => setProjectId(Number(e.target.value))}
        >
          {projects.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {p.name}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {loading && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}

      {stats && (
        <>
          <Stack
            direction="row"
            spacing={2}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            <Paper sx={{ p: 2, minWidth: 120 }}>
              <Typography variant="caption" color="text.secondary">
                Total
              </Typography>
              <Typography variant="h4">{stats.total}</Typography>
            </Paper>

            {stats.byStatus.map(({ status, count }) => (
              <Paper key={status} sx={{ p: 2, minWidth: 120 }}>
                <Chip label={status} color={statusColor(status)} size="small" />
                <Typography variant="h4">{count}</Typography>
              </Paper>
            ))}
          </Stack>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Tickets by status
            </Typography>
            <BarChart
              height={300}
              xAxis={[
                {
                  scaleType: "band",
                  data: stats.byStatus.map((s) => s.status),
                },
              ]}
              yAxis={[{ tickMinStep: 1 }]}
              series={[
                { data: stats.byStatus.map((s) => s.count), label: "Tickets" },
              ]}
            />
          </Paper>
        </>
      )}
    </Stack>
  );
}
