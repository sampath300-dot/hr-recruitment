import mongoose from "mongoose";

export const CANDIDATE_STAGES = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];

export const CANDIDATE_SOURCES = [
  "LinkedIn",
  "Referral",
  "Careers page",
  "Agency",
  "Upload",
];

const candidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "Not provided" },
    location: { type: String, trim: true, default: "Not provided" },
    // The role this candidate applied for. Stored as the job's id string so the
    // API response matches the shape used by the client.
    jobId: { type: String, required: true, trim: true },
    stage: { type: String, enum: CANDIDATE_STAGES, default: "Applied" },
    matchScore: { type: Number, min: 0, max: 100, default: 0 },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    skills: { type: [String], default: [] },
    education: { type: String, trim: true, default: "Not provided" },
    summary: { type: String, trim: true, default: "" },
    source: { type: String, enum: CANDIDATE_SOURCES, default: "LinkedIn" },
    appliedAt: { type: Date, default: Date.now },
    resumeFileName: {
      type: String,
      trim: true,
      default: "No resume uploaded",
    },
  },
  { timestamps: true },
);

const Candidate =
  mongoose.models.Candidate || mongoose.model("Candidate", candidateSchema);

export default Candidate;
