import mongoose from "mongoose";

export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];
export const WORK_MODES = ["On-site", "Hybrid", "Remote"];
export const JOB_STATUSES = ["open", "paused", "closed"];

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, trim: true, default: "" },
    department: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, default: "Full-time" },
    workMode: { type: String, enum: WORK_MODES, default: "Hybrid" },
    experience: { type: String, trim: true, default: "Not specified" },
    salaryRange: { type: String, trim: true, default: "" },
    description: { type: String, required: true, trim: true },
    requiredSkills: { type: [String], default: [] },
    preferredSkills: { type: [String], default: [] },
    education: { type: String, trim: true, default: "" },
    status: { type: String, enum: JOB_STATUSES, default: "open" },
    hiringManager: { type: String, trim: true, default: "Unassigned" },
    postedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// Reuse the compiled model during development reloads.
const Job = mongoose.models.Job || mongoose.model("Job", jobSchema);

export default Job;
