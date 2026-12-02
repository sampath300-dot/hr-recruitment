# Candivault — AI Recruitment Assistant

A clean, modern recruiting workspace for HR teams: manage job openings, track candidates,
screen resumes against role requirements and keep the pipeline organised.

## Tech stack

| Layer    | Choice                                                        |
| -------- | ------------------------------------------------------------- |
| Frontend | React 19 + TypeScript + Vite                                  |
| Styling  | Tailwind CSS v4 (design tokens in `client/src/index.css`)      |
| Backend  | Node.js + Express (ES modules)                                |
| Database | MongoDB Atlas via Mongoose                                    |
| AI       | Gemini API for job description analysis                        |
| Resumes  | PDF/DOCX text extracted in the browser, scored with Gemini     |

## Project structure

```
Candivault/
├─ client/                       # React application
│  ├─ src/
│  │  ├─ components/
│  │  │  ├─ layout/              # AppShell, Sidebar, Topbar, navigation config
│  │  │  ├─ ui/                  # Button, Card, Modal, Badge, Field, StatCard, ...
│  │  │  ├─ jobs/                # JobFormModal (create/edit + AI), JobDetailsModal
│  │  │  ├─ candidates/          # Add candidate + candidate profile modals
│  │  │  └─ screening/           # Resume dropzone + results table
│  │  ├─ context/                # AppDataProvider — API-backed jobs + session data
│  │  ├─ data/                   # Sample data used when the API is unavailable
│  │  ├─ lib/                    # api client, resume text, settings, matching
│  │  ├─ pages/                  # Dashboard, Jobs, Candidates, ResumeScreening, Settings
│  │  ├─ types.ts                # Shared TypeScript models
│  │  ├─ App.tsx                 # Routes
│  │  └─ main.tsx                # Entry point + providers
│  └─ vite.config.ts             # Dev server + /api proxy to port 4000
└─ server/                       # Express API
   ├─ src/
   │  ├─ models/
   │  │  ├─ Job.js               # Mongoose job schema
   │  │  └─ Candidate.js         # Mongoose candidate schema
   │  ├─ services/
   │  │  ├─ jobsService.js       # Job CRUD (MongoDB, with in-memory fallback)
   │  │  ├─ candidatesService.js # Candidate CRUD, same fallback
   │  │  └─ gemini.js            # Gemini job description analysis
   │  ├─ routes/                 # jobs, candidates, screening, ai
   │  ├─ data/sampleData.js      # Seed data for an empty database
   │  ├─ db.js                   # MongoDB Atlas connection helper
   │  └─ index.js                # App setup and /api/health
   └─ .env.example
```

## Getting started

Requirements: Node.js 20+ and npm.

```bash
# 1. Install dependencies (client + server)
npm run install:all

# 2. Configure the API
cp server/.env.example server/.env
# fill in MONGODB_URI (Atlas) and optionally GEMINI_API_KEY

# 3. Run the client and API together
npm run dev
```

- Client: http://localhost:3001 (Vite proxies `/api` to the API)
- API: http://localhost:4000/api/health

### Database behaviour

- With `MONGODB_URI` set, jobs and candidates are stored in the `jobs` and `candidates`
  collections of that database. On the first request the collections are seeded with the
  sample openings and candidates (candidates are mapped to their seeded role by title).
- Without a URI (or if the connection drops), the API falls back to an in-memory copy of the
  seed data so the UI stays usable. `GET /api/health` reports
  `jobStorage` and `candidateStorage` as `"mongodb" | "memory"`.
- The client shows a small notice on the Jobs and Candidates pages when it cannot reach the API.
- Deleting a job also deletes the candidates attached to it.

## API endpoints

| Method | Route                            | Purpose                                        |
| ------ | -------------------------------- | ---------------------------------------------- |
| GET    | `/api/health`                    | Status, DB connection and AI configuration      |
| GET    | `/api/jobs`                      | List jobs (`?search=&department=&status=`)      |
| GET    | `/api/jobs/:id`                  | Single job                                     |
| POST   | `/api/jobs`                      | Create a job                                   |
| PATCH  | `/api/jobs/:id`                  | Update a job or its status                     |
| DELETE | `/api/jobs/:id`                  | Delete a job                                   |
| POST   | `/api/ai/job-analysis`           | Extract requirements from a job description    |
| GET    | `/api/candidates`                | List candidates (`?search=&stage=&jobId=`)       |
| GET    | `/api/candidates/:id`            | Single candidate                               |
| POST   | `/api/candidates`                | Add a candidate                                |
| PATCH  | `/api/candidates/:id`            | Update a candidate or its stage                 |
| DELETE | `/api/candidates/:id`            | Delete a candidate                             |
| GET    | `/api/screening/status`          | Screening/AI capability info                   |
| POST   | `/api/screening/analyse`         | Score extracted resume text with Gemini        |

## Job Management module

- **Create / edit** — title, company, department, location, employment type, work mode,
  experience requirements, optional salary range, description, required skills, preferred
  skills, educational qualifications and hiring manager. Both sides validate input.
- **Listing** — search by title, filter by department and by status (open, paused, closed),
  with live candidate counts per role.
- **Details** — full description, required and preferred skills, qualifications, candidate
  count, inline status change, edit and delete (with confirmation).
- **AI description analysis** — inside the job form, paste a description and choose
  "Analyse description". Gemini returns required skills, preferred skills, education and
  experience, which pre-fill the editable fields so the recruiter can review before saving.

### Enabling the AI analysis

The endpoint uses the `x-gemini-api-key` header sent from the app's **Settings** page, and
falls back to `GEMINI_API_KEY` in `server/.env`. With no key it responds `503` with
`code: "AI_NOT_CONFIGURED"` and the form shows a clear message.
For production, set the key on the server and leave the client field empty.

## Resume screening

1. The browser reads each PDF (`pdfjs-dist`) or DOCX (`mammoth`) and sends only the
   extracted text (18,000 characters max) to `POST /api/screening/analyse` with the job id.
2. The API scores each resume with Gemini in batches of three and returns the candidate's
   name, contact details, experience, skills, matched/missing required skills and a 0–100
   match score. Results come back ranked by score.
3. Max 10 resumes per analysis. The API key comes from Settings (`x-gemini-api-key`) or
   `GEMINI_API_KEY` in `server/.env`.
4. If Gemini is not configured or the API is unreachable, the page clearly labels the
   results as local preview estimates instead of failing silently.
5. "Add to pipeline" keeps the AI score, contact details and resume file name on the
   candidate.

## What works today

- Dashboard with live counts from the job and candidate data.
- Jobs: create, edit, delete, filter, search, status changes, AI requirement extraction.
- Candidates: searchable table, add candidates, profile view and stage changes —
  all persisted in MongoDB (with the sample pipeline as an offline fallback).
- Resume Screening: PDF/DOCX text extraction in the browser, Gemini scoring with
  matched/missing skills, labelled local fallback, add to pipeline.
- Settings: profile, Gemini key and model, notifications — saved in `localStorage`.

## Next milestones

1. Persist interviews and activity in MongoDB (jobs and candidates are already there).
2. Authentication and per-user workspaces.
