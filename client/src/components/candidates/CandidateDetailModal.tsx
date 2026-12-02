import { FileText, Mail, MapPin, Phone } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { Badge, StageBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Field, Select } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { ScoreBadge } from "../ui/ScoreBadge";
import { useAppData } from "../../context/AppDataProvider";
import { formatDate } from "../../lib/utils";
import type { Candidate, CandidateStage } from "../../types";

const stages: CandidateStage[] = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];

export function CandidateDetailModal({
  candidate,
  onClose,
}: {
  candidate: Candidate | null;
  onClose: () => void;
}) {
  const { jobs, setCandidateStage } = useAppData();
  const job = candidate ? jobs.find((item) => item.id === candidate.jobId) : undefined;

  return (
    <Modal
      open={candidate !== null}
      onClose={onClose}
      title={candidate?.name ?? "Candidate"}
      description={job ? `Applied for ${job.title}` : undefined}
      widthClassName="sm:max-w-2xl"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      {candidate ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar name={candidate.name} size="lg" />
              <div>
                <p className="font-semibold text-slate-900">{candidate.name}</p>
                <p className="text-sm text-slate-500">{candidate.location}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <StageBadge stage={candidate.stage} />
                  <ScoreBadge score={candidate.matchScore} />
                </div>
              </div>
            </div>
            <div className="w-full sm:w-48">
              <Field label="Pipeline stage" htmlFor="candidate-stage">
                <Select
                  id="candidate-stage"
                  value={candidate.stage}
                  onChange={(event) =>
                    setCandidateStage(candidate.id, event.target.value as CandidateStage)
                  }
                >
                  {stages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <p className="flex items-center gap-2 text-slate-600">
              <Mail className="h-4 w-4 text-slate-400" />
              <span className="truncate">{candidate.email}</span>
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Phone className="h-4 w-4 text-slate-400" />
              {candidate.phone}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <MapPin className="h-4 w-4 text-slate-400" />
              {candidate.location}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <FileText className="h-4 w-4 text-slate-400" />
              <span className="truncate">{candidate.resumeFileName}</span>
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">AI summary</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{candidate.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Skills</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {candidate.skills.map((skill) => (
                  <Badge key={skill} tone="brand">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Education</h3>
                <p className="mt-1 text-sm text-slate-600">{candidate.education}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Experience</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {candidate.experienceYears} years · sourced via {candidate.source}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Application received {formatDate(candidate.appliedAt)}.
          </p>
        </div>
      ) : null}
    </Modal>
  );
}
