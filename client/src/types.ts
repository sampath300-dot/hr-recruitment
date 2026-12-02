export type JobStatus = "open" | "paused" | "closed";

export type EmploymentType = "Full-time" | "Part-time" | "Contract" | "Internship";

export type WorkMode = "On-site" | "Hybrid" | "Remote";

export type CandidateStage =
  | "Applied"
  | "Screening"
  | "Interview"
  | "Offer"
  | "Hired"
  | "Rejected";

export type CandidateSource = "LinkedIn" | "Referral" | "Careers page" | "Agency" | "Upload";

export interface Job {
  id: string;
  title: string;
  company: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  status: JobStatus;
  experience: string;
  salaryRange: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  education: string;
  hiringManager: string;
  postedAt: string;
}

/** Everything the recruiter can set when creating or editing a job. */
export interface JobInput {
  title: string;
  company: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  experience: string;
  salaryRange: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  education: string;
  hiringManager: string;
}

/** Requirements extracted from a pasted job description by Gemini. */
export interface JobAnalysis {
  requiredSkills: string[];
  preferredSkills: string[];
  education: string;
  experience: string;
  summary: string;
  model: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  jobId: string;
  stage: CandidateStage;
  matchScore: number;
  experienceYears: number;
  skills: string[];
  education: string;
  summary: string;
  source: CandidateSource;
  appliedAt: string;
  resumeFileName: string;
}

/** Everything the recruiter can set when adding a candidate manually. */
export interface CandidateInput {
  name: string;
  email: string;
  phone: string;
  location: string;
  jobId: string;
  experienceYears: number;
  skills: string[];
  source: CandidateSource;
  summary?: string;
  education?: string;
  resumeFileName?: string;
  /** AI match score to keep (resume screening); the server recomputes it when omitted. */
  matchScore?: number;
}

export interface Interview {
  id: string;
  candidateId: string;
  jobId: string;
  type: "Screening call" | "Technical" | "Culture fit" | "Final";
  date: string;
  durationMinutes: number;
  interviewer: string;
}

export interface ActivityItem {
  id: string;
  type: "candidate" | "job" | "screening" | "interview";
  message: string;
  at: string;
}

export interface ScreeningResult {
  id: string;
  fileName: string;
  candidateName: string;
  jobId: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  experienceYears: number;
  summary: string;
  status: "ready" | "analysed";
  /** Contact details read from the resume by Gemini ("Not provided" when absent). */
  email?: string;
  phone?: string;
  location?: string;
  education?: string;
  skills?: string[];
  strengths?: string[];
  concerns?: string[];
  model?: string;
}

/** Resume text extracted in the browser and sent for AI scoring. */
export interface ResumeTextInput {
  id?: string;
  fileName: string;
  text: string;
}

/** Scored resumes returned by POST /api/screening/analyse. */
export interface ScreeningReport {
  results: ScreeningResult[];
  engine: "gemini";
  model: string;
}
