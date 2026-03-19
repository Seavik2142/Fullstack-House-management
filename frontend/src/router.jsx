import { createBrowserRouter } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import RoomsPage from "./pages/RoomsPage.jsx";
import RoomFormPage from "./pages/RoomFormPage.jsx";
import TenantsPage from "./pages/TenantsPage.jsx";
import TenantFormPage from "./pages/TenantFormPage.jsx";
import ContractsPage from "./pages/ContractsPage.jsx";
import ContractFormPage from "./pages/ContractFormPage.jsx";
import UtilityReadingsPage from "./pages/UtilityReadingsPage.jsx";
import InvoiceListPage from "./pages/InvoiceListPage.jsx";
import InvoiceDetailPage from "./pages/InvoiceDetailPage.jsx";
import PaymentPage from "./pages/PaymentPage.jsx";
import ReportsPage from "./pages/ReportsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import UsersPage from "./pages/UsersPage.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "rooms", element: <RoomsPage /> },
      { path: "rooms/new", element: <ProtectedRoute roles={["admin"]}><RoomFormPage /></ProtectedRoute> },
      { path: "rooms/:id/edit", element: <ProtectedRoute roles={["admin"]}><RoomFormPage /></ProtectedRoute> },
      { path: "tenants", element: <TenantsPage /> },
      { path: "tenants/new", element: <TenantFormPage /> },
      { path: "tenants/:id/edit", element: <TenantFormPage /> },
      { path: "contracts", element: <ContractsPage /> },
      { path: "contracts/new", element: <ProtectedRoute roles={["admin"]}><ContractFormPage /></ProtectedRoute> },
      { path: "contracts/:id/edit", element: <ProtectedRoute roles={["admin"]}><ContractFormPage /></ProtectedRoute> },
      { path: "utilities", element: <UtilityReadingsPage /> },
      { path: "invoices", element: <InvoiceListPage /> },
      { path: "invoices/:id", element: <InvoiceDetailPage /> },
      { path: "invoices/:id/print", element: <InvoiceDetailPage /> },
      { path: "payments", element: <PaymentPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "settings", element: <ProtectedRoute roles={["admin"]}><SettingsPage /></ProtectedRoute> },
      { path: "users", element: <ProtectedRoute roles={["admin"]}><UsersPage /></ProtectedRoute> }
    ]
  }
]);
