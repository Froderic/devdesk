import { Navigate, Route, Routes } from 'react-router';
import LoginPage from './pages/LoginPage';
import TicketListPage from './pages/TicketListPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/tickets" element={<TicketListPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}