import { Router } from "express";
import {
  CANDIDATE_SOURCES,
  CANDIDATE_STAGES,
} from "../models/Candidate.js";
import {
  createCandidate,
  deleteCandidate,
  getCandidate,
  listCandidates,
  updateCandidate,
} from "../services/candidatesService.js";
import { getJob } from "../services/jobsService.js";

const router = Router();

const TEXT_LIMITS = {
  name: 120,
  email: 200,
  phone: 60,
  location: 120,
  education: 400,
  summary: 2000,
  resumeFileName: 200,
};

const REQUIRED_FIELDS = ["name", "email", "jobId"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(body, { partial = false } = {}) {
  const errors = [];

  if (!partial) {
    for (const field of REQUIRED_FIELDS) {
      const value = body[field];
      if (typeof value !== "string" || value.trim().length === 0) {
        errors.push(`${field} is required`);
      }
    }
  }

  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    const value = body[field];
    if (value !== undefined && (typeof value !== "string" || value.length > limit)) {
      errors.push(`${field} must be a string of ${limit} characters or fewer`);
    }
  }

  if (
    body.email !== undefined &&
    typeof body.email === "string" &&
    !EMAIL_PATTERN.test(body.email.trim())
  ) {
    errors.push("email must be a valid email address");
  }
  if (
    body.jobId !== undefined &&
    (typeof body.jobId !== "string" || body.jobId.trim().length === 0)
  ) {
    errors.push("jobId must be the id of the role they applied for");
  }
  if (body.stage !== undefined && !CANDIDATE_STAGES.includes(body.stage)) {
    errors.push("stage is not recognised");
  }
  if (body.source !== undefined && !CANDIDATE_SOURCES.includes(body.source)) {
    errors.push("source is not recognised");
  }
  if (body.experienceYears !== undefined) {
    const years = Number(body.experienceYears);
    if (!Number.isFinite(years) || years < 0 || years > 60) {
      errors.push("experienceYears must be a number between 0 and 60");
    }
  }
  if (
    body.skills !== undefined &&
    !Array.isArray(body.skills) &&
    typeof body.skills !== "string"
  ) {
    errors.push("skills must be an array of skills");
  }

  return errors;
}

function stringQuery(value) {
  return typeof value === "string" ? value : "";
}

// GET /api/candidates?search=&stage=&jobId=
router.get("/", async (req, res, next) => {
  try {
    const candidates = await listCandidates({
      search: stringQuery(req.query.search),
      stage: stringQuery(req.query.stage),
      jobId: stringQuery(req.query.jobId),
    });
    res.json({ candidates });
  } catch (error) {
    next(error);
  }
});

// GET /api/candidates/:id
router.get("/:id", async (req, res, next) => {
  try {
    const candidate = await getCandidate(req.params.id);
    if (!candidate) return res.status(404).json({ error: "Candidate not found" });
    res.json({ candidate });
  } catch (error) {
    next(error);
  }
});

// POST /api/candidates
router.post("/", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const errors = validate(body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    const candidate = await createCandidate(body);
    if (!candidate) {
      return res.status(400).json({ error: "The selected role does not exist" });
    }

    res.status(201).json({ candidate });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/candidates/:id
router.patch("/:id", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const errors = validate(body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    if (body.jobId !== undefined) {
      const job = await getJob(body.jobId);
      if (!job) {
        return res.status(400).json({ error: "The selected role does not exist" });
      }
    }

    const candidate = await updateCandidate(req.params.id, body);
    if (!candidate) return res.status(404).json({ error: "Candidate not found" });
    res.json({ candidate });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/candidates/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await deleteCandidate(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Candidate not found" });
    res.json({ ok: true, id: req.params.id });
  } catch (error) {
    next(error);
  }
});

export default router;
