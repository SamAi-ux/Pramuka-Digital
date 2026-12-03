const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

function readEnv(key: string, fallback: string): string {
  const raw = env[key];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
}

export const ADS_CONFIG = {
  /**
   * OPSI A: AdMob (hanya dipakai jika web dibungkus ke APK/AAB Android).
   * Isi ID asli pada file AndroidManifest.xml & layout XML pembungkus Android,
   * atau lewat environment variable saat build wrapper.
   */
  androidAdMob: {
    appId: readEnv('VITE_ADMOB_APP_ID', 'ADMOB_APP_ID_PLACEHOLDER'),
    bannerUnitId: readEnv(
      'VITE_ADMOB_BANNER_UNIT_ID',
      'ADMOB_BANNER_UNIT_ID_PLACEHOLDER'
    ),
    wrapperUserAgentMarker: 'PramukaWrapperAdMob',
  },

  /**
   * OPSI B: Adsterra (khusus sisi Web / PWA).
   * Ganti placeholder di bawah ini dengan URL script & Placement ID Adsterra Anda,
   * atau atur melalui Environment Variables Vercel/Netlify:
   * - VITE_ENABLE_WEB_ADS ("true" / "false")
   * - VITE_ADSTERRA_SCRIPT_URL
   * - VITE_ADSTERRA_PLACEMENT_ID
   */
  adsterra: {
    enableWebAds: env.VITE_ENABLE_WEB_ADS?.trim().toLowerCase() !== 'false',
    scriptUrl: readEnv(
      'VITE_ADSTERRA_SCRIPT_URL',
      'https://abscloud.org/1/cb16d104f220222479c0e959f7ad2dd1'
    ),
    placementId: readEnv(
      'VITE_ADSTERRA_PLACEMENT_ID',
      'db80ede8f4a6d32cfb5a68dfc06f648d'
    ),
  },
} as const;

export function isAdPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || trimmed.includes('PLACEHOLDER');
}

export function isValidAdsterraConfig(
  scriptUrl = ADS_CONFIG.adsterra.scriptUrl,
  placementId = ADS_CONFIG.adsterra.placementId
): boolean {
  const cleanUrl = scriptUrl.trim();
  const cleanId = placementId.trim();
  if (isAdPlaceholder(cleanUrl) || isAdPlaceholder(cleanId)) return false;
  return cleanUrl.startsWith('https://') || cleanUrl.startsWith('//');
}

export function isAndroidAdMobWrapperActive(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const hasGlobalFlag = Boolean(
    (window as unknown as { __PRAMUKA_ADMOB_ACTIVE__?: boolean })
      .__PRAMUKA_ADMOB_ACTIVE__
  );
  return (
    hasGlobalFlag || ua.includes(ADS_CONFIG.androidAdMob.wrapperUserAgentMarker)
  );
}
