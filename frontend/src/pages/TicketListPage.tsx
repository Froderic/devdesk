import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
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

export default function TicketListPage() {
  const { user, logout, authFetch } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(5);
  const [totalElements, setTotalElements] = useState(0);
  const [status, setStatus] = useState<TicketStatus | "">("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const navigate = useNavigate();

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
      <Stack
        direction="row"
        sx={{ justifyContent: "space-between", alignItems: "center" }}
      >
        <Typography variant="h4">Tickets</Typography>
        <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
          <Typography variant="body2">
            {user?.email} ({user?.role})
          </Typography>
          <Button variant="outlined" onClick={logout}>
            Log out
          </Button>
        </Stack>
      </Stack>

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
            setStatus(e.target.value as TicketStatus | "");
            setPage(0);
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
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={size}
            onRowsPerPageChange={(e) => {
              setSize(Number(e.target.value));
              setPage(0);
            }}
            rowsPerPageOptions={[5, 10, 20]}
          />
        </TableContainer>
      )}
      <CreateTicketDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={() => {
          setDialogOpen(false);
          setPage(0);
          setRefreshKey((k) => k + 1);
        }}
      />
    </Stack>
  );
}
