export const roleLabels = {
  admin: "Admin",
  staff: "Staff"
};

export const navItems = [
  { to: "/", label: "Dashboard", khmerLabel: "ផ្ទាំងគ្រប់គ្រង", roles: ["admin", "staff"] },
  { to: "/rooms", label: "Rooms", khmerLabel: "បន្ទប់", roles: ["admin", "staff"] },
  { to: "/tenants", label: "Tenants", khmerLabel: "អ្នកជួល", roles: ["admin", "staff"] },
  { to: "/contracts", label: "Contracts", khmerLabel: "កិច្ចសន្យា", roles: ["admin", "staff"] },
  { to: "/utilities", label: "Utilities", khmerLabel: "កំណត់ត្រាទឹកភ្លើង", roles: ["admin", "staff"] },
  { to: "/invoices", label: "Invoices", khmerLabel: "វិក្កយបត្រ", roles: ["admin", "staff"] },
  { to: "/payments", label: "Payments", khmerLabel: "ការទូទាត់", roles: ["admin", "staff"] },
  { to: "/reports", label: "Reports", khmerLabel: "របាយការណ៍", roles: ["admin", "staff"] },
  { to: "/settings", label: "Settings", khmerLabel: "ការកំណត់", roles: ["admin"] },
  { to: "/users", label: "Users", khmerLabel: "អ្នកប្រើប្រាស់", roles: ["admin"] }
];

export const roomStatuses = ["available", "occupied", "reserved", "maintenance"];
export const contractStatuses = ["active", "expired", "terminated", "pending"];
export const invoiceStatuses = ["unpaid", "partial", "paid", "cancelled"];
export const paymentMethods = ["cash", "bank_transfer", "qr"];
