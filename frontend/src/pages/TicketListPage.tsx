import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import Typography from "@mui/material/Typography";
import MenuItem from "@mui/material/MenuItem";
import { useAuth } from "../context/AuthContext";
import type { Page, Ticket, TicketStatus } from "../types/ticket";
import { statusColor } from "../utils/status";
import TextField from "@mui/material/TextField";
import CreateTicketDialog from "../components/CreateTicketDialog.tsx";
import { useNavigate, useSearchParams } from "react-router";
import { TICKET_STATUSES } from "../types/ticket";

export default function TicketListPage() {
  const { authFetch } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalElements, setTotalElements] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  // Read from the URL, falling back to defaults for missing or invalid values
  const page = Math.max(0, Number(searchParams.get("page")) || 0);
  const sizeParam = Number(searchParams.get("size"));
  const size = [5, 10, 20].includes(sizeParam) ? sizeParam : 5;
  const statusParam = searchParams.get("status");
  const status: TicketStatus | "" = TICKET_STATUSES.includes(
    statusParam as TicketStatus,
  )
    ? (statusParam as TicketStatus)
    : "";

  // Write changes to the URL; an empty value removes that parameter
  function updateParams(changes: Record<string, string | number>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === "") next.delete(key);
      else next.set(key, String(value));
    }
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    let ignore = false; // set to true if this page goes away before the answer arrives

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          size: String(size),
        });
        if (status) params.set("status", status);
        const result = await authFetch<Page<Ticket>>(`/api/tickets?${params}`);
        if (!ignore) {
          setTickets(result.content);
          setTotalElements(result.totalElements);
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
  }, [authFetch, page, size, status, refreshKey]);

  return (
    <Stack spacing={3} sx={{ p: 4 }}>
      <Typography variant="h4">Tickets</Typography>

      <Stack
        direction="row"
        spacing={2}
        sx={{ justifyContent: "space-between", alignItems: "center" }}
      >
        <TextField
          select
          label="Status"
          value={status}
          size="small"
          sx={{ width: 200 }}
          onChange={(e) => {
            updateParams({ status: e.target.value, page: 0 });
          }}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="OPEN">Open</MenuItem>
          <MenuItem value="IN_PROGRESS">In Progress</MenuItem>
          <MenuItem value="IN_REVIEW">In Review</MenuItem>
          <MenuItem value="RESOLVED">Resolved</MenuItem>
          <MenuItem value="CLOSED">Closed</MenuItem>
        </TextField>
        <Button variant="contained" onClick={() => setDialogOpen(true)}>
          New ticket
        </Button>
      </Stack>
      {loading && <LinearProgress />}
      {error && <Alert severity="error">{error}</Alert>}

      {!error && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Assignee</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tickets.length === 0 && !loading ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Typography color="text.secondary">
                      No tickets match.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                tickets.map((ticket) => (
                  <TableRow
                    key={ticket.id}
                    hover
                    onClick={() => navigate(`/tickets/${ticket.id}`)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell>#{ticket.id}</TableCell>
                    <TableCell>{ticket.title}</TableCell>
                    <TableCell>
                      <Chip
                        label={ticket.status}
                        color={statusColor(ticket.status)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{ticket.priority}</TableCell>
                    <TableCell>{ticket.assigneeName ?? "Unassigned"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination
            component="div"
            count={totalElements}
            page={page}
            onPageChange={(_, newPage) => updateParams({ page: newPage })}
            rowsPerPage={size}
            onRowsPerPageChange={(e) => {
              updateParams({ size: Number(e.target.value), page: 0 });
            }}
            rowsPerPageOptions={[5, 10, 20]}
          />
        </TableContainer>
      )}
      <CreateTicketDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={() => {
          updateParams({ page: 0 });
          setRefreshKey((k) => k + 1);
        }}
      />
    </Stack>
  );
}
