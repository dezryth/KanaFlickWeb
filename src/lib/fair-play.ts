// Browser signals are a best-effort device check. They cannot identify the IME.
export function mobileBrowser(ua: string): boolean {
  return /iPhone|iPod|iPad|Android/i.test(ua) && !/Windows NT|CrOS/i.test(ua);
}

export function canCompete(): boolean {
  return navigator.maxTouchPoints > 0 && mobileBrowser(navigator.userAgent);
}

export const FAIR_PLAY_KEY = "kanaflick.flick-agreement.v1";
