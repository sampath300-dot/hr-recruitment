import { Router } from "express";
import { EMPLOYMENT_TYPES, JOB_STATUSES, WORK_MODES } from "../models/Job.js";
import { deleteCandidatesForJob } from "../services/candidatesService.js";
import {
  createJob,
  deleteJob,
  getJob,
  listJobs,
  updateJob,
} from "../services/jobsService.js";

const router = Router();

const TEXT_LIMITS = {
  title: 160,
  company: 120,
  department: 120,
  location: 160,
  experience: 400,
  salaryRange: 120,
  education: 400,
  hiringManager: 120,
  description: 8000,
};

const REQUIRED_FIELDS = ["title", "department", "location", "description"];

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

  if (body.status !== undefined && !JOB_STATUSES.includes(body.status)) {
    errors.push("status must be open, paused or closed");
  }
  if (body.employmentType !== undefined && !EMPLOYMENT_TYPES.includes(body.employmentType)) {
    errors.push("employmentType is not recognised");
  }
  if (body.workMode !== undefined && !WORK_MODES.includes(body.workMode)) {
    errors.push("workMode is not recognised");
  }
  for (const field of ["requiredSkills", "preferredSkills"]) {
    const value = body[field];
    if (value !== undefined && !Array.isArray(value) && typeof value !== "string") {
      errors.push(`${field} must be an array of skills`);
    }
  }

  return errors;
}

function stringQuery(value) {
  return typeof value === "string" ? value : "";
}

// GET /api/jobs?search=&department=&status=
router.get("/", async (req, res, next) => {
  try {
    const jobs = await listJobs({
      search: stringQuery(req.query.search),
      department: stringQuery(req.query.department),
      status: stringQuery(req.query.status),
    });
    res.json({ jobs });
  } catch (error) {
    next(error);
  }
});

// GET /api/jobs/:id
router.get("/:id", async (req, res, next) => {
  try {
    const job = await getJob(req.params.id);
    if (!job) return res.status(404).json({ error: "Job not found" });
    res.json({ job });
  } catch (error) {
    next(error);
  }
});

// POST /api/jobs
router.post("/", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const errors = validate(body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    const job = await createJob(body);
    res.status(201).json({ job });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/jobs/:id
router.patch("/:id", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const errors = validate(body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    const job = await updateJob(req.params.id, body);
    if (!job) return res.status(404).json({ error: "Job not found" });
    res.json({ job });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/jobs/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await deleteJob(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Job not found" });

    // Candidates only belong to a role through jobId, so they go with it.
    await deleteCandidatesForJob(req.params.id);
    res.json({ ok: true, id: req.params.id });
  } catch (error) {
    next(error);
  }
});

export default router;
