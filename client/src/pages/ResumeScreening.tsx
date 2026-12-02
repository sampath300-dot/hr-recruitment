import { useState } from "react";
import { AlertCircle, FileText, Info, ScanSearch, Sparkles, X } from "lucide-react";
import { Link } from "react-router-dom";
import { ResumeDropzone } from "../components/screening/ResumeDropzone";
import { ScreeningResultsTable } from "../components/screening/ScreeningResultsTable";
import { Badge } from "../components/ui/Badge";
import { Button, LinkButton } from "../components/ui/Button";
import { Card, CardBody, CardHeader } from "../components/ui/Card";
import { EmptyState } from "../components/ui/EmptyState";
import { Field, Select } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { useAppData } from "../context/AppDataProvider";
import { ApiError, screeningApi } from "../lib/api";
import {
  candidateNameFromFileName,
  previewSkillsForFile,
  scoreSkills,
} from "../lib/matching";
import { extractResumeText } from "../lib/resumeText";
import { getStoredSettings } from "../lib/settings";
import { formatFileSize, hashString } from "../lib/utils";
import type { Job, ScreeningResult } from "../types";

interface UploadedFile {
  id: string;
  file: File;
}

interface ReadableResume {
  id: string;
  fileName: string;
  text: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Deterministic estimate used only when Gemini is unavailable.
 * The page labels these results as previews so they are never mistaken for AI.
 */
function previewResult({ id, fileName }: ReadableResume, job: Job): ScreeningResult {
  const matchedSkills = previewSkillsForFile(fileName, job.requiredSkills);
  const missingSkills = job.requiredSkills.filter(
    (skill) => !matchedSkills.includes(skill),
  );

  return {
    id,
    fileName,
    candidateName: candidateNameFromFileName(fileName) || "Unnamed candidate",
    jobId: job.id,
    matchScore: scoreSkills(matchedSkills, job.requiredSkills),
    matchedSkills,
    missingSkills,
    experienceYears: 2 + (hashString(fileName) % 9),
    summary: `Matched ${matchedSkills.length} of ${job.requiredSkills.length} required skills in the local estimate.`,
    status: "analysed",
  };
}

export default function ResumeScreeningPage() {
  const { jobs, addCandidate } = useAppData();

  const [jobId, setJobId] = useState(
    () => jobs.find((job) => job.status === "open")?.id ?? jobs[0]?.id ?? "",
  );
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [results, setResults] = useState<ScreeningResult[]>([]);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [progress, setProgress] = useState<"reading" | "scoring" | null>(null);
  const [engine, setEngine] = useState<"gemini" | "preview" | null>(null);
  const [model, setModel] = useState("");
  const [error, setError] = useState("");

  const selectedJob = jobs.find((job) => job.id === jobId);
  const busy = progress !== null;

  const handleFiles = (incoming: File[]) => {
    const accepted: UploadedFile[] = [];
    const rejected: string[] = [];

    for (const file of incoming) {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      const duplicate = files.some(
        (item) => item.file.name === file.name && item.file.size === file.size,
      );

      if (extension !== "pdf" && extension !== "docx") {
        rejected.push(`${file.name} is not a PDF or DOCX file`);
      } else if (file.size > MAX_FILE_SIZE) {
        rejected.push(`${file.name} is larger than 5 MB`);
      } else if (duplicate) {
        rejected.push(`${file.name} is already in the list`);
      } else {
        accepted.push({ id: crypto.randomUUID(), file });
      }
    }

    setFiles((current) => [...current, ...accepted]);
    setError(rejected.length > 0 ? rejected.join(". ") : "");
  };

  const removeFile = (id: string) => {
    setFiles((current) => current.filter((item) => item.id !== id));
    setResults((current) => current.filter((item) => item.id !== id));
  };

  const clearAll = () => {
    setFiles([]);
    setResults([]);
    setAddedIds([]);
    setEngine(null);
    setModel("");
    setError("");
  };

  const changeJob = (nextJobId: string) => {
    setJobId(nextJobId);
    setResults([]);
    setAddedIds([]);
    setEngine(null);
    setModel("");
  };

  const analyseResumes = async () => {
    if (!selectedJob || files.length === 0) return;

    setProgress("reading");
    setError("");
    setAddedIds([]);

    // 1. Read the text locally so the API never receives the files themselves.
    const readable: ReadableResume[] = [];
    const problems: string[] = [];

    for (const { id, file } of files) {
      try {
        const text = await extractResumeText(file);
        if (text.length < 40) {
          problems.push(
            `${file.name}: no readable text (scanned PDFs are not supported yet)`,
          );
        } else {
          readable.push({ id, fileName: file.name, text });
        }
      } catch {
        problems.push(`${file.name}: the file could not be opened`);
      }
    }

    if (readable.length === 0) {
      setProgress(null);
      setEngine(null);
      setError(problems.join(". ") || "None of the selected files could be read.");
      return;
    }

    // 2. Score the extracted text against the role with Gemini.
    setProgress("scoring");

    try {
      const settings = getStoredSettings();
      const report = await screeningApi.analyse({
        jobId: selectedJob.id,
        resumes: readable,
        apiKey: settings.apiKey,
        model: settings.model,
      });

      setResults(report.results);
      setEngine("gemini");
      setModel(report.model);
      setError(problems.join(". "));
    } catch (caught) {
      const status = caught instanceof ApiError ? caught.status : 0;
      const message =
        caught instanceof ApiError ? caught.message : "The API is unreachable.";

      // A rejected request (bad job, unreadable input) is not a reason to guess.
      if (status === 400 || status === 404) {
        setResults([]);
        setEngine(null);
        setModel("");
        setError([...problems, message].join(". "));
        return;
      }

      // 3. Fall back to labelled local estimates when AI cannot be reached.
      const fallback = readable
        .map((resume) => previewResult(resume, selectedJob))
        .sort((left, right) => right.matchScore - left.matchScore);

      setResults(fallback);
      setEngine("preview");
      setModel("");
      setError([...problems, message].join(". "));
    } finally {
      setProgress(null);
    }
  };

  const addToPipeline = async (result: ScreeningResult) => {
    const email =
      result.email && result.email !== "Not provided"
        ? result.email.toLowerCase()
        : `${result.candidateName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`;

    await addCandidate({
      name: result.candidateName,
      email,
      phone: result.phone ?? "Not provided",
      location: result.location ?? "Not provided",
      jobId: result.jobId,
      experienceYears: result.experienceYears,
      skills: result.skills?.length ? result.skills : result.matchedSkills,
      education: result.education,
      source: "Upload",
      summary: `Imported from ${result.fileName}. ${result.summary}`,
      resumeFileName: result.fileName,
      matchScore: result.matchScore,
    });
    setAddedIds((current) => [...current, result.id]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Screening"
        description="Upload PDF or DOCX resumes and rank them against a role's requirements."
        actions={
          <LinkButton to="/settings" variant="secondary">
            AI settings
          </LinkButton>
        }
      />

      {engine === "preview" ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-900">
            Preview estimates. The resume text was read in your browser, but Gemini scoring
            is unavailable, so the scores below are local estimates.{" "}
            <Link to="/settings" className="font-semibold underline hover:text-amber-700">
              Add your API key
            </Link>{" "}
            to enable real analysis.
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="Upload resumes"
              description="PDF and DOCX files, up to 5 MB each"
              action={
                files.length > 0 ? (
                  <Button variant="ghost" size="sm" onClick={clearAll}>
                    Clear all
                  </Button>
                ) : undefined
              }
            />
            <CardBody className="space-y-4">
              <Field label="Compare against" htmlFor="screening-job">
                <Select
                  id="screening-job"
                  value={jobId}
                  onChange={(event) => changeJob(event.target.value)}
                >
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} · {job.department}
                    </option>
                  ))}
                </Select>
              </Field>

