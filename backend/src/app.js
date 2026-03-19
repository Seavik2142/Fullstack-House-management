import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { authenticate, authorize } from "./middleware/authMiddleware.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { requestLogger } from "./middleware/requestLogger.js";
import authRoutes from "./modules/auth/auth.routes.js";
import contractRoutes from "./modules/contracts/contracts.routes.js";
import invoiceRoutes from "./modules/invoices/invoices.routes.js";
import paymentRoutes from "./modules/payments/payments.routes.js";
import reportRoutes from "./modules/reports/reports.routes.js";
import roomRoutes from "./modules/rooms/rooms.routes.js";
import settingsRoutes from "./modules/settings/settings.routes.js";
import tenantRoutes from "./modules/tenants/tenants.routes.js";
import userRoutes from "./modules/users/users.routes.js";
import utilityRoutes from "./modules/utilities/utilities.routes.js";

const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true
  })
);
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "API is running",
    data: {
      status: "ok",
      environment: env.nodeEnv
    }
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", authenticate, authorize("admin"), userRoutes);
app.use("/api/rooms", authenticate, roomRoutes);
app.use("/api/tenants", authenticate, tenantRoutes);
app.use("/api/contracts", authenticate, contractRoutes);
app.use("/api/utilities", authenticate, utilityRoutes);
app.use("/api/invoices", authenticate, invoiceRoutes);
app.use("/api/payments", authenticate, paymentRoutes);
app.use("/api/reports", authenticate, reportRoutes);
app.use("/api/settings", authenticate, settingsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
