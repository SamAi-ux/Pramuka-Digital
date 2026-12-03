const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const ADS_CONFIG = {
  /**
   * OPSI A: AdMob (hanya dipakai jika web dibungkus ke APK/AAB Android).
   * Isi ID asli pada file AndroidManifest.xml & layout XML pembungkus Android,
   * atau lewat environment variable saat build wrapper.
   */
  androidAdMob: {
    appId: env.VITE_ADMOB_APP_ID || 'ADMOB_APP_ID_PLACEHOLDER',
    bannerUnitId:
      env.VITE_ADMOB_BANNER_UNIT_ID || 'ADMOB_BANNER_UNIT_ID_PLACEHOLDER',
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
    enableWebAds: env.VITE_ENABLE_WEB_ADS !== 'false',
    scriptUrl: env.VITE_ADSTERRA_SCRIPT_URL || 'ADSTERRA_SCRIPT_URL_PLACEHOLDER',
    placementId:
      env.VITE_ADSTERRA_PLACEMENT_ID || 'ADSTERRA_PLACEMENT_ID_PLACEHOLDER',
  },
} as const;

export function isAdPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || trimmed.includes('PLACEHOLDER');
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
