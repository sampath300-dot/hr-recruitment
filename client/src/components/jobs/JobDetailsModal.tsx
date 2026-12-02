import { useState } from "react";
import { GraduationCap, Pencil, Trash2 } from "lucide-react";
import { Badge, StatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Select } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { useAppData } from "../../context/AppDataProvider";
import { formatDate } from "../../lib/utils";
import type { Job, JobStatus } from "../../types";

const statuses: Array<{ value: JobStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "paused", label: "Paused" },
  { value: "closed", label: "Closed" },
];

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium tracking-wide text-slate-400 uppercase">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800">{value || "—"}</dd>
    </div>
  );
}

export function JobDetailsModal({
  job,
  onClose,
  onEdit,
}: {
  job: Job | null;
  onClose: () => void;
  onEdit: (job: Job) => void;
}) {
  const { candidates, setJobStatus, deleteJob } = useAppData();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const candidateCount = job
    ? candidates.filter((candidate) => candidate.jobId === job.id).length
    : 0;

  const close = () => {
    setConfirmingDelete(false);
    onClose();
  };

  const handleDelete = async () => {
    if (!job) return;
    setDeleting(true);
    await deleteJob(job.id);
    setDeleting(false);
    setConfirmingDelete(false);
    onClose();
  };

  return (
    <Modal
      open={job !== null}
      onClose={close}
      title={job?.title ?? "Job details"}
      description={job ? `${job.company || "Company"} · ${job.department}` : undefined}
      widthClassName="sm:max-w-2xl"
      footer={
        confirmingDelete ? (
          <>
            <p className="mr-auto self-center text-xs font-medium text-red-600">
              Delete this job permanently?
            </p>
            <Button
              variant="secondary"
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete job"}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              Close
            </Button>
            <Button
              variant="ghost"
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
            <Button onClick={() => job && onEdit(job)} disabled={!job}>
              <Pencil className="h-4 w-4" />
              Edit job
            </Button>
          </>
        )
      }
    >
      {job ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={job.status} />
              <Badge tone="neutral">{job.employmentType}</Badge>
              <Badge tone="neutral">{job.workMode}</Badge>
            </div>
            <div className="w-36">
              <Select
                aria-label="Job status"
                value={job.status}
                onChange={(event) => setJobStatus(job.id, event.target.value as JobStatus)}
              >
                {statuses.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <MetaItem label="Company" value={job.company} />
            <MetaItem label="Department" value={job.department} />
            <MetaItem label="Location" value={job.location} />
            <MetaItem label="Experience" value={job.experience} />
            <MetaItem label="Salary range" value={job.salaryRange || "Not disclosed"} />
            <MetaItem label="Hiring manager" value={job.hiringManager} />
            <MetaItem label="Candidates in pipeline" value={`${candidateCount}`} />
            <MetaItem label="Posted" value={formatDate(job.postedAt)} />
          </dl>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Job description</h3>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-600">
              {job.description}
            </p>
          </div>

          {job.education ? (
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <GraduationCap className="h-4 w-4 text-slate-400" />
                Educational qualifications
              </h3>
              <p className="mt-1 text-sm text-slate-600">{job.education}</p>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Required skills</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.requiredSkills.length === 0 ? (
                  <p className="text-sm text-slate-500">No required skills added.</p>
                ) : (
                  job.requiredSkills.map((skill) => (
                    <Badge key={skill} tone="brand">
                      {skill}
                    </Badge>
                  ))
                )}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Preferred skills</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.preferredSkills.length === 0 ? (
                  <p className="text-sm text-slate-500">No preferred skills added.</p>
                ) : (
                  job.preferredSkills.map((skill) => (
                    <Badge key={skill} tone="neutral">
                      {skill}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
