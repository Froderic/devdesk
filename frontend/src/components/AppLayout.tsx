import { NavLink, Outlet } from "react-router";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { useAuth } from "../context/AuthContext";

const navButtonSx = {
  color: "inherit",
  "&.active": { bgcolor: "action.selected" },
};

export default function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ mr: 4 }}>
            DevDesk
          </Typography>

          <Stack direction="row" spacing={1}>
            {/* component={NavLink}: an MUI Button that behaves like a NavLink */}
            <Button component={NavLink} to="/tickets" sx={navButtonSx}>
              Tickets
            </Button>
            <Button component={NavLink} to="/dashboard" sx={navButtonSx}>
              Dashboard
            </Button>
          </Stack>

          {/* Empty spacer: takes up all leftover width, pushing what follows to the right */}
          <Box sx={{ flexGrow: 1 }} />

          <Typography variant="body2" sx={{ mr: 2 }}>
            {user?.email} ({user?.role})
          </Typography>
          <Button color="inherit" variant="outlined" onClick={logout}>
            Log out
          </Button>
        </Toolbar>
      </AppBar>

      {/* The current page renders here */}
      <Outlet />
    </>
  );
}
