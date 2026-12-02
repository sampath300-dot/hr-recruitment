import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Sparkles } from "lucide-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Field, Input, Select, Textarea } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { useAppData } from "../../context/AppDataProvider";
import { aiApi } from "../../lib/api";
import { splitSkills } from "../../lib/matching";
import { getStoredSettings } from "../../lib/settings";
import type { EmploymentType, Job, JobAnalysis, JobInput, WorkMode } from "../../types";

const employmentTypes: EmploymentType[] = ["Full-time", "Part-time", "Contract", "Internship"];
const workModes: WorkMode[] = ["On-site", "Hybrid", "Remote"];

interface FormState {
  title: string;
  company: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  experience: string;
  salaryRange: string;
  description: string;
  requiredSkills: string;
  preferredSkills: string;
  education: string;
  hiringManager: string;
}

const emptyForm: FormState = {
  title: "",
  company: "",
  department: "",
  location: "",
  employmentType: "Full-time",
  workMode: "Hybrid",
  experience: "",
  salaryRange: "",
  description: "",
  requiredSkills: "",
  preferredSkills: "",
  education: "",
  hiringManager: "",
};

function formFromJob(job: Job): FormState {
  return {
    title: job.title,
    company: job.company,
    department: job.department,
    location: job.location,
    employmentType: job.employmentType,
    workMode: job.workMode,
    experience: job.experience,
    salaryRange: job.salaryRange,
    description: job.description,
    requiredSkills: job.requiredSkills.join(", "),
    preferredSkills: job.preferredSkills.join(", "),
    education: job.education,
    hiringManager: job.hiringManager,
  };
}

