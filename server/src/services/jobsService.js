import mongoose from "mongoose";
import { jobs as sampleJobs } from "../data/sampleData.js";
import Job, { EMPLOYMENT_TYPES, JOB_STATUSES, WORK_MODES } from "../models/Job.js";

/**
 * Jobs live in MongoDB when it is connected.
 *
 * When MONGODB_URI is not set (or the connection drops), the same API keeps
 * working against an in-memory copy of the seed data, so the UI stays usable
 * during development.
 */
let memoryJobs = sampleJobs.map((job) => ({ ...job }));
let seededDatabase = false;

const databaseReady = () => mongoose.connection.readyState === 1;

const TEXT_FIELDS = [
  "title",
  "company",
  "department",
  "location",
  "experience",
  "salaryRange",
  "description",
  "education",
  "hiringManager",
];

function toTextArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

/** Keeps only known fields and normalises their types. */
function normalise(input) {
  const payload = {};

  for (const field of TEXT_FIELDS) {
    if (input[field] !== undefined && input[field] !== null) {
      payload[field] = String(input[field]).trim();
    }
  }

  if (input.employmentType !== undefined && EMPLOYMENT_TYPES.includes(input.employmentType)) {
    payload.employmentType = input.employmentType;
  }
  if (input.workMode !== undefined && WORK_MODES.includes(input.workMode)) {
    payload.workMode = input.workMode;
  }
  if (input.status !== undefined && JOB_STATUSES.includes(input.status)) {
    payload.status = input.status;
  }
  if (input.requiredSkills !== undefined) {
    payload.requiredSkills = toTextArray(input.requiredSkills);
  }
  if (input.preferredSkills !== undefined) {
    payload.preferredSkills = toTextArray(input.preferredSkills);
  }

  return payload;
}

function withDefaults(payload) {
  return {
    company: "",
    employmentType: "Full-time",
    workMode: "Hybrid",
    experience: "Not specified",
    salaryRange: "",
    requiredSkills: [],
    preferredSkills: [],
    education: "",
    status: "open",
    hiringManager: "Unassigned",
    postedAt: new Date().toISOString(),
    ...payload,
  };
}

function toJob(document) {
  const job = document.toObject();
  return {
    id: String(job._id),
    title: job.title,
    company: job.company ?? "",
    department: job.department,
    location: job.location,
    employmentType: job.employmentType,
    workMode: job.workMode,
    experience: job.experience,
    salaryRange: job.salaryRange ?? "",
    description: job.description,
    requiredSkills: job.requiredSkills ?? [],
    preferredSkills: job.preferredSkills ?? [],
    education: job.education ?? "",
    status: job.status,
    hiringManager: job.hiringManager ?? "Unassigned",
    postedAt: new Date(job.postedAt).toISOString(),
  };
}

async function seedIfEmpty() {
  if (seededDatabase) return;

  const count = await Job.estimatedDocumentCount();
  if (count === 0) {
    await Job.insertMany(
      sampleJobs.map(({ id: _id, ...job }) => ({
        ...job,
        postedAt: job.postedAt ? new Date(job.postedAt) : new Date(),
      })),
    );
    console.log(`[jobs] Seeded ${sampleJobs.length} sample jobs into MongoDB.`);
  }
  seededDatabase = true;
}

function matchesFilters(job, { search, department, status }) {
  const term = search.trim().toLowerCase();
  return (
    (!status || job.status === status) &&
    (!department || job.department === department) &&
    (term.length === 0 || job.title.toLowerCase().includes(term))
  );
}

export async function listJobs(filters = {}) {
  const { search = "", department = "", status = "" } = filters;

  if (databaseReady()) {
    await seedIfEmpty();

    const query = {};
    if (status) query.status = status;
    if (department) query.department = department;
    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.title = { $regex: escaped, $options: "i" };
    }

    const jobs = await Job.find(query).sort({ postedAt: -1 });
    return jobs.map(toJob);
  }

  return memoryJobs.filter((job) => matchesFilters(job, { search, department, status }));
}

export async function getJob(id) {
  if (databaseReady()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const job = await Job.findById(id);
    return job ? toJob(job) : null;
  }
  return memoryJobs.find((job) => job.id === id) ?? null;
}

export async function createJob(input) {
  const payload = normalise(input);

  if (databaseReady()) {
    await seedIfEmpty();
    const created = await Job.create(payload);
    return toJob(created);
  }

  const job = {
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...withDefaults(payload),
    title: payload.title,
    department: payload.department,
    location: payload.location,
    description: payload.description,
  };
  memoryJobs = [job, ...memoryJobs];
  return job;
}

export async function updateJob(id, input) {
  const payload = normalise(input);

  if (databaseReady()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const updated = await Job.findByIdAndUpdate(id, payload, {
      returnDocument: "after",
      runValidators: true,
    });
    return updated ? toJob(updated) : null;
  }

  const index = memoryJobs.findIndex((job) => job.id === id);
  if (index === -1) return null;
  memoryJobs[index] = { ...memoryJobs[index], ...payload };
  return memoryJobs[index];
}

export async function deleteJob(id) {
  if (databaseReady()) {
    if (!mongoose.isValidObjectId(id)) return false;
    const deleted = await Job.findByIdAndDelete(id);
    if (!deleted) return false;
    // Candidates belong to the jobs module only through jobId for now.
    return true;
  }

  const before = memoryJobs.length;
  memoryJobs = memoryJobs.filter((job) => job.id !== id);
  return memoryJobs.length < before;
}
