import type {
  Candidate,
  CandidateInput,
  CandidateStage,
  Job,
  JobAnalysis,
  JobInput,
  ResumeTextInput,
  ScreeningReport,
} from "../types";

/**
 * Base URL of the Express API.
 *
 * In development Vite proxies /api to http://localhost:4000, so no configuration
 * is needed. Set VITE_API_URL to point the client at a deployed API instead.
 */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<ResponseBody>(
  path: string,
  init: RequestInit = {},
): Promise<ResponseBody> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      body?.error ?? `Request failed (${response.status})`,
      response.status,
      body?.code,
    );
  }

  return body as ResponseBody;
}

export const jobsApi = {
  list: async (): Promise<Job[]> => {
    const data = await request<{ jobs: Job[] }>("/jobs");
    return data.jobs;
  },

  create: async (input: JobInput): Promise<Job> => {
    const data = await request<{ job: Job }>("/jobs", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return data.job;
  },

  update: async (
    id: string,
    input: Partial<JobInput> & { status?: Job["status"] },
  ): Promise<Job> => {
    const data = await request<{ job: Job }>(`/jobs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    return data.job;
  },

  remove: async (id: string): Promise<void> => {
    await request<{ ok: boolean }>(`/jobs/${id}`, { method: "DELETE" });
  },
};

export interface CandidateFilters {
  search?: string;
  stage?: string;
  jobId?: string;
}

export const candidatesApi = {
  list: async (filters: CandidateFilters = {}): Promise<Candidate[]> => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.stage) params.set("stage", filters.stage);
    if (filters.jobId) params.set("jobId", filters.jobId);

    const query = params.toString();
    const data = await request<{ candidates: Candidate[] }>(
      `/candidates${query ? `?${query}` : ""}`,
    );
    return data.candidates;
  },

  create: async (input: CandidateInput): Promise<Candidate> => {
    const data = await request<{ candidate: Candidate }>("/candidates", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return data.candidate;
  },

  update: async (
    id: string,
    input: Partial<CandidateInput> & { stage?: CandidateStage },
  ): Promise<Candidate> => {
    const data = await request<{ candidate: Candidate }>(`/candidates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    return data.candidate;
  },

  remove: async (id: string): Promise<void> => {
    await request<{ ok: boolean }>(`/candidates/${id}`, { method: "DELETE" });
  },
};

export const aiApi = {
  /** Extracts requirements from a job description using Gemini. */
  analyseJobDescription: async (
    description: string,
    options: { apiKey?: string; model?: string } = {},
  ): Promise<JobAnalysis> => {
    const headers: Record<string, string> = {};
    if (options.apiKey) headers["x-gemini-api-key"] = options.apiKey;

    const data = await request<{ analysis: JobAnalysis }>("/ai/job-analysis", {
      method: "POST",
      headers,
      body: JSON.stringify({ description, model: options.model }),
    });
    return data.analysis;
  },
};

export const screeningApi = {
  /**
   * Scores resume text against a job with Gemini.
   *
   * Text extraction happens in the browser (see lib/resumeText.ts), so only the
   * plain text is sent here.
   */
  analyse: async ({
    jobId,
    resumes,
    apiKey,
    model,
  }: {
    jobId: string;
    resumes: ResumeTextInput[];
    apiKey?: string;
    model?: string;
  }): Promise<ScreeningReport> => {
    const headers: Record<string, string> = {};
    if (apiKey) headers["x-gemini-api-key"] = apiKey;

    return request<ScreeningReport>("/screening/analyse", {
      method: "POST",
      headers,
      body: JSON.stringify({ jobId, resumes, model }),
    });
  },
};
