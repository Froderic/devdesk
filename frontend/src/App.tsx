import { Navigate, Route, Routes } from "react-router";
import { lazy, Suspense } from "react";
import LoginPage from "./pages/LoginPage";
import TicketListPage from "./pages/TicketListPage";
import RequireAuth from "./components/RequireAuth";
import TicketDetailPage from "./pages/TicketDetailPage";
import AppLayout from "./components/AppLayout";
import LinearProgress from "@mui/material/LinearProgress";

export default function App() {
  const DashboardPage = lazy(() => import("./pages/DashboardPage"));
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
        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<LinearProgress />}>
              <DashboardPage />
            </Suspense>
          }
        />
        <Route path="/tickets" element={<TicketListPage />} />
        <Route path="/tickets/:id" element={<TicketDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
