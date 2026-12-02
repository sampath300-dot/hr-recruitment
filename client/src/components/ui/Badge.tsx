import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { CandidateStage, JobStatus } from "../../types";

export type BadgeTone = "neutral" | "brand" | "green" | "amber" | "red" | "violet";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-600 ring-slate-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const jobStatusMeta: Record<JobStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Open", tone: "green" },
  paused: { label: "Paused", tone: "amber" },
  closed: { label: "Closed", tone: "neutral" },
};

export function StatusBadge({ status }: { status: JobStatus }) {
  const meta = jobStatusMeta[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

const stageMeta: Record<CandidateStage, { label: string; tone: BadgeTone }> = {
  Applied: { label: "Applied", tone: "neutral" },
  Screening: { label: "Screening", tone: "brand" },
  Interview: { label: "Interview", tone: "violet" },
  Offer: { label: "Offer", tone: "amber" },
  Hired: { label: "Hired", tone: "green" },
  Rejected: { label: "Rejected", tone: "red" },
};

export function StageBadge({ stage }: { stage: CandidateStage }) {
  const meta = stageMeta[stage];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
