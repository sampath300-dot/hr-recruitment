import { useMemo, useState } from "react";
import { Briefcase, Info, Plus, Users } from "lucide-react";
import { JobDetailsModal } from "../components/jobs/JobDetailsModal";
import { JobFormModal } from "../components/jobs/JobFormModal";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Select } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { SearchField } from "../components/ui/SearchField";
import { useAppData } from "../context/AppDataProvider";
import { cn, formatShortDate } from "../lib/utils";
import type { Job, JobStatus } from "../types";

type StatusFilter = "all" | JobStatus;

const statusFilters: Array<{ label: string; value: StatusFilter }> = [
  { label: "All roles", value: "all" },
  { label: "Open", value: "open" },
  { label: "Paused", value: "paused" },
  { label: "Closed", value: "closed" },
];

export default function JobsPage() {
  const { jobs, candidates, jobsLoading, backendOnline } = useAppData();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(jobs.map((job) => job.department))).sort(),
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    const term = search.trim().toLowerCase();

    return jobs.filter((job) => {
      const matchesTitle = term.length === 0 || job.title.toLowerCase().includes(term);
      const matchesDepartment = department === "all" || job.department === department;
      const matchesStatus = status === "all" || job.status === status;
      return matchesTitle && matchesDepartment && matchesStatus;
    });
  }, [jobs, search, department, status]);

  const countFor = (value: StatusFilter) =>
    value === "all" ? jobs.length : jobs.filter((job) => job.status === value).length;

  const candidateCount = (jobId: string) =>
    candidates.filter((candidate) => candidate.jobId === jobId).length;

  const openCreate = () => {
    setEditingJob(null);
    setFormOpen(true);
  };

  const openEdit = (job: Job) => {
    setSelectedJob(null);
    setEditingJob(job);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs"
        description="Create roles, track applications and keep hiring plans up to date."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New job
          </Button>
        }
      />

      {!jobsLoading && !backendOnline ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            The API is not reachable, so sample jobs are shown and changes last for this browser
            session only. Start it with <code className="font-medium">npm run dev:server</code> to
            save to MongoDB.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatus(filter.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                status === filter.value
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100",
              )}
            >
              {filter.label}
              <span
                className={cn(
                  "ml-1.5 text-xs",
                  status === filter.value ? "text-slate-300" : "text-slate-400",
                )}
              >
                {countFor(filter.value)}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select
            aria-label="Filter by department"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            className="sm:w-52"
          >
            <option value="all">All departments</option>
            {departments.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search jobs by title"
            className="w-full sm:w-64"
          />
        </div>
      </div>

      <Card>
        {jobsLoading ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">Loading jobs…</p>
        ) : filteredJobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No jobs match these filters"
            description="Try a different title, department or status, or create a new opening."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                New job
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Candidates</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Posted</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{job.title}</p>
                      <p className="text-xs text-slate-500">{job.company || "No company set"}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-slate-600">{job.department}</p>
                      <p className="text-xs text-slate-500">
                        {job.location} · {job.workMode}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone="neutral">{job.employmentType}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-700">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {candidateCount(job.id)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatShortDate(job.postedAt)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end">
                        <Button size="sm" variant="secondary" onClick={() => setSelectedJob(job)}>
                          Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <JobFormModal open={formOpen} onClose={() => setFormOpen(false)} job={editingJob} />
      <JobDetailsModal
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onEdit={openEdit}
      />
    </div>
  );
}
