import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { connectDatabase, databaseStatus } from "./db.js";
import aiRouter from "./routes/ai.js";
import candidatesRouter from "./routes/candidates.js";
import jobsRouter from "./routes/jobs.js";
import screeningRouter from "./routes/screening.js";

const app = express();
const port = Number(process.env.PORT) || 4000;
const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:3001";

app.use(cors({ origin: clientOrigin }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    database: databaseStatus(),
    jobStorage: mongoose.connection.readyState === 1 ? "mongodb" : "memory",
    candidateStorage: mongoose.connection.readyState === 1 ? "mongodb" : "memory",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/jobs", jobsRouter);
app.use("/api/candidates", candidatesRouter);
app.use("/api/screening", screeningRouter);
app.use("/api/ai", aiRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((error, _req, res, _next) => {
  console.error("[api]", error);
  if (error?.name === "ValidationError") {
    const first = Object.values(error.errors ?? {})[0];
    return res.status(400).json({ error: first?.message ?? "Validation failed" });
  }
  res.status(500).json({ error: "Something went wrong" });
});

const databaseConnected = await connectDatabase();

app.listen(port, () => {
  console.log(`[api] Hirely API listening on http://localhost:${port}`);
  if (!databaseConnected) {
    console.log("[api] Running with sample data (no MongoDB connection).");
  }
});
