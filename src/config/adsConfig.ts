const rawEnableWebAds = import.meta.env?.VITE_ENABLE_WEB_ADS;
const rawAdsterraScriptUrl = import.meta.env?.VITE_ADSTERRA_SCRIPT_URL;
const rawAdsterraPlacementId = import.meta.env?.VITE_ADSTERRA_PLACEMENT_ID;
const rawAdMobAppId = import.meta.env?.VITE_ADMOB_APP_ID;
const rawAdMobBannerUnitId = import.meta.env?.VITE_ADMOB_BANNER_UNIT_ID;

const DEFAULT_ADSTERRA_SCRIPT_URL =
  'https://abscloud.org/1/cb16d104f220222479c0e959f7ad2dd1';
const DEFAULT_ADSTERRA_PLACEMENT_ID = 'db80ede8f4a6d32cfb5a68dfc06f648d';

function resolveEnv(rawValue: string | undefined, fallback: string): string {
  // Jika variabel lingkungan didefinisikan (termasuk string kosong ""), hormati nilainya.
  if (typeof rawValue === 'string') {
    return rawValue.trim();
  }
  return fallback;
}

/**
 * Spesifikasi tunggal iklan yang diizinkan di Pramuka Digital:
 * hanya SATU banner kecil 320x50 di bagian bawah layar.
 */
export const BANNER_AD_SPEC = {
  format: 'iframe' as const,
  adMobFormat: 'BANNER' as const,
  width: 320,
  height: 50,
} as const;

/**
 * Unit ID Uji Resmi Google AdMob (Android) untuk verifikasi development/APK debug.
 * Jangan dipakai untuk rilis produksi; isi VITE_ADMOB_APP_ID & VITE_ADMOB_BANNER_UNIT_ID asli.
 */
export const ADMOB_TEST_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
} as const;

const BLOCKED_AD_FORMAT_PATTERNS = [
  'popunder',
  'pop-under',
  'pop_under',
  'interstitial',
  'fullscreen',
  'socialbar',
  'social-bar',
  'social_bar',
  'native',
  'smartlink',
  'directlink',
  'direct-link',
];

const DEFAULT_ADMOB_APP_ID = 'ca-app-pub-5927777649196975~5430245367';
const DEFAULT_ADMOB_BANNER_UNIT_ID = 'ca-app-pub-5927777649196975/9096876257';

export const ADS_CONFIG = {
  /**
   * OPSI A: AdMob Banner Android (hanya aktif saat dibungkus ke APK Android).
   * Diatur melalui:
   * - VITE_ADMOB_APP_ID ("ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy")
   * - VITE_ADMOB_BANNER_UNIT_ID ("ca-app-pub-xxxxxxxxxxxxxxxx/zzzzzzzzzz")
   */
  androidAdMob: {
    appId: resolveEnv(rawAdMobAppId, DEFAULT_ADMOB_APP_ID),
    bannerUnitId: resolveEnv(rawAdMobBannerUnitId, DEFAULT_ADMOB_BANNER_UNIT_ID),
    wrapperUserAgentMarker: 'PramukaWrapperAdMob',
  },

  /**
   * OPSI B: Banner Web / PWA (Adsterra 320x50 saja).
   * Diatur melalui:
   * - VITE_ENABLE_WEB_ADS ("true" / "false")
   * - VITE_ADSTERRA_SCRIPT_URL
   * - VITE_ADSTERRA_PLACEMENT_ID
   */
  adsterra: {
    enableWebAds: rawEnableWebAds?.trim().toLowerCase() !== 'false',
    scriptUrl: resolveEnv(rawAdsterraScriptUrl, DEFAULT_ADSTERRA_SCRIPT_URL),
    placementId: resolveEnv(rawAdsterraPlacementId, DEFAULT_ADSTERRA_PLACEMENT_ID),
  },
} as const;

export function isAdPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  return !trimmed || trimmed.toUpperCase().includes('PLACEHOLDER');
}

export function isBlockedAdFormatUrl(scriptUrl: string): boolean {
  const lower = scriptUrl.trim().toLowerCase();
  return BLOCKED_AD_FORMAT_PATTERNS.some((pattern) => lower.includes(pattern));
}

export function isValidAdsterraConfig(
  scriptUrl = ADS_CONFIG.adsterra.scriptUrl,
  placementId = ADS_CONFIG.adsterra.placementId
): boolean {
  const cleanUrl = scriptUrl.trim();
  const cleanId = placementId.trim();

  if (isAdPlaceholder(cleanUrl) || isAdPlaceholder(cleanId)) {
    return false;
  }

  // Tolak format iklan selain banner (pop-under, interstitial, social bar, native, smartlink)
  if (isBlockedAdFormatUrl(cleanUrl)) {
    return false;
  }

  // Pastikan placement ID hanya karakter aman
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(cleanId)) {
    return false;
  }

  try {
    const parsed = new URL(cleanUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidAdMobAppId(appId = ADS_CONFIG.androidAdMob.appId): boolean {
  const clean = appId.trim();
  if (isAdPlaceholder(clean)) return false;
  return /^ca-app-pub-\d{16}~\d{10}$/.test(clean);
}

export function isValidAdMobBannerUnitId(
  unitId = ADS_CONFIG.androidAdMob.bannerUnitId
): boolean {
  const clean = unitId.trim();
  if (isAdPlaceholder(clean)) return false;
  return /^ca-app-pub-\d{16}\/\d{10}$/.test(clean);
}

export function isValidAdMobConfig(
  appId = ADS_CONFIG.androidAdMob.appId,
  unitId = ADS_CONFIG.androidAdMob.bannerUnitId
): boolean {
  return isValidAdMobAppId(appId) && isValidAdMobBannerUnitId(unitId);
}

type AdMobBridgeWindow = Window & {
  __PRAMUKA_ADMOB_ACTIVE__?: boolean;
  PramukaAdMob?: unknown;
  AndroidAdMob?: unknown;
  Capacitor?: {
    Plugins?: {
      AdMob?: unknown;
    };
  };
};

export function isAndroidAdMobWrapperActive(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as AdMobBridgeWindow;
  const ua = win.navigator.userAgent || '';
  const hasGlobalFlag = Boolean(win.__PRAMUKA_ADMOB_ACTIVE__);
  const hasNativeBridge = Boolean(
    win.PramukaAdMob || win.AndroidAdMob || win.Capacitor?.Plugins?.AdMob
  );

  return (
    hasGlobalFlag ||
    hasNativeBridge ||
    ua.includes(ADS_CONFIG.androidAdMob.wrapperUserAgentMarker)
  );
}
