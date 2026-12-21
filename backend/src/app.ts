
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import healthRoutes from "./routes/health.routes";
import authRoutes from "./routes/auth.routes";
import savedPropertyRoutes from "./routes/saved-property.routes";
import propertyRoutes from "./routes/property.routes";
import agentRoutes from "./routes/agent.routes";
import publicRoutes from "./routes/public.routes";
import enquiryRoutes from "./routes/enquiry.routes";
import clientRoutes from "./routes/client.routes";
import inspectionRoutes from "./routes/inspection.routes";
import dealRoutes from "./routes/deal.routes";
import reviewRoutes from "./routes/review.routes";
import commissionRoutes from "./routes/commission.routes";
import adminRoutes from "./routes/admin.routes";
import verificationRoutes from "./routes/verification.routes";
import reportRoutes from "./routes/report.routes";
import contactRoutes from "./routes/contact.routes";
import supportRoutes from "./routes/support.routes";
import notificationRoutes from "./routes/notification.routes";
import rentalApplicationRoutes from "./routes/rental-application.routes";
import rentalRoutes from "./routes/rental.routes";
import paymentRoutes from "./routes/payment.routes";
import expenseRoutes from "./routes/expense.routes";
import propertyReviewRoutes from "./routes/property-review.routes";
import { errorHandler } from "./middleware/error-handler";
// import setupRoutes from "./routes/setup.routes";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the RentMe Osun API.",
  });
});

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/auth", authRoutes);
// app.use("/api/v1/setup", setupRoutes);
app.use("/api/v1/properties", propertyRoutes);
app.use("/api/v1/agents", agentRoutes);
app.use("/api/v1/public", publicRoutes);
app.use("/api/v1/saved-properties", savedPropertyRoutes);
app.use("/api/v1/enquiries", enquiryRoutes);
app.use("/api/v1/clients", clientRoutes);
app.use("/api/v1/inspections", inspectionRoutes);
app.use("/api/v1/deals", dealRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/commissions", commissionRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/verification", verificationRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/contact", contactRoutes);
app.use("/api/v1/support", supportRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/applications", rentalApplicationRoutes);
app.use("/api/v1/rentals", rentalRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/expenses", expenseRoutes);
app.use("/api/v1/property-reviews", propertyReviewRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

app.use(errorHandler);

export default app;