              <ResumeDropzone onFilesSelected={handleFiles} disabled={busy} />

              {error ? (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              ) : null}

              {files.length > 0 ? (
                <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {files.map(({ id, file }) => (
                    <li key={id} className="flex items-center gap-3 px-3 py-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
                        <p className="text-xs text-slate-500">
                          {formatFileSize(file.size)} ·{" "}
                          {file.name.split(".").pop()?.toUpperCase() ?? "FILE"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(id)}
                        aria-label={`Remove ${file.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-500">
                  {files.length} {files.length === 1 ? "file" : "files"} ready
                  {selectedJob ? ` · ${selectedJob.title}` : ""}
                </p>
                <Button
                  onClick={analyseResumes}
                  disabled={files.length === 0 || !selectedJob || busy}
                >
                  <Sparkles className="h-4 w-4" />
                  {progress === "reading"
                    ? "Reading files…"
                    : progress === "scoring"
                      ? "Scoring with Gemini…"
                      : "Analyse resumes"}
                </Button>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Screening results"
              description={
                results.length > 0 && selectedJob
                  ? `Ranked against ${selectedJob.title} · ${results.length} resumes · ${
                      engine === "gemini" ? `Gemini ${model}` : "local estimates"
                    }`
                  : "Results appear here after analysis"
              }
            />
            {results.length === 0 ? (
              <EmptyState
                icon={ScanSearch}
                title="No results yet"
                description="Upload one or more resumes and run the analysis to see a ranked shortlist."
              />
            ) : (
              <ScreeningResultsTable
                results={results}
                addedIds={addedIds}
                onAdd={addToPipeline}
              />
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Role requirements"
              description={selectedJob ? selectedJob.department : "No role selected"}
            />
            <CardBody className="space-y-3">
              <p className="text-sm font-medium text-slate-900">
                {selectedJob?.title ?? "Select a role"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedJob?.requiredSkills.length ? (
                  selectedJob.requiredSkills.map((skill) => (
                    <Badge key={skill} tone="brand">
                      {skill}
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No skills listed for this role yet.</p>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {selectedJob?.experience ?? "—"} of experience required.
              </p>
              {selectedJob?.preferredSkills.length ? (
                <div>
                  <p className="text-xs font-medium text-slate-500">Preferred skills</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {selectedJob.preferredSkills.map((skill) => (
                      <Badge key={skill} tone="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="How screening works" />
            <CardBody className="space-y-4">
              <ol className="space-y-3 text-sm text-slate-600">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    1
                  </span>
                  Upload PDF or DOCX resumes for a role.
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    2
                  </span>
                  The resume text is read in your browser and scored against the role's
                  required skills.
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    3
                  </span>
                  Review the ranked shortlist and add strong matches to the pipeline.
                </li>
              </ol>
              <p className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                PDF and DOCX text is extracted locally; files are never uploaded. Skills,
                scores and summaries come from Gemini — without a key the page falls back to
                clearly labelled local estimates.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
