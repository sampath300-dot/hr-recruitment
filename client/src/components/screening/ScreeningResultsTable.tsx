import { Check, UserPlus } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { ScoreBadge } from "../ui/ScoreBadge";
import type { ScreeningResult } from "../../types";

export function ScreeningResultsTable({
  results,
  addedIds,
  onAdd,
}: {
  results: ScreeningResult[];
  addedIds: string[];
  onAdd: (result: ScreeningResult) => void;
}) {
  return (
    <div className="overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
          <tr>
            <th className="px-5 py-3 font-semibold">Candidate</th>
            <th className="px-5 py-3 font-semibold">Match</th>
            <th className="px-5 py-3 font-semibold">Matched skills</th>
            <th className="px-5 py-3 font-semibold">Missing skills</th>
            <th className="px-5 py-3 font-semibold">Experience</th>
            <th className="px-5 py-3 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {results.map((result) => {
            const added = addedIds.includes(result.id);
            return (
              <tr key={result.id} className="hover:bg-slate-50">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={result.candidateName} size="sm" />
                    <div className="min-w-0">
                      <p
                        className="truncate font-medium text-slate-900"
                        title={result.summary}
                      >
                        {result.candidateName}
                      </p>
                      <p className="truncate text-xs text-slate-500">{result.fileName}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <ScoreBadge score={result.matchScore} />
                </td>
                <td className="px-5 py-3">
                  <div className="flex max-w-52 flex-wrap gap-1">
                    {result.matchedSkills.length === 0 ? (
                      <span className="text-xs text-slate-400">None detected</span>
                    ) : (
                      result.matchedSkills.slice(0, 3).map((skill) => (
                        <Badge key={skill} tone="green">
                          {skill}
                        </Badge>
                      ))
                    )}
                    {result.matchedSkills.length > 3 ? (
                      <Badge tone="neutral">+{result.matchedSkills.length - 3}</Badge>
                    ) : null}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <p className="max-w-52 text-xs text-slate-500">
                    {result.missingSkills.length === 0
                      ? "All required skills covered"
                      : result.missingSkills.join(", ")}
                  </p>
                </td>
                <td className="px-5 py-3 text-slate-600">{result.experienceYears} yrs</td>
                <td className="px-5 py-3">
                  <div className="flex justify-end">
                    {added ? (
                      <Badge tone="green">
                        <Check className="h-3 w-3" />
                        Added
                      </Badge>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => onAdd(result)}>
                        <UserPlus className="h-3.5 w-3.5" />
                        Add to pipeline
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
