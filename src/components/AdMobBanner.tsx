import { useEffect } from 'react';
import {
  ADMOB_TEST_IDS,
  ADS_CONFIG,
  BANNER_AD_SPEC,
  isAndroidAdMobWrapperActive,
  isValidAdMobBannerUnitId,
} from '../config/adsConfig';

interface AdMobBannerProps {
  enabled?: boolean;
  hidden?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
}

interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  showBanner?: (options: {
    adId: string;
    adSize: 'BANNER';
    position: 'BOTTOM_CENTER';
    margin?: number;
    isTesting?: boolean;
  }) => Promise<void>;
  hideBanner?: () => Promise<void>;
}

interface AndroidNativeAdMobInterface {
  showBanner?: (
    unitId: string,
    position?: string,
    width?: number,
    height?: number
  ) => void;
  hideBanner?: () => void;
}

type AdMobHostWindow = Window & {
  PramukaAdMob?: AndroidNativeAdMobInterface;
  AndroidAdMob?: AndroidNativeAdMobInterface;
  Capacitor?: {
    Plugins?: {
      AdMob?: CapacitorAdMobPlugin;
    };
  };
};

// Singleton modul agar inisialisasi & pemanggilan banner AdMob tidak berulang
let capacitorInitialized = false;
let lastDispatchedState: string | null = null;

/**
 * Jembatan SATU unit iklan AdMob Banner (320x50, posisi bawah di atas BottomNav)
 * untuk wrapper Android APK (Capacitor AdMob atau Android WebView JavascriptInterface).
 * Di browser web biasa, komponen ini tidak menampilkan apa pun dan tidak memakan ruang.
 */
export function AdMobBanner({
  enabled = true,
  hidden = false,
  onVisibilityChange,
}: AdMobBannerProps) {
  const appId = ADS_CONFIG.androidAdMob.appId.trim();
  const bannerUnitId = ADS_CONFIG.androidAdMob.bannerUnitId.trim();
  const isWrapper = isAndroidAdMobWrapperActive();
  const isUnitValid = isValidAdMobBannerUnitId(bannerUnitId);

  const usesOverlayPlugin =
    typeof window !== 'undefined' &&
    Boolean((window as AdMobHostWindow).Capacitor?.Plugins?.AdMob);

  const shouldReserveWebViewPadding =
    enabled && !hidden && isWrapper && isUnitValid && usesOverlayPlugin;

  useEffect(() => {
    onVisibilityChange?.(shouldReserveWebViewPadding);
  }, [shouldReserveWebViewPadding, onVisibilityChange]);

  useEffect(() => {
    if (!isWrapper || !isUnitValid || !enabled) {
      return;
    }

    const win = window as AdMobHostWindow;
    const action: 'show' | 'hide' = hidden ? 'hide' : 'show';
    const stateSignature = `${action}:${bannerUnitId}`;

    if (lastDispatchedState === stateSignature) {
      return;
    }
    lastDispatchedState = stateSignature;

    const capacitorAdMob = win.Capacitor?.Plugins?.AdMob;
    const nativeInterface = win.PramukaAdMob || win.AndroidAdMob;

    if (action === 'show') {
      if (capacitorAdMob?.showBanner) {
        const initPromise =
          !capacitorInitialized && capacitorAdMob.initialize
            ? capacitorAdMob.initialize({ initializeForTesting: false }).then(() => {
                capacitorInitialized = true;
              })
            : Promise.resolve();

        void initPromise
          .then(() =>
            capacitorAdMob.showBanner?.({
              adId: bannerUnitId,
              adSize: BANNER_AD_SPEC.adMobFormat,
              position: 'BOTTOM_CENTER',
              margin: 64,
              isTesting: bannerUnitId === ADMOB_TEST_IDS.bannerUnitId,
            })
          )
          .catch(() => {
            onVisibilityChange?.(false);
          });
      } else if (nativeInterface?.showBanner) {
        try {
          nativeInterface.showBanner(
            bannerUnitId,
            'bottom',
            BANNER_AD_SPEC.width,
            BANNER_AD_SPEC.height
          );
        } catch {
          onVisibilityChange?.(false);
        }
      }
    } else {
      if (capacitorAdMob?.hideBanner) {
        void capacitorAdMob.hideBanner().catch(() => {});
      }
      if (nativeInterface?.hideBanner) {
        try {
          nativeInterface.hideBanner();
        } catch {
          // Abaikan error bridge saat menyembunyikan banner
        }
      }
    }

    window.dispatchEvent(
      new CustomEvent('pramuka:admob-banner', {
        detail: {
          action,
          appId,
          bannerUnitId,
          format: BANNER_AD_SPEC.adMobFormat,
          width: BANNER_AD_SPEC.width,
          height: BANNER_AD_SPEC.height,
          marginBottomPx: 64,
        },
      })
    );
  }, [appId, bannerUnitId, enabled, hidden, isUnitValid, isWrapper, onVisibilityChange]);

  // AdMob merender tampilan iklan native di Android, sehingga tidak perlu elemen DOM di browser.
  return null;
}
