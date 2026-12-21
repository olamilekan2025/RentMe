
import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

router.get("/", (_req, res) => {
  const databaseStates = [
    "disconnected",
    "connected",
    "connecting",
    "disconnecting",
  ];

  const databaseState =
    databaseStates[mongoose.connection.readyState] ?? "unknown";

  res.status(200).json({
    success: true,
    message: "RentMe Osun API is running.",
    data: {
      status: "healthy",
      database: databaseState,
      environment: process.env.NODE_ENV ?? "development",
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
