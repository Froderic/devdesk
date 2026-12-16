import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Autocomplete from "@mui/material/Autocomplete";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Priority, Ticket, TicketStatus } from "../types/ticket";
import type { User } from "../types/user";

type Props = {
  open: boolean;
  ticket: Ticket;
  onClose: () => void;
  onSaved: (updated: Ticket) => void;
  onReload: () => void;
};

const STATUSES: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "IN_REVIEW",
  "RESOLVED",
  "CLOSED",
];
const PRIORITIES: Priority[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export default function EditTicketDialog({
  open,
  ticket,
  onClose,
  onSaved,
  onReload,
}: Props) {
  const { authFetch } = useAuth();
  const [title, setTitle] = useState(ticket.title);
  const [description, setDescription] = useState(ticket.description ?? "");
  const [priority, setPriority] = useState<Priority>(ticket.priority);
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [assigneeId, setAssigneeId] = useState<number | null>(
    ticket.assigneeId,
  );

  useEffect(() => {
    if (!open) return;
    let ignore = false;
    authFetch<User[]>("/api/users")
      .then((result) => {
        if (!ignore) setUsers(result);
      })
      .catch(() => {
        if (!ignore) setUsers([]);
      });
    return () => {
      ignore = true;
    };
  }, [open, authFetch]);

  const selectedAssignee = users.find((u) => u.id === assigneeId) ?? null;

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setConflict(false);

    const changes: Record<string, unknown> = { version: ticket.version };
    if (title !== ticket.title) changes.title = title;
    if (description !== (ticket.description ?? ""))
      changes.description = description;
    if (priority !== ticket.priority) changes.priority = priority;
    if (status !== ticket.status) changes.status = status;
    if (assigneeId !== ticket.assigneeId) changes.assigneeId = assigneeId;

    try {
      const updated = await authFetch<Ticket>(`/api/tickets/${ticket.id}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      });
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setConflict(true);
      else if (err instanceof TypeError) setError("Can't reach the server");
      else if (err instanceof Error) setError(err.message);
      else setError("Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Edit ticket #{ticket.id}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {conflict && (
              <Alert
                severity="warning"
                action={
                  <Button color="inherit" size="small" onClick={onReload}>
                    Reload latest
                  </Button>
                }
              >
                Someone else changed this ticket while you were editing. Reload
                to see their changes, then re-apply yours.
              </Alert>
            )}
            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              multiline
              rows={3}
              fullWidth
            />
            <TextField
              select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              fullWidth
            >
              {PRIORITIES.map((p) => (
                <MenuItem key={p} value={p}>
                  {p}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TicketStatus)}
              fullWidth
              helperText="Allowed transitions are enforced by the server"
            >
              {STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ))}
            </TextField>
            <Autocomplete
              options={users}
              value={selectedAssignee}
              onChange={(_, u) => {
                if (u) setAssigneeId(u.id);
              }}
              getOptionLabel={(u) => `${u.name} (${u.email})`}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Assignee"
                  placeholder="Type a name…"
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
