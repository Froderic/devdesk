import { useState } from "react";
import { Navigate } from "react-router";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const { user, login } = useAuth();

  if (user) return <Navigate to="/tickets" replace />;

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const slowTimer = setTimeout(() => setSlow(true), 3000);
    try {
      await login(email, password);
    } catch (err) {
      if (err instanceof TypeError) setError("Can't reach the server");
      else if (err instanceof ApiError && err.status >= 500)
        setError("The server is still waking up. Try again in a few seconds.");
      else if (err instanceof Error) setError(err.message);
      else setError("Something went wrong");
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        bgcolor: "grey.100",
      }}
    >
      <Paper sx={{ p: 4, width: 360 }} elevation={3}>
        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <Typography variant="h5">Sign in to DevDesk</Typography>
            {error && <Alert severity="error">{error}</Alert>}
            {slow && (
              <Alert severity="info">
                Waking up the free server. The first sign-in can take up to a
                minute.
              </Alert>
            )}
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
            />
            <Button
              type="submit"
              variant="contained"
              disabled={loading}
              fullWidth
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>
            <Typography variant="body2" color="text.secondary">
              Demo Account: dev@devdesk.dev or reporter@devdesk.dev <br />
              Password: password123
            </Typography>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
}
