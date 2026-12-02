import { daysFromNow } from "../lib/utils";
import type { ActivityItem, Interview } from "../types";

/** Sample interview schedule used until the API is connected. */
export const sampleInterviews: Interview[] = [
  {
    id: "i1",
    candidateId: "c1",
    jobId: "j1",
    type: "Technical",
    date: daysFromNow(0, 11, 30),
    durationMinutes: 60,
    interviewer: "Priya Nair",
  },
  {
    id: "i2",
    candidateId: "c5",
    jobId: "j3",
    type: "Screening call",
    date: daysFromNow(0, 15, 0),
    durationMinutes: 30,
    interviewer: "Aisha Rahman",
  },
  {
    id: "i3",
    candidateId: "c12",
    jobId: "j4",
    type: "Technical",
    date: daysFromNow(1, 10, 0),
    durationMinutes: 90,
    interviewer: "Lukas Weber",
  },
  {
    id: "i4",
    candidateId: "c11",
    jobId: "j5",
    type: "Culture fit",
    date: daysFromNow(2, 13, 0),
    durationMinutes: 45,
    interviewer: "Dana Whitmore",
  },
  {
    id: "i5",
    candidateId: "c2",
    jobId: "j1",
    type: "Screening call",
    date: daysFromNow(3, 9, 30),
    durationMinutes: 30,
    interviewer: "Priya Nair",
  },
];

/** Recent recruiting activity shown on the dashboard. */
export const sampleActivity: ActivityItem[] = [
  {
    id: "a1",
    type: "candidate",
    message: "Amara Okafor moved to the Interview stage for Senior Frontend Engineer.",
    at: daysFromNow(0, 9, 12),
  },
  {
    id: "a2",
    type: "screening",
    message: "12 resumes were screened against Data Analyst with an average match of 78%.",
    at: daysFromNow(0, 8, 40),
  },
  {
    id: "a3",
    type: "interview",
    message: "Technical interview scheduled with Ethan Brooks for Backend Engineer.",
    at: daysFromNow(-1, 16, 20),
  },
  {
    id: "a4",
    type: "job",
    message: "HR Business Partner was published to the careers page.",
    at: daysFromNow(-2, 11, 5),
  },
  {
    id: "a5",
    type: "candidate",
    message: "Sofia Rossi received an offer for Product Designer.",
    at: daysFromNow(-3, 14, 45),
  },
  {
    id: "a6",
    type: "job",
    message: "Backend Engineer was paused while the hiring plan is reviewed.",
    at: daysFromNow(-4, 10, 30),
  },
];
