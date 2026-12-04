import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import { useAuth } from '../context/AuthContext';

export default function TicketListPage() {
    const { user, logout } = useAuth();

    return (
            <Stack spacing={2} sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ p: 4 }}>Tickets (coming soon)</Typography>
            <Typography>Signed in as {user?.email} ({user?.role})</Typography>
            <Button variant="outlined" onClick={logout} sx={{ alignSelf: 'flex-start' }}>
            Log out
            </Button>
            </Stack>
        );
}