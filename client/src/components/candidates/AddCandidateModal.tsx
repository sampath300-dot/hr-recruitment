import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "../ui/Button";
import { Field, Input, Select, Textarea } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { useAppData } from "../../context/AppDataProvider";
import { splitSkills } from "../../lib/matching";
import type { CandidateSource } from "../../types";

const sources: CandidateSource[] = ["LinkedIn", "Referral", "Careers page", "Agency", "Upload"];

interface FormState {
  name: string;
  email: string;
  phone: string;
  location: string;
  jobId: string;
  experienceYears: string;
  skills: string;
  source: CandidateSource;
  summary: string;
}

const emptyForm: FormState = {
  name: "",
  email: "",
  phone: "",
  location: "",
  jobId: "",
  experienceYears: "",
  skills: "",
  source: "LinkedIn",
  summary: "",
};

export function AddCandidateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { jobs, addCandidate } = useAppData();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const close = () => {
    setForm(emptyForm);
    setError("");
    setSaving(false);
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.name.trim() || !form.jobId) {
      setError("Candidate name and the role they applied for are required.");
      return;
    }
    if (!form.email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setSaving(true);
    await addCandidate({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || "Not provided",
      location: form.location.trim() || "Not provided",
      jobId: form.jobId,
      experienceYears: Number(form.experienceYears) || 0,
      skills: splitSkills(form.skills),
      source: form.source,
      summary: form.summary,
    });

    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add a candidate"
      description="Add someone manually; you can upload a resume from Resume Screening later."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form="add-candidate-form" disabled={saving}>
            {saving ? "Adding…" : "Add candidate"}
          </Button>
        </>
      }
    >
      <form id="add-candidate-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="candidate-name">
            <Input
              id="candidate-name"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Amara Okafor"
              required
            />
          </Field>
          <Field label="Email" htmlFor="candidate-email">
            <Input
              id="candidate-email"
              type="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              placeholder="amara@example.com"
              required
            />
          </Field>
          <Field label="Phone" htmlFor="candidate-phone">
            <Input
              id="candidate-phone"
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              placeholder="+1 (415) 555-0142"
            />
          </Field>
          <Field label="Location" htmlFor="candidate-location">
            <Input
              id="candidate-location"
              value={form.location}
              onChange={(event) => update("location", event.target.value)}
              placeholder="Oakland, CA"
            />
          </Field>
          <Field label="Applied for" htmlFor="candidate-job">
            <Select
              id="candidate-job"
              value={form.jobId}
              onChange={(event) => update("jobId", event.target.value)}
              required
            >
              <option value="">Select a role</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Years of experience" htmlFor="candidate-experience">
            <Input
              id="candidate-experience"
              type="number"
              min={0}
              max={50}
              value={form.experienceYears}
              onChange={(event) => update("experienceYears", event.target.value)}
              placeholder="5"
            />
          </Field>
          <Field label="Source" htmlFor="candidate-source">
            <Select
              id="candidate-source"
              value={form.source}
              onChange={(event) => update("source", event.target.value as CandidateSource)}
            >
              {sources.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Skills" htmlFor="candidate-skills" hint="Separate skills with commas.">
            <Input
              id="candidate-skills"
              value={form.skills}
              onChange={(event) => update("skills", event.target.value)}
              placeholder="React, TypeScript"
            />
          </Field>
          <Field label="Notes" htmlFor="candidate-notes" className="sm:col-span-2">
            <Textarea
              id="candidate-notes"
              value={form.summary}
              onChange={(event) => update("summary", event.target.value)}
              placeholder="Anything the hiring team should know before the first call."
              rows={3}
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
