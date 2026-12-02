import { hashString } from "./utils";

/**
 * Lightweight, deterministic skill comparison.
 *
 * This is a preview of the scoring model: real semantic matching will come from
 * the Gemini API on the server. Keeping it here means the UI stays functional
 * while the backend is still being built.
 */
export function scoreSkills(candidateSkills: string[], jobSkills: string[]): number {
  if (jobSkills.length === 0) return 60;

  const normalised = candidateSkills.map((skill) => skill.toLowerCase().trim());
  const matched = jobSkills.filter((skill) =>
    normalised.includes(skill.toLowerCase().trim()),
  ).length;

  const coverage = matched / jobSkills.length;
  return Math.round(45 + coverage * 50);
}

export function splitSkills(value: string): string[] {
  return value
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

/**
 * Picks a plausible subset of a job's required skills for a resume file.
 * Used only for the screening preview until resume parsing is connected.
 */
export function previewSkillsForFile(fileName: string, jobSkills: string[]): string[] {
  if (jobSkills.length === 0) return [];
  const matchCount = 1 + (hashString(fileName) % Math.min(3, jobSkills.length));
  return jobSkills.slice(0, matchCount);
}

export function candidateNameFromFileName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "");
  return base
    .replace(/[_-]+/g, " ")
    .replace(/\b(resume|cv|curriculum vitae|portfolio|final|v\d+)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
