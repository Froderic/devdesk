import { Navigate, Route, Routes } from 'react-router';
import LoginPage from './pages/LoginPage';
import TicketListPage from './pages/TicketListPage';
import RequireAuth from './components/RequireAuth';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/tickets" element={<RequireAuth><TicketListPage /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}