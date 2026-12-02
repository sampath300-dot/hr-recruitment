import { Router } from "express";
import { AiNotConfiguredError, screenResume } from "../services/gemini.js";
import { getJob } from "../services/jobsService.js";

const router = Router();

const MAX_RESUMES = 10;
const CONCURRENT_REQUESTS = 3;
const MIN_RESUME_CHARACTERS = 40;

function inBatches(items, size) {
  const batches = [];
  for (let index = 0; index < items.length; index += size) {
    batches.push(items.slice(index, index + size));
  }
  return batches;
}

// GET /api/screening/status — lets the client show whether AI is configured.
router.get("/status", (_req, res) => {
  res.json({
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    engine: "gemini",
    supportedFormats: ["pdf", "docx"],
    model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
    maxResumes: MAX_RESUMES,
    maxResumeCharacters: 18000,
  });
});

// POST /api/screening/analyse — scores browser-extracted resume text with Gemini.
router.post("/analyse", async (req, res) => {
  const { jobId, resumes, model } = req.body ?? {};

  if (typeof jobId !== "string" || !jobId.trim()) {
    return res.status(400).json({ error: "jobId is required" });
  }
  if (!Array.isArray(resumes) || resumes.length === 0) {
    return res
      .status(400)
      .json({ error: "resumes must be a non-empty array of { fileName, text } items" });
  }
  if (resumes.length > MAX_RESUMES) {
    return res
      .status(400)
      .json({ error: `Screen at most ${MAX_RESUMES} resumes at a time.` });
  }

  const prepared = [];

  for (const [index, resume] of resumes.entries()) {
    const fileName = typeof resume?.fileName === "string" ? resume.fileName.trim() : "";
    const text = typeof resume?.text === "string" ? resume.text.trim() : "";

    if (!fileName) {
      return res.status(400).json({ error: `Resume ${index + 1} needs a fileName.` });
    }
    if (text.length < MIN_RESUME_CHARACTERS) {
      return res
        .status(400)
        .json({ error: `Could not read any text from ${fileName}.` });
    }

    prepared.push({
      id: typeof resume?.id === "string" && resume.id ? resume.id : undefined,
      fileName,
      text,
    });
  }

  const job = await getJob(jobId);
  if (!job) {
    return res.status(404).json({ error: "That job no longer exists." });
  }

  const apiKey = req.header("x-gemini-api-key") || undefined;

  try {
    const results = [];

    for (const batch of inBatches(prepared, CONCURRENT_REQUESTS)) {
      const scored = await Promise.all(
        batch.map(async (resume) => {
          const analysis = await screenResume({
            resumeText: resume.text,
            fileName: resume.fileName,
            job,
            apiKey,
            model,
          });

          return {
            id: resume.id ?? crypto.randomUUID(),
            fileName: resume.fileName,
            jobId: job.id,
            ...analysis,
            status: "analysed",
          };
        }),
      );

      results.push(...scored);
    }

    results.sort((left, right) => right.matchScore - left.matchScore);

    res.json({
      results,
      engine: "gemini",
      model: results[0]?.model ?? process.env.GEMINI_MODEL ?? "gemini-2.0-flash",
    });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return res.status(503).json({ error: error.message, code: "AI_NOT_CONFIGURED" });
    }
    console.error("[screening] resume analysis failed:", error.message);
    res.status(502).json({ error: error.message });
  }
});

export default router;
