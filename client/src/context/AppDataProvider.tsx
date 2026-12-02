import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { sampleActivity, sampleCandidates, sampleInterviews, sampleJobs } from "../data";
import { candidatesApi, jobsApi } from "../lib/api";
import { scoreSkills } from "../lib/matching";
import type {
  ActivityItem,
  Candidate,
  CandidateInput,
  CandidateStage,
  Interview,
  Job,
  JobInput,
  JobStatus,
} from "../types";

interface AppDataContextValue {
  jobs: Job[];
  candidates: Candidate[];
  interviews: Interview[];
  activity: ActivityItem[];
  jobsLoading: boolean;
  candidatesLoading: boolean;
  backendOnline: boolean;
  candidatesOnline: boolean;
  addJob: (input: JobInput) => Promise<Job>;
  updateJob: (jobId: string, input: JobInput) => Promise<Job | null>;
  deleteJob: (jobId: string) => Promise<boolean>;
  setJobStatus: (jobId: string, status: JobStatus) => Promise<void>;
  addCandidate: (input: CandidateInput) => Promise<Candidate>;
  setCandidateStage: (candidateId: string, stage: CandidateStage) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

/**
 * Holds the recruiting data for the app.
 *
 * Jobs and candidates are loaded from (and written to) the Express API. When the
 * API is not reachable, the app keeps working with the sample data bundled in
 * src/data and tells the user that changes are session-only.
 */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>(sampleJobs);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>(sampleCandidates);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [candidatesOnline, setCandidatesOnline] = useState(false);
  const [interviews] = useState<Interview[]>(sampleInterviews);
  const [activity, setActivity] = useState<ActivityItem[]>(sampleActivity);

