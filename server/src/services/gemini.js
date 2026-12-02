const API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models";

const JOB_DESCRIPTION_SCHEMA = {
  type: "OBJECT",
  properties: {
    requiredSkills: { type: "ARRAY", items: { type: "STRING" } },
    preferredSkills: { type: "ARRAY", items: { type: "STRING" } },
    education: { type: "STRING" },
    experience: { type: "STRING" },
    summary: { type: "STRING" },
  },
  required: ["requiredSkills", "preferredSkills", "education", "experience"],
};

const RESUME_SCHEMA = {
  type: "OBJECT",
  properties: {
    candidateName: { type: "STRING" },
    email: { type: "STRING" },
    phone: { type: "STRING" },
    location: { type: "STRING" },
    experienceYears: { type: "NUMBER" },
    skills: { type: "ARRAY", items: { type: "STRING" } },
    education: { type: "STRING" },
    summary: { type: "STRING" },
    matchScore: { type: "NUMBER" },
    matchedSkills: { type: "ARRAY", items: { type: "STRING" } },
    strengths: { type: "ARRAY", items: { type: "STRING" } },
    concerns: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "candidateName",
    "experienceYears",
    "skills",
    "matchScore",
    "matchedSkills",
    "summary",
  ],
};

export class AiNotConfiguredError extends Error {
  constructor() {
    super(
      "Gemini is not configured. Add your API key in Settings, or set GEMINI_API_KEY on the server.",
    );
    this.name = "AiNotConfiguredError";
  }
}

function toText(value, fallback = "Not specified") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function toList(value, limit = 12) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const skills = [];

  for (const item of value) {
    const skill = String(item).trim();
    const key = skill.toLowerCase();
    if (skill && !seen.has(key)) {
      seen.add(key);
      skills.push(skill);
    }
  }
  return skills.slice(0, limit);
}

