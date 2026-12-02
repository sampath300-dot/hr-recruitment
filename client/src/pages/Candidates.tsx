import { useMemo, useState } from "react";
import { Info, Plus, Users } from "lucide-react";
import { AddCandidateModal } from "../components/candidates/AddCandidateModal";
import { CandidateDetailModal } from "../components/candidates/CandidateDetailModal";
import { Avatar } from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { PageHeader } from "../components/ui/PageHeader";
import { ScoreBadge } from "../components/ui/ScoreBadge";
import { SearchField } from "../components/ui/SearchField";
import { Select } from "../components/ui/Field";
import { StageBadge } from "../components/ui/Badge";
import { useAppData } from "../context/AppDataProvider";
import { formatShortDate } from "../lib/utils";
import type { Candidate, CandidateStage } from "../types";

const stages: CandidateStage[] = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];

export default function CandidatesPage() {
  const { candidates, jobs, candidatesLoading, candidatesOnline } = useAppData();
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | CandidateStage>("all");
  const [jobFilter, setJobFilter] = useState("all");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showAddCandidate, setShowAddCandidate] = useState(false);

  const filteredCandidates = useMemo(() => {
    const term = search.trim().toLowerCase();

    return candidates
      .filter((candidate) => {
        const matchesStage = stageFilter === "all" || candidate.stage === stageFilter;
        const matchesJob = jobFilter === "all" || candidate.jobId === jobFilter;
        const matchesSearch =
          term.length === 0 ||
          [candidate.name, candidate.email, candidate.location, ...candidate.skills].some(
            (value) => value.toLowerCase().includes(term),
          );
        return matchesStage && matchesJob && matchesSearch;
      })
      .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
  }, [candidates, search, stageFilter, jobFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidates"
        description="Everyone in your pipeline, with match scores and current stage."
        actions={
          <Button onClick={() => setShowAddCandidate(true)}>
            <Plus className="h-4 w-4" />
            Add candidate
          </Button>
        }
      />

      {!candidatesLoading && !candidatesOnline ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            The API is not reachable, so sample candidates are shown and changes last
            for this browser session only. Start it with{" "}
            <code className="font-medium">npm run dev:server</code> to save to MongoDB.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search by name, skill or location"
          className="w-full lg:max-w-sm"
        />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(event) => setStageFilter(event.target.value as "all" | CandidateStage)}
            className="sm:w-44"
          >
            <option value="all">All stages</option>
            {stages.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by job"
            value={jobFilter}
            onChange={(event) => setJobFilter(event.target.value)}
            className="sm:w-60"
          >
            <option value="all">All roles</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Card>
        {candidatesLoading ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            Loading candidates…
          </p>
        ) : filteredCandidates.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No candidates found"
            description="Adjust the filters, or add a candidate to this role to get started."
            action={
              <Button size="sm" onClick={() => setShowAddCandidate(true)}>
                <Plus className="h-4 w-4" />
                Add candidate
              </Button>
            }
          />
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <p className="text-xs font-medium text-slate-500">
                Showing <span className="font-semibold text-slate-700">{filteredCandidates.length}</span>{" "}
                of {candidates.length} candidates
              </p>
            </div>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[900px] text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Candidate</th>
                    <th className="px-5 py-3 font-semibold">Applied for</th>
                    <th className="px-5 py-3 font-semibold">Stage</th>
                    <th className="px-5 py-3 font-semibold">Match</th>
                    <th className="px-5 py-3 font-semibold">Experience</th>
                    <th className="px-5 py-3 font-semibold">Source</th>
                    <th className="px-5 py-3 font-semibold">Applied</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCandidates.map((candidate) => {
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
                          <StageBadge stage={candidate.stage} />
                        </td>
                        <td className="px-5 py-3">
                          <ScoreBadge score={candidate.matchScore} />
                        </td>
                        <td className="px-5 py-3 text-slate-600">{candidate.experienceYears} yrs</td>
                        <td className="px-5 py-3 text-slate-600">{candidate.source}</td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {formatShortDate(candidate.appliedAt)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setSelectedCandidate(candidate)}
                            >
                              View profile
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <AddCandidateModal open={showAddCandidate} onClose={() => setShowAddCandidate(false)} />
      <CandidateDetailModal
        candidate={selectedCandidate}
        onClose={() => setSelectedCandidate(null)}
      />
    </div>
  );
}
