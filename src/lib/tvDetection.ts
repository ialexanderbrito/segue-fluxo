const TV_MODE_STORAGE_KEY = 'segue-fluxo-tv-mode';

/**
 * Assinaturas conhecidas de navegadores de Smart TVs e consoles de sala:
 * - Samsung Tizen / The Frame / SmartHub (Tizen, SMART-TV, SmartTV, Maple)
 * - LG webOS / NetCast (Web0S, webOS, NetCast)
 * - Android TV / Google TV / Sony Bravia / Fire TV / Nvidia Shield / Chromecast
 * - Apple TV, Roku, Hisense, Philips, TCL, Vizio, HbbTV, Opera TV, consoles
 */
const SMART_TV_UA_REGEX =
  /Tizen|SMART-TV|SmartTV|Maple|Web0S|webOS|NetCast|Android TV|GoogleTV|BRAVIA|AFTB|AFTS|AFTM|AFTT|AFTMM|AFTR|AFTKA|SHIELD|MIBOX|CrKey|HbbTV|Viera|Roku|AppleTV|Opera TV|CE-HTML|DTV|InettvBrowser|Hisense|Vizio|PlayStation|Xbox|Nintendo/i;

export function isSmartTvUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (SMART_TV_UA_REGEX.test(ua)) return true;

  // Samsung Tizen em alguns firmwares envia "SamsungBrowser" em Linux armv7l/aarch64 sem "Mobile"
  if (/SamsungBrowser/i.test(ua) && /TV|Large Screen/i.test(ua)) {
    return true;
  }

  return false;
}

export function getUrlTvOverride(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const tvParam = params.get('tv');
    if (tvParam === '1' || tvParam === 'true') return true;
    if (tvParam === '0' || tvParam === 'false') return false;
  } catch {
    // ignore URL parsing errors
  }
  return null;
}

export function getStoredTvPreference(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(TV_MODE_STORAGE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // Smart TVs em modo privado podem bloquear localStorage
  }
  return null;
}

export function saveTvPreference(enabled: boolean | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled === null) {
      window.localStorage.removeItem(TV_MODE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(TV_MODE_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Determina se o app deve iniciar em Modo TV:
 * 1. Query string (?tv=1 ou ?tv=0) tem prioridade máxima
 * 2. Preferência manual salva pelo usuário no navegador
 * 3. Detecção automática por User-Agent de Smart TV
 */
export function resolveInitialTvMode(): {
  isTvMode: boolean;
  isAutoDetectedTv: boolean;
} {
  const isAutoDetectedTv = isSmartTvUserAgent();
  const urlOverride = getUrlTvOverride();
  if (urlOverride !== null) {
    return { isTvMode: urlOverride, isAutoDetectedTv };
  }
  const stored = getStoredTvPreference();
  if (stored !== null) {
    return { isTvMode: stored, isAutoDetectedTv };
  }
  return { isTvMode: isAutoDetectedTv, isAutoDetectedTv };
}