function toClampedInteger(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function parseJson(text) {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function friendlyError(status) {
  if (status === 400 || status === 403) {
    return "Gemini rejected the API key. Check the key in Settings.";
  }
  if (status === 404) {
    return "The selected Gemini model is not available for this key. Pick another model in Settings.";
  }
  if (status === 429) {
    return "Gemini rate limit reached. Wait a moment and try again.";
  }
  if (status >= 500) {
    return "Gemini is temporarily unavailable. Try again shortly.";
  }
  return `Gemini request failed (${status}).`;
}

function resolveKey(apiKey) {
  const key = apiKey?.trim() || process.env.GEMINI_API_KEY;
  if (!key) throw new AiNotConfiguredError();
  return key;
}

function resolveModel(model) {
  return model || process.env.GEMINI_MODEL || "gemini-2.0-flash";
}

/**
 * Sends one prompt to Gemini and returns the parsed JSON response.
 *
 * The key comes from the request (the recruiter's Settings page) and falls back
 * to GEMINI_API_KEY on the server, which is the recommended setup in production.
 */
async function generateJson({ apiKey, model, prompt, schema, temperature = 0.2 }) {
  const key = resolveKey(apiKey);
  const usedModel = resolveModel(model);

  const response = await fetch(
    `${API_ROOT}/${encodeURIComponent(usedModel)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(friendlyError(response.status));
  }

  const data = await response.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  const parsed = parseJson(text);

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Gemini returned an unreadable response. Please try again.");
  }

  return { parsed, model: usedModel };
}

/**
 * Extracts required skills, preferred skills, qualifications and experience
 * from a pasted job description.
 */
export async function analyseJobDescription({ description, apiKey, model }) {
  const prompt = [
    "You are a senior technical recruiter. Extract the hiring requirements from the job description below.",
    "Rules:",
    "- requiredSkills: 4 to 10 concrete skills the role cannot work without.",
    "- preferredSkills: 0 to 6 nice-to-have skills, never repeating a required skill.",
    '- education: one short sentence, or "Not specified".',
    '- experience: one short sentence with years and domain, or "Not specified".',
    "- summary: one sentence describing the role.",
    "Only use information present in the description.",
    "",
    "Job description:",
    description,
  ].join("\n");

  const { parsed, model: usedModel } = await generateJson({
    apiKey,
    model,
    prompt,
    schema: JOB_DESCRIPTION_SCHEMA,
  });

  return {
    requiredSkills: toList(parsed.requiredSkills),
    preferredSkills: toList(parsed.preferredSkills),
    education: toText(parsed.education),
    experience: toText(parsed.experience),
    summary: toText(parsed.summary, ""),
    model: usedModel,
  };
}

function fallbackScore(matched, required) {
  if (required === 0) return 60;
  return Math.round(45 + (matched / required) * 50);
}

/** Keeps the model's findings inside the shape the app expects. */
function normaliseScreening(parsed, job, model) {
  const requiredSkills = toList(job.requiredSkills);
  const matchedSkills = toList(parsed.matchedSkills);
  const matchedKeys = new Set(matchedSkills.map((skill) => skill.toLowerCase()));
  const missingSkills = requiredSkills.filter(
    (skill) => !matchedKeys.has(skill.toLowerCase()),
  );

  return {
    candidateName: toText(parsed.candidateName, "Unnamed candidate"),
    email: toText(parsed.email),
    phone: toText(parsed.phone),
    location: toText(parsed.location),
    experienceYears: toClampedInteger(parsed.experienceYears, 0, 60, 0),
    skills: toList(parsed.skills),
    education: toText(parsed.education),
    summary: toText(parsed.summary, ""),
    matchScore: toClampedInteger(
      parsed.matchScore,
      0,
      100,
      fallbackScore(matchedSkills.length, requiredSkills.length),
    ),
    matchedSkills,
    missingSkills,
    strengths: toList(parsed.strengths, 3),
    concerns: toList(parsed.concerns, 3),
    model,
  };
}

/**
 * Screens one resume against a job.
 *
 * The resume text is extracted by the browser (pdfjs-dist / mammoth), so this
 * function only talks to Gemini and never handles file uploads.
 */
export async function screenResume({ resumeText, fileName, job, apiKey, model }) {
  const text = typeof resumeText === "string" ? resumeText.trim() : "";
  if (!text) {
    throw new Error(`${fileName || "The resume"} has no readable text.`);
  }

  const prompt = [
    "You are a senior technical recruiter screening one resume against a role.",
    "",
    `Role: ${toText(job.title, "Untitled role")} in ${toText(job.department, "Unspecified department")}`,
    `Location: ${toText(job.location, "Not specified")}`,
    `Required skills: ${toList(job.requiredSkills).join(", ") || "Not specified"}`,
    `Preferred skills: ${toList(job.preferredSkills).join(", ") || "None"}`,
    `Experience required: ${toText(job.experience, "Not specified")}`,
    `Education required: ${toText(job.education, "Not specified")}`,
    `Role description: ${toText(job.description, "Not provided").slice(0, 1200)}`,
    "",
    "Rules:",
    '- Only use facts that appear in the resume text. Never invent an email, phone number, employer or degree; use "Not provided" when the resume does not include it.',
    '- candidateName: the candidate\'s full name as written, or "Unnamed candidate".',
    "- experienceYears: total years of professional experience as a whole number from 0 to 60.",
    "- skills: up to 12 concrete skills found in the resume, in the resume's own wording.",
    "- matchedSkills: the role's required or preferred skills that the resume clearly demonstrates. Copy their names exactly as listed for the role.",
    "- matchScore: a whole number from 0 to 100 for the fit, weighing skill coverage, years of experience and education. 80 and above means a strong fit.",
    "- summary: at most two sentences explaining the score to a recruiter.",
    "- strengths and concerns: up to three short points each.",
    "",
    `Resume file: ${toText(fileName, "resume")}`,
    "Resume text:",
    text.slice(0, 18000),
  ].join("\n");

  const { parsed, model: usedModel } = await generateJson({
    apiKey,
    model,
    prompt,
    schema: RESUME_SCHEMA,
    temperature: 0.1,
  });

  return normaliseScreening(parsed, job, usedModel);
}
