import mongoose from "mongoose";
import {
  candidates as sampleCandidates,
  jobs as sampleJobs,
} from "../data/sampleData.js";
import Candidate, {
  CANDIDATE_SOURCES,
  CANDIDATE_STAGES,
} from "../models/Candidate.js";
import { getJob, listJobs } from "./jobsService.js";

/**
 * Candidates live in MongoDB when it is connected.
 *
 * When MONGODB_URI is not set (or the connection drops), the same API keeps
 * working against an in-memory copy of the sample candidates, so the pipeline
 * stays usable during development.
 */
let memoryCandidates = sampleCandidates.map((candidate) => ({ ...candidate }));
let seededDatabase = false;

const databaseReady = () => mongoose.connection.readyState === 1;

const TEXT_FIELDS = [
  "name",
  "email",
  "phone",
  "location",
  "jobId",
  "education",
  "summary",
  "resumeFileName",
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
  if (payload.email !== undefined) {
    payload.email = payload.email.toLowerCase();
  }

  if (input.stage !== undefined && CANDIDATE_STAGES.includes(input.stage)) {
    payload.stage = input.stage;
  }
  if (input.source !== undefined && CANDIDATE_SOURCES.includes(input.source)) {
    payload.source = input.source;
  }
  if (input.skills !== undefined) {
    payload.skills = toTextArray(input.skills);
  }
  if (input.experienceYears !== undefined) {
    const years = Number(input.experienceYears);
    if (Number.isFinite(years)) {
      payload.experienceYears = Math.min(60, Math.max(0, Math.round(years)));
    }
  }
  // Resume screening keeps its AI score when the candidate is added to the pipeline.
  if (input.matchScore !== undefined) {
    const score = Number(input.matchScore);
    if (Number.isFinite(score)) {
      payload.matchScore = Math.min(100, Math.max(0, Math.round(score)));
    }
  }
  if (input.appliedAt !== undefined) {
    const date = new Date(input.appliedAt);
    if (!Number.isNaN(date.getTime())) {
      payload.appliedAt = date;
    }
  }

  return payload;
}

/**
 * Deterministic skill-match score, mirroring client/src/lib/matching.ts.
 * The server owns the score so every client sees the same number.
 */
function scoreSkills(candidateSkills, requiredSkills) {
  if (!requiredSkills || requiredSkills.length === 0) return 60;

  const normalised = candidateSkills.map((skill) => skill.toLowerCase().trim());
  const matched = requiredSkills.filter((skill) =>
    normalised.includes(skill.toLowerCase().trim()),
  ).length;

  return Math.round(45 + (matched / requiredSkills.length) * 50);
}

function withDefaults(payload) {
  return {
    phone: "Not provided",
    location: "Not provided",
    stage: "Applied",
    experienceYears: 0,
    skills: [],
    education: "Not provided",
    summary: "",
    source: "LinkedIn",
    appliedAt: new Date(),
    resumeFileName: "No resume uploaded",
    ...payload,
  };
}

function toCandidate(document) {
  const candidate = document.toObject();
  return {
    id: String(candidate._id),
    name: candidate.name,
    email: candidate.email,
    phone: candidate.phone ?? "Not provided",
    location: candidate.location ?? "Not provided",
    jobId: candidate.jobId,
    stage: candidate.stage,
    matchScore: candidate.matchScore ?? 0,
    experienceYears: candidate.experienceYears ?? 0,
    skills: candidate.skills ?? [],
    education: candidate.education ?? "Not provided",
    summary: candidate.summary ?? "",
    source: candidate.source,
    appliedAt: new Date(candidate.appliedAt).toISOString(),
    resumeFileName: candidate.resumeFileName ?? "No resume uploaded",
  };
}

/**
 * Seeds the sample candidates on first run.
 *
 * The sample candidates reference sample job ids ("j1"…); MongoDB jobs get new
 * ids when they are seeded, so each candidate is re-pointed at its role by
 * matching the job title.
 */
async function seedIfEmpty() {
  if (seededDatabase) return;

  const count = await Candidate.estimatedDocumentCount();
  if (count === 0) {
    const dbJobs = await listJobs();
    const jobIdsByTitle = new Map(dbJobs.map((job) => [job.title, job.id]));

    const documents = [];

    for (const candidate of sampleCandidates) {
      const sampleJob = sampleJobs.find((job) => job.id === candidate.jobId);
      const jobId = sampleJob ? jobIdsByTitle.get(sampleJob.title) : undefined;
      if (!jobId) continue;

      const { id: _id, ...rest } = candidate;
      documents.push({ ...rest, jobId, appliedAt: new Date(candidate.appliedAt) });
    }

    if (documents.length > 0) {
      await Candidate.insertMany(documents);
      console.log(
        `[candidates] Seeded ${documents.length} sample candidates into MongoDB.`,
      );
    }
  }
  seededDatabase = true;
}