export function JobFormModal({
  open,
  onClose,
  job,
}: {
  open: boolean;
  onClose: () => void;
  job?: Job | null;
}) {
  const { addJob, updateJob } = useAppData();
  const isEditing = Boolean(job);

  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [analysis, setAnalysis] = useState<JobAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [analysing, setAnalysing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(job ? formFromJob(job) : emptyForm);
    setError("");
    setSaving(false);
    setAnalysis(null);
    setAnalysisError("");
    setAnalysing(false);
  }, [open, job]);

  const update = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const analyseDescription = async () => {
    const description = form.description.trim();

    if (description.length < 30) {
      setAnalysisError("Paste the job description first — at least a few sentences.");
      return;
    }

    setAnalysing(true);
    setAnalysisError("");

    try {
      const settings = getStoredSettings();
      const result = await aiApi.analyseJobDescription(description, {
        apiKey: settings.apiKey,
        model: settings.model,
      });

      setAnalysis(result);
      setForm((current) => ({
        ...current,
        requiredSkills: result.requiredSkills.join(", "),
        preferredSkills: result.preferredSkills.join(", "),
        education:
          result.education === "Not specified" ? current.education : result.education,
        experience:
          result.experience === "Not specified" ? current.experience : result.experience,
      }));
    } catch (caught) {
      setAnalysisError(
        caught instanceof Error ? caught.message : "Could not analyse the description.",
      );
    } finally {
      setAnalysing(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const required: Array<[keyof FormState, string]> = [
      ["title", "Job title"],
      ["company", "Company name"],
      ["department", "Department"],
      ["location", "Location"],
    ];
    for (const [field, label] of required) {
      if (!form[field].trim()) {
        setError(`${label} is required.`);
        return;
      }
    }
    if (form.description.trim().length < 30) {
      setError("Add a job description with at least 30 characters.");
      return;
    }

    const input: JobInput = {
      title: form.title.trim(),
      company: form.company.trim(),
      department: form.department.trim(),
      location: form.location.trim(),
      employmentType: form.employmentType,
      workMode: form.workMode,
      experience: form.experience.trim() || "Not specified",
      salaryRange: form.salaryRange.trim(),
      description: form.description.trim(),
      requiredSkills: splitSkills(form.requiredSkills),
      preferredSkills: splitSkills(form.preferredSkills),
      education: form.education.trim(),
      hiringManager: form.hiringManager.trim() || "Unassigned",
    };

    setSaving(true);
    setError("");

    try {
      if (job) {
        await updateJob(job.id, input);
      } else {
        await addJob(input);
      }
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the job.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit job" : "Create a job opening"}
      description={
        isEditing
          ? "Update the details candidates will see."
          : "Add the essentials now — you can refine the description later."
      }
      widthClassName="sm:max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="job-form" disabled={saving}>
            {saving ? "Saving…" : isEditing ? "Save changes" : "Create job"}
          </Button>
        </>
      }
    >
      <form id="job-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Job title" htmlFor="job-title" className="sm:col-span-2">
            <Input
              id="job-title"
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="e.g. Senior Product Designer"
              required
            />
          </Field>
          <Field label="Company name" htmlFor="job-company">
            <Input
              id="job-company"
              value={form.company}
              onChange={(event) => update("company", event.target.value)}
              placeholder="Northstar Labs"
              required
            />
          </Field>
          <Field label="Department" htmlFor="job-department">
            <Input
              id="job-department"
              value={form.department}
              onChange={(event) => update("department", event.target.value)}
              placeholder="Design"
              required
            />
          </Field>
          <Field label="Job location" htmlFor="job-location">
            <Input
              id="job-location"
              value={form.location}
              onChange={(event) => update("location", event.target.value)}
              placeholder="Remote — US"
              required
            />
          </Field>
          <Field label="Hiring manager" htmlFor="job-manager">
            <Input
              id="job-manager"
              value={form.hiringManager}
              onChange={(event) => update("hiringManager", event.target.value)}
              placeholder="Priya Nair"
            />
          </Field>
          <Field label="Employment type" htmlFor="job-type">
            <Select
              id="job-type"
              value={form.employmentType}
              onChange={(event) => update("employmentType", event.target.value as EmploymentType)}
            >
              {employmentTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Work mode" htmlFor="job-mode">
            <Select
              id="job-mode"
              value={form.workMode}
              onChange={(event) => update("workMode", event.target.value as WorkMode)}
            >
              {workModes.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Experience requirements" htmlFor="job-experience">
            <Input
              id="job-experience"
              value={form.experience}
              onChange={(event) => update("experience", event.target.value)}
              placeholder="5+ years building React applications"
            />
          </Field>
          <Field
            label="Salary range"
            htmlFor="job-salary"
            hint="Optional — leave blank to keep it undisclosed."
          >
            <Input
              id="job-salary"
              value={form.salaryRange}
              onChange={(event) => update("salaryRange", event.target.value)}
              placeholder="$90k – $120k"
            />
          </Field>
        </div>

        <Field label="Job description" htmlFor="job-description">
          <Textarea
            id="job-description"
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            placeholder="Describe the role, responsibilities and what success looks like."
            rows={5}
            required
          />
        </Field>

        <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-brand-900">AI requirement extraction</p>
              <p className="mt-0.5 text-xs text-brand-800">
                Paste the description above, then let Gemini pull out skills, qualifications and
                experience.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={analyseDescription}
              disabled={analysing}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {analysing ? "Analysing…" : "Analyse description"}
            </Button>
          </div>

          {analysisError ? (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-red-700 ring-1 ring-red-200"
            >
              {analysisError}
            </p>
          ) : null}

          {analysis ? (
            <div className="mt-3 space-y-2 rounded-lg bg-white p-3 ring-1 ring-slate-200">
              <p className="text-xs text-slate-600">
                Extracted with <span className="font-medium">{analysis.model}</span>. The fields
                below were filled in — review and edit them before saving.
              </p>
              {analysis.summary ? (
                <p className="text-xs text-slate-500 italic">{analysis.summary}</p>
              ) : null}
              <div className="flex flex-wrap gap-1">
                {analysis.requiredSkills.map((skill) => (
                  <Badge key={skill} tone="brand">
                    {skill}
                  </Badge>
                ))}
                {analysis.preferredSkills.map((skill) => (
                  <Badge key={skill} tone="neutral">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="Required skills"
            htmlFor="job-required-skills"
            hint="Separate skills with commas."
          >
            <Input
              id="job-required-skills"
              value={form.requiredSkills}
              onChange={(event) => update("requiredSkills", event.target.value)}
              placeholder="React, TypeScript, Testing"
            />
          </Field>
          <Field
            label="Preferred skills"
            htmlFor="job-preferred-skills"
            hint="Nice-to-have skills, also comma separated."
          >
            <Input
              id="job-preferred-skills"
              value={form.preferredSkills}
              onChange={(event) => update("preferredSkills", event.target.value)}
              placeholder="Storybook, Accessibility"
            />
          </Field>
          <Field
            label="Educational qualifications"
            htmlFor="job-education"
            className="sm:col-span-2"
          >
            <Input
              id="job-education"
              value={form.education}
              onChange={(event) => update("education", event.target.value)}
              placeholder="BSc in Computer Science or equivalent experience"
            />
          </Field>
        </div>

        {error ? (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
