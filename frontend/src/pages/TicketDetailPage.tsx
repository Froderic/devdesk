import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useAuth } from "../context/AuthContext";
import type { Ticket, AuditLog } from "../types/ticket";
import { statusColor } from "../utils/status";

export default function TicketDetailPage() {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { id } = useParams();
  const { authFetch } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false; // set to true if this page goes away before the answer arrives

    async function load() {
      try {
        const pageTicket = await authFetch<Ticket>(`/api/tickets/${id}`);
        const pageAuditLog = await authFetch<AuditLog[]>(
          `/api/tickets/${id}/audit-logs`,
        );
        if (!ignore) {
          setTicket(pageTicket);
          setLogs(pageAuditLog);
        }
      } catch (err) {
        if (ignore) return;
        if (err instanceof TypeError) setError("Can't reach the server");
        else if (err instanceof Error) setError(err.message);
        else setError("Something went wrong");
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    }; // cleanup: runs when the page goes away
  }, [id, authFetch]);

  return (
    <Stack spacing={3} sx={{ p: 4 }}>
      <Button
        onClick={() => navigate("/tickets")}
        sx={{ alignSelf: "flex-start" }}
      >
        ← Back to tickets
      </Button>

      {loading && <CircularProgress />}
      {error && <Alert severity="error">{error}</Alert>}

      {ticket && (
        <>
          <Stack
            direction="row"
            sx={{ justifyContent: "space-between", alignItems: "center" }}
          >
            <Typography variant="h4">
              #{ticket.id} {ticket.title}
            </Typography>

            <Stack direction="row" spacing={1}>
              <Chip label={ticket.status} color={statusColor(ticket.status)} />
              <Chip label={ticket.priority} variant="outlined" />
            </Stack>
          </Stack>
          <Paper sx={{ p: 3 }}>
            <Typography>Project: {ticket.projectName}</Typography>
            <Typography>Reporter: {ticket.reporterName}</Typography>
            <Typography>
              Assignee: {ticket.assigneeName ?? "Unassigned"}
            </Typography>
            <Typography>
              Created: {new Date(ticket.createdAt).toLocaleString()}
            </Typography>
            <Typography>
              Updated: {new Date(ticket.updatedAt).toLocaleString()}
            </Typography>
          </Paper>

          <Typography>{ticket.description}</Typography>

          <Typography variant="h6">History</Typography>
          {logs.length === 0 ? (
            <Typography color="text.secondary">No changes yet.</Typography>
          ) : (
            logs.map((log) => (
              <Typography key={log.id} variant="body2">
                {log.fieldChanged}: {log.oldValue} → {log.newValue} by{" "}
                {log.changedByName}
                {" · "}
                {new Date(log.changedAt).toLocaleString()}
              </Typography>
            ))
          )}
        </>
      )}
    </Stack>
  );
}