  useEffect(() => {
    let active = true;

    jobsApi
      .list()
      .then((list) => {
        if (!active) return;
        setJobs(list);
        setBackendOnline(true);
      })
      .catch(() => {
        if (active) setBackendOnline(false);
      })
      .finally(() => {
        if (active) setJobsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    candidatesApi
      .list()
      .then((list) => {
        if (!active) return;
        setCandidates(list);
        setCandidatesOnline(true);
      })
      .catch(() => {
        if (active) setCandidatesOnline(false);
      })
      .finally(() => {
        if (active) setCandidatesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // The sample candidates point at sample jobs ("j1"…). Once the API jobs load,
  // re-point any that have no matching job at the database job with the same
  // title, so the pipeline keeps showing the right role.
  useEffect(() => {
    if (jobsLoading) return;

    setCandidates((current) =>
      current.map((candidate) => {
        if (jobs.some((job) => job.id === candidate.jobId)) return candidate;

        const sampleCandidate = sampleCandidates.find((item) => item.id === candidate.id);
        const sampleJob = sampleCandidate
          ? sampleJobs.find((job) => job.id === sampleCandidate.jobId)
          : undefined;
        const match = sampleJob ? jobs.find((job) => job.title === sampleJob.title) : undefined;

        return match ? { ...candidate, jobId: match.id } : candidate;
      }),
    );
  }, [jobs, jobsLoading]);

  const logActivity = useCallback((type: ActivityItem["type"], message: string) => {
    setActivity((current) =>
      [
        { id: crypto.randomUUID(), type, message, at: new Date().toISOString() },
        ...current,
      ].slice(0, 12),
    );
  }, []);

  const addJob = useCallback(
    async (input: JobInput): Promise<Job> => {
      let created: Job | null = null;

      if (backendOnline) {
        try {
          created = await jobsApi.create(input);
        } catch {
          setBackendOnline(false);
        }
      }

      const job: Job =
        created ??
        {
          ...input,
          id: `local-${crypto.randomUUID().slice(0, 8)}`,
          status: "open",
          postedAt: new Date().toISOString(),
        };

      setJobs((current) => [job, ...current]);
      logActivity("job", `${job.title} was published to the careers page.`);
      return job;
    },
    [backendOnline, logActivity],
  );

  const updateJob = useCallback(
    async (jobId: string, input: JobInput): Promise<Job | null> => {
      const existing = jobs.find((job) => job.id === jobId);
      if (!existing) return null;

      let updated: Job | null = null;

      if (backendOnline) {
        try {
          updated = await jobsApi.update(jobId, input);
        } catch {
          setBackendOnline(false);
        }
      }

      const job: Job = updated ?? { ...existing, ...input };
      setJobs((current) => current.map((item) => (item.id === jobId ? job : item)));
      logActivity("job", `${job.title} was updated.`);
      return job;
    },
    [backendOnline, jobs, logActivity],
  );

  const setJobStatus = useCallback(
    async (jobId: string, status: JobStatus) => {
      const existing = jobs.find((job) => job.id === jobId);
      if (!existing) return;

      setJobs((current) =>
        current.map((job) => (job.id === jobId ? { ...job, status } : job)),
      );

      if (backendOnline) {
        try {
          await jobsApi.update(jobId, { status });
        } catch {
          setBackendOnline(false);
        }
      }

      logActivity("job", `${existing.title} was marked as ${status}.`);
    },
    [jobs, backendOnline, logActivity],
  );

  const deleteJob = useCallback(
    async (jobId: string): Promise<boolean> => {
      const existing = jobs.find((job) => job.id === jobId);
      if (!existing) return false;

      if (backendOnline) {
        try {
          await jobsApi.remove(jobId);
        } catch {
          setBackendOnline(false);
        }
      }

      setJobs((current) => current.filter((job) => job.id !== jobId));
      setCandidates((current) =>
        current.filter((candidate) => candidate.jobId !== jobId),
      );
      logActivity("job", `${existing.title} was deleted.`);
      return true;
    },
    [jobs, backendOnline, logActivity],
  );

  const addCandidate = useCallback(
    async (input: CandidateInput): Promise<Candidate> => {
      const job = jobs.find((item) => item.id === input.jobId);
      let created: Candidate | null = null;

      if (candidatesOnline) {
        try {
          created = await candidatesApi.create(input);
        } catch {
          setCandidatesOnline(false);
        }
      }

      const candidate: Candidate =
        created ?? {
          id: `c-${crypto.randomUUID().slice(0, 8)}`,
          name: input.name,
          email: input.email,
          phone: input.phone || "Not provided",
          location: input.location || "Not provided",
          jobId: input.jobId,
          stage: "Applied",
          matchScore:
            input.matchScore ?? scoreSkills(input.skills, job?.requiredSkills ?? []),
          experienceYears: input.experienceYears,
          skills: input.skills,
          education: input.education?.trim() || "Not provided",
          summary: input.summary?.trim() || "Added manually by the recruiting team.",
          source: input.source,
          appliedAt: new Date().toISOString(),
          resumeFileName: input.resumeFileName?.trim() || "No resume uploaded",
        };

      setCandidates((current) => [candidate, ...current]);
      logActivity(
        "candidate",
        `${candidate.name} was added to the pipeline${job ? ` for ${job.title}` : ""}.`,
      );
      return candidate;
    },
    [jobs, candidatesOnline, logActivity],
  );

  const setCandidateStage = useCallback(
    async (candidateId: string, stage: CandidateStage) => {
      const candidate = candidates.find((item) => item.id === candidateId);
      if (!candidate) return;

      setCandidates((current) =>
        current.map((item) => (item.id === candidateId ? { ...item, stage } : item)),
      );

      if (candidatesOnline) {
        try {
          await candidatesApi.update(candidateId, { stage });
        } catch {
          setCandidatesOnline(false);
        }
      }

      const job = jobs.find((item) => item.id === candidate.jobId);
      logActivity(
        "candidate",
        `${candidate.name} moved to the ${stage} stage${job ? ` for ${job.title}` : ""}.`,
      );
    },
    [candidates, candidatesOnline, jobs, logActivity],
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      jobs,
      candidates,
      interviews,
      activity,
      jobsLoading,
      candidatesLoading,
      backendOnline,
      candidatesOnline,
      addJob,
      updateJob,
      deleteJob,
      setJobStatus,
      addCandidate,
      setCandidateStage,
    }),
    [
      jobs,
      candidates,
      interviews,
      activity,
      jobsLoading,
      candidatesLoading,
      backendOnline,
      candidatesOnline,
      addJob,
      updateJob,
      deleteJob,
      setJobStatus,
      addCandidate,
      setCandidateStage,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used inside <AppDataProvider>.");
  }
  return context;
}
