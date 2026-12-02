import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  FileSearch,
  Gauge,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { Avatar } from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Card, CardBody, CardHeader } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { LinkButton } from "../components/ui/Button";
import { PageHeader } from "../components/ui/PageHeader";
import { ProgressBar } from "../components/ui/ProgressBar";
import { ScoreBadge } from "../components/ui/ScoreBadge";
import { StatCard } from "../components/ui/StatCard";
import { useAppData } from "../context/AppDataProvider";
import { formatShortDate, formatTime, relativeTime } from "../lib/utils";
import type { CandidateStage } from "../types";

const pipelineStages: Array<{ stage: CandidateStage; tone: "neutral" | "brand" | "violet" | "amber" | "green" }> = [
  { stage: "Applied", tone: "neutral" },
  { stage: "Screening", tone: "brand" },
  { stage: "Interview", tone: "violet" },
  { stage: "Offer", tone: "amber" },
  { stage: "Hired", tone: "green" },
];

const activityIcons = {
  candidate: UserPlus,
  job: Briefcase,
  screening: FileSearch,
  interview: CalendarClock,
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function dayLabel(date: string): string {
  const target = new Date(date);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  if (target.toDateString() === today.toDateString()) return "Today";
  if (target.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return formatShortDate(target);
}

export default function DashboardPage() {
  const { jobs, candidates, interviews, activity } = useAppData();

  const openJobs = jobs.filter((job) => job.status === "open");
  const activeCandidates = candidates.filter(
    (candidate) => candidate.stage !== "Hired" && candidate.stage !== "Rejected",
  );
  const upcomingInterviews = interviews
    .filter((interview) => new Date(interview.date).getTime() >= Date.now())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const averageScore = Math.round(
    candidates.reduce((total, candidate) => total + candidate.matchScore, 0) /
      Math.max(candidates.length, 1),
  );
  const stageCounts = pipelineStages.map(({ stage }) => ({
    stage,
    count: candidates.filter((candidate) => candidate.stage === stage).length,
  }));
  const pipelineMax = Math.max(...stageCounts.map((entry) => entry.count), 1);
  const recentCandidates = [...candidates]
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, Alex`}
        description="Here is what is happening across your hiring pipeline today."
        actions={
          <>
            <LinkButton to="/candidates" variant="secondary">
              Review candidates
            </LinkButton>
            <LinkButton to="/screening">
              <Sparkles className="h-4 w-4" />
              Screen resumes
            </LinkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open roles"
          value={openJobs.length}
          hint={`${jobs.length} roles in total`}
          icon={Briefcase}
          tone="brand"
        />
        <StatCard
          label="Active candidates"
          value={activeCandidates.length}
          hint={`${candidates.length} in the pipeline overall`}
          icon={Users}
          tone="violet"
        />
        <StatCard
          label="Interviews scheduled"
          value={upcomingInterviews.length}
          hint="Across all open roles"
          icon={CalendarClock}
          tone="amber"
        />
        <StatCard
          label="Average match score"
          value={`${averageScore}%`}
          hint="Based on screening results"
          icon={Gauge}
          tone="green"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Hiring pipeline"
            description="Candidates by current stage"
            action={
              <Badge tone="neutral">
                {candidates.filter((candidate) => candidate.stage === "Rejected").length} rejected
              </Badge>
            }
          />
          <CardBody className="space-y-4">
            {stageCounts.map(({ stage, count }) => (
              <div key={stage} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{stage}</span>
                  <span className="text-slate-500">{count}</span>
                </div>
                <ProgressBar
                  value={count}
                  max={pipelineMax}
                  label={`${stage}: ${count} candidates`}
                  tone={
                    stage === "Applied"
                      ? "brand"
                      : stage === "Screening"
                        ? "brand"
                        : stage === "Interview"
                          ? "violet"
                          : stage === "Offer"
                            ? "amber"
                            : "green"
                  }
                />
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Upcoming interviews"
            description="Next interviews on the calendar"
            action={
              <Link
                to="/candidates"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {upcomingInterviews.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No interviews scheduled"
              description="Interview bookings will appear here once candidates reach that stage."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingInterviews.slice(0, 4).map((interview) => {
                const candidate = candidates.find((item) => item.id === interview.candidateId);
                const job = jobs.find((item) => item.id === interview.jobId);
                return (
                  <li key={interview.id} className="flex items-start gap-3 px-5 py-3">
                    <Avatar name={candidate?.name ?? "Unknown"} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {candidate?.name ?? "Unknown candidate"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {interview.type} · {job?.title ?? "General"}
                      </p>
                      <p className="mt-1 text-xs font-medium text-brand-600">
                        {dayLabel(interview.date)} · {formatTime(interview.date)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent candidates"
            description="The latest applications across your roles"
            action={
              <Link
                to="/candidates"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {recentCandidates.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No candidates yet"
              description="Add your first candidate to start building the pipeline."
            />
          ) : (
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[620px] text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Candidate</th>
                    <th className="px-5 py-3 font-semibold">Applied for</th>
                    <th className="px-5 py-3 font-semibold">Stage</th>
                    <th className="px-5 py-3 font-semibold">Match</th>
                    <th className="px-5 py-3 font-semibold">Applied</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentCandidates.map((candidate) => {
                    const job = jobs.find((item) => item.id === candidate.jobId);
                    return (
                      <tr key={candidate.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar name={candidate.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-900">
                                {candidate.name}
                              </p>
                              <p className="truncate text-xs text-slate-500">{candidate.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-slate-600">{job?.title ?? "Role removed"}</td>
                        <td className="px-5 py-3">
                          <Badge
                            tone={
                              candidate.stage === "Hired"
                                ? "green"
                                : candidate.stage === "Rejected"
                                  ? "red"
                                  : candidate.stage === "Offer"
                                    ? "amber"
                                    : candidate.stage === "Interview"
                                      ? "violet"
                                      : "brand"
                            }
                          >
                            {candidate.stage}
                          </Badge>
                        </td>
                        <td className="px-5 py-3">
                          <ScoreBadge score={candidate.matchScore} />
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {relativeTime(candidate.appliedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Recent activity" description="Latest recruiting updates" />
          <ul className="divide-y divide-slate-100">
            {activity.slice(0, 6).map((item) => {
              const Icon = activityIcons[item.type];
              return (
                <li key={item.id} className="flex gap-3 px-5 py-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm leading-snug text-slate-700">{item.message}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{relativeTime(item.at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
