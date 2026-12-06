// Small choices the user makes, kept between visits. Storage can be blocked (e.g. private
// mode); then the choice lasts for this visit only.
export function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveSetting(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the app keeps working without it.
  }
}
