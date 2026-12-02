export const SETTINGS_STORAGE_KEY = "hirely.settings";

export interface StoredSettings {
  apiKey?: string;
  model?: string;
}

/** Reads the AI configuration saved on the Settings page. */
export function getStoredSettings(): StoredSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSettings) : {};
  } catch {
    return {};
  }
}
