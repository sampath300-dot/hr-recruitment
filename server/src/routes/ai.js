import { Router } from "express";
import { AiNotConfiguredError, analyseJobDescription } from "../services/gemini.js";

const router = Router();

// POST /api/ai/job-analysis — extract requirements from a pasted description.
router.post("/job-analysis", async (req, res) => {
  const { description, model } = req.body ?? {};

  if (typeof description !== "string" || description.trim().length < 30) {
    return res.status(400).json({ error: "Paste a job description with at least 30 characters." });
  }
  if (description.length > 12000) {
    return res.status(400).json({ error: "Job description is too long (12,000 characters max)." });
  }

  const apiKey = req.header("x-gemini-api-key") || undefined;

  try {
    const analysis = await analyseJobDescription({ description, apiKey, model });
    res.json({ analysis });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return res.status(503).json({ error: error.message, code: "AI_NOT_CONFIGURED" });
    }
    console.error("[ai] job analysis failed:", error.message);
    res.status(502).json({ error: error.message });
  }
});

export default router;