function matchesFilters(candidate, { search, stage, jobId }) {
  const term = search.trim().toLowerCase();
  const searchable = [
    candidate.name,
    candidate.email,
    candidate.location,
    ...candidate.skills,
  ]
    .join(" ")
    .toLowerCase();

  return (
    (!stage || candidate.stage === stage) &&
    (!jobId || candidate.jobId === jobId) &&
    (term.length === 0 || searchable.includes(term))
  );
}

export async function listCandidates(filters = {}) {
  const { search = "", stage = "", jobId = "" } = filters;

  if (databaseReady()) {
    await seedIfEmpty();

    const query = {};
    if (stage) query.stage = stage;
    if (jobId) query.jobId = jobId;
    if (search.trim()) {
      const term = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const expression = { $regex: term, $options: "i" };
      query.$or = [
        { name: expression },
        { email: expression },
        { location: expression },
        { skills: expression },
      ];
    }

    const candidates = await Candidate.find(query).sort({ appliedAt: -1 });
    return candidates.map(toCandidate);
  }

  return memoryCandidates
    .filter((candidate) => matchesFilters(candidate, { search, stage, jobId }))
    .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
}

export async function getCandidate(id) {
  if (databaseReady()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const candidate = await Candidate.findById(id);
    return candidate ? toCandidate(candidate) : null;
  }
  return memoryCandidates.find((candidate) => candidate.id === id) ?? null;
}

/** Creates a candidate, or returns null when the selected role does not exist. */
export async function createCandidate(input) {
  const payload = normalise(input);
  const job = payload.jobId ? await getJob(payload.jobId) : null;
  if (!job) return null;

  const candidate = {
    ...withDefaults(payload),
    matchScore:
      payload.matchScore ?? scoreSkills(payload.skills ?? [], job.requiredSkills),
  };

  if (databaseReady()) {
    await seedIfEmpty();
    const created = await Candidate.create(candidate);
    return toCandidate(created);
  }

  const stored = {
    id: `cand-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...candidate,
    appliedAt: new Date(candidate.appliedAt).toISOString(),
  };
  memoryCandidates = [stored, ...memoryCandidates];
  return stored;
}

export async function updateCandidate(id, input) {
  const payload = normalise(input);
  const needsRescore =
    payload.skills !== undefined || payload.jobId !== undefined;

  if (databaseReady()) {
    if (!mongoose.isValidObjectId(id)) return null;

    const update = { ...payload };

    if (needsRescore) {
      const current = await Candidate.findById(id);
      if (!current) return null;

      const job = await getJob(payload.jobId ?? current.jobId);
      if (!job) return null;
      update.matchScore = scoreSkills(payload.skills ?? current.skills, job.requiredSkills);
    }

    const updated = await Candidate.findByIdAndUpdate(id, update, {
      returnDocument: "after",
      runValidators: true,
    });
    return updated ? toCandidate(updated) : null;
  }

  const index = memoryCandidates.findIndex((candidate) => candidate.id === id);
  if (index === -1) return null;

  const current = memoryCandidates[index];
  const job = needsRescore ? await getJob(payload.jobId ?? current.jobId) : null;
  if (needsRescore && !job) return null;

  const updated = {
    ...current,
    ...payload,
    ...(needsRescore
      ? { matchScore: scoreSkills(payload.skills ?? current.skills, job.requiredSkills) }
      : {}),
  };
  memoryCandidates[index] = updated;
  return updated;
}

export async function deleteCandidate(id) {
  if (databaseReady()) {
    if (!mongoose.isValidObjectId(id)) return false;
    const deleted = await Candidate.findByIdAndDelete(id);
    return Boolean(deleted);
  }

  const before = memoryCandidates.length;
  memoryCandidates = memoryCandidates.filter((candidate) => candidate.id !== id);
  return memoryCandidates.length < before;
}

/** Removes every candidate attached to a job that is being deleted. */
export async function deleteCandidatesForJob(jobId) {
  if (databaseReady()) {
    const result = await Candidate.deleteMany({ jobId });
    return result.deletedCount;
  }

  const before = memoryCandidates.length;
  memoryCandidates = memoryCandidates.filter(
    (candidate) => candidate.jobId !== jobId,
  );
  return before - memoryCandidates.length;
}
