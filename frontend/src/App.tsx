import { Navigate, Route, Routes } from "react-router";
import LoginPage from "./pages/LoginPage";
import TicketListPage from "./pages/TicketListPage";
import RequireAuth from "./components/RequireAuth";
import TicketDetailPage from "./pages/TicketDetailPage";
import DashboardPage from "./pages/DashboardPage";
import AppLayout from "./components/AppLayout";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/tickets" element={<TicketListPage />} />
        <Route path="/tickets/:id" element={<TicketDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
