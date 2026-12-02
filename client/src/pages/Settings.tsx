import { useState } from "react";
import { Bell, Check, Eye, EyeOff, KeyRound, Sparkles, UserRound } from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card, CardBody, CardHeader } from "../components/ui/Card";
import { Field, Input, Select } from "../components/ui/Field";
import { PageHeader } from "../components/ui/PageHeader";
import { SETTINGS_STORAGE_KEY } from "../lib/settings";
import { cn } from "../lib/utils";

interface SettingsState {
  fullName: string;
  email: string;
  company: string;
  timezone: string;
  apiKey: string;
  model: string;
  autoScreen: boolean;
  notifyNewApplications: boolean;
  notifyScreeningComplete: boolean;
  notifyInterviewReminders: boolean;
}

const defaultSettings: SettingsState = {
  fullName: "Alex Osei",
  email: "alex.osei@northstar.co",
  company: "Northstar Labs",
  timezone: "America/New_York",
  apiKey: "",
  model: "gemini-2.0-flash",
  autoScreen: true,
  notifyNewApplications: true,
  notifyScreeningComplete: true,
  notifyInterviewReminders: false,
};

const models = [
  { value: "gemini-2.0-flash", label: "Gemini 2.0 Flash — fast, low cost" },
  { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro — deeper analysis" },
  { value: "gemini-1.5-flash", label: "Gemini 1.5 Flash — balanced" },
];

const timezones = [
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
  "Australia/Sydney",
];

function loadSettings(): SettingsState {
  try {
    const stored = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!stored) return defaultSettings;
    return { ...defaultSettings, ...(JSON.parse(stored) as Partial<SettingsState>) };
  } catch {
    return defaultSettings;
  }
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-brand-600" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsState>(loadSettings);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const update = <Key extends keyof SettingsState>(key: Key, value: SettingsState[Key]) => {
    setSettings((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const save = () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your recruiter profile, AI configuration and notifications."
        actions={
          <>
            {saved ? (
              <Badge tone="green">
                <Check className="h-3 w-3" />
                Saved
              </Badge>
            ) : null}
            <Button onClick={save}>Save changes</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader
              title="Recruiter profile"
              description="Shown on interview invites and candidate emails"
              action={<UserRound className="h-4 w-4 text-slate-400" />}
            />
            <CardBody>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="settings-name">
                  <Input
                    id="settings-name"
                    value={settings.fullName}
                    onChange={(event) => update("fullName", event.target.value)}
                  />
                </Field>
                <Field label="Work email" htmlFor="settings-email">
                  <Input
                    id="settings-email"
                    type="email"
                    value={settings.email}
                    onChange={(event) => update("email", event.target.value)}
                  />
                </Field>
                <Field label="Company" htmlFor="settings-company">
                  <Input
                    id="settings-company"
                    value={settings.company}
                    onChange={(event) => update("company", event.target.value)}
                  />
                </Field>
                <Field label="Timezone" htmlFor="settings-timezone">
                  <Select
                    id="settings-timezone"
                    value={settings.timezone}
                    onChange={(event) => update("timezone", event.target.value)}
                  >
                    {timezones.map((timezone) => (
                      <option key={timezone} value={timezone}>
                        {timezone.replace("_", " ")}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="AI configuration"
              description="Used for resume parsing, summaries and candidate matching"
              action={
                settings.apiKey ? (
                  <Badge tone="green">Key saved</Badge>
                ) : (
                  <Badge tone="neutral">Not configured</Badge>
                )
              }
            />
            <CardBody className="space-y-4">
              <Field
                label="Gemini API key"
                htmlFor="settings-api-key"
                hint="Stored in this browser only. In production, set GEMINI_API_KEY on the Express server instead."
              >
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="settings-api-key"
                    type={showKey ? "text" : "password"}
                    value={settings.apiKey}
                    onChange={(event) => update("apiKey", event.target.value)}
                    placeholder="AIza..."
                    autoComplete="off"
                    spellCheck={false}
                    className="pr-11 pl-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((value) => !value)}
                    aria-label={showKey ? "Hide API key" : "Show API key"}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Field label="Model" htmlFor="settings-model">
                <Select
                  id="settings-model"
                  value={settings.model}
                  onChange={(event) => update("model", event.target.value)}
                >
                  {models.map((model) => (
                    <option key={model.value} value={model.value}>
                      {model.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="border-t border-slate-100 pt-1">
                <ToggleRow
                  label="Run AI screening automatically"
                  description="New applications are scored against the role requirements as soon as they arrive."
                  checked={settings.autoScreen}
                  onChange={(value) => update("autoScreen", value)}
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Notifications"
              description="Choose which recruiting updates you want to receive"
              action={<Bell className="h-4 w-4 text-slate-400" />}
            />
            <CardBody className="divide-y divide-slate-100 py-0">
              <ToggleRow
                label="New applications"
                description="Get an email when a candidate applies to one of your open roles."
                checked={settings.notifyNewApplications}
                onChange={(value) => update("notifyNewApplications", value)}
              />
              <ToggleRow
                label="Screening complete"
                description="Know when a batch of resumes has finished processing."
                checked={settings.notifyScreeningComplete}
                onChange={(value) => update("notifyScreeningComplete", value)}
              />
              <ToggleRow
                label="Interview reminders"
                description="A reminder 30 minutes before each scheduled interview."
                checked={settings.notifyInterviewReminders}
                onChange={(value) => update("notifyInterviewReminders", value)}
              />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="AI setup checklist" />
            <CardBody className="space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-2">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Check className="h-3 w-3" />
                </span>
                <p>Create a Gemini API key in Google AI Studio.</p>
              </div>
              <div className="flex items-start gap-2">
                <span
                  className={cn(
                    "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                    settings.apiKey
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-slate-100 text-slate-400",
                  )}
                >
                  <Check className="h-3 w-3" />
                </span>
                <p>Paste the key above and save your changes.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <Sparkles className="h-3 w-3" />
                </span>
                <p>Resume parsing and semantic matching arrive with the server integration.</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Workspace data" />
            <CardBody className="space-y-2 text-sm text-slate-600">
              <p>
                This workspace currently uses realistic sample data held in memory, so changes
                reset on refresh.
              </p>
              <p className="text-xs text-slate-500">
                Profile and AI settings are saved in your browser and persist between visits.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
