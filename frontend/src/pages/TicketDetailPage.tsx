import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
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
import EditTicketDialog from "../components/EditTicketDialog";
import { can } from "../utils/permissions";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";

export default function TicketDetailPage() {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { id } = useParams();
  const { user, authFetch } = useAuth();
  const navigate = useNavigate();

  const [editOpen, setEditOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const location = useLocation();
  function goBack() {
    // "default" = this was the first page loaded (opened from a link), so there's nothing to go back to
    if (location.key !== "default") navigate(-1);
    else navigate("/tickets");
  }

  useEffect(() => {
    let ignore = false; // set to true if this page goes away before the answer arrives

    async function load() {
      setError(null);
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
  }, [id, authFetch, refreshKey]);

  async function handleDelete(ticket: Ticket) {
    setDeleting(true);
    setError(null);
    try {
      await authFetch<void>(`/api/tickets/${ticket.id}`, { method: "DELETE" });
      navigate("/tickets");
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof TypeError) setError("Can't reach the server");
      else if (err instanceof Error) setError(err.message);
      else setError("Something went wrong");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack spacing={3} sx={{ p: 4 }}>
      <Stack direction="row" sx={{ justifyContent: "space-between" }}>
        <Button onClick={goBack}>← Back to tickets</Button>
        <Stack direction="row" spacing={1}>
          {ticket && can.editTicket(user?.role) && (
            <Button variant="contained" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          )}
          {ticket && can.deleteTicket(user?.role) && (
            <Button
              color="error"
              variant="outlined"
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </Button>
          )}
        </Stack>
      </Stack>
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

      {ticket && (
        <EditTicketDialog
          key={ticket.version}
          open={editOpen}
          ticket={ticket}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setTicket(updated);
            setEditOpen(false);
            setRefreshKey((k) => k + 1); // reload history: the change is now in the audit log
          }}
          onReload={() => setRefreshKey((k) => k + 1)}
        />
      )}

      {ticket && (
        <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
          <DialogTitle>Delete ticket #{ticket.id}?</DialogTitle>
          <DialogContent>
            <DialogContentText>
              This permanently deletes the ticket and its history.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            {/* Cancel button, and a red Delete button that calls handleDelete, disabled while deleting */}
            <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
            {!deleting && (
              <Button onClick={() => handleDelete(ticket)}>Delete</Button>
            )}
          </DialogActions>
        </Dialog>
      )}
    </Stack>
  );
}
