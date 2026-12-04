import { useEffect, useRef, useState } from 'react';
import {
  ADS_CONFIG,
  BANNER_AD_SPEC,
  isAndroidAdMobWrapperActive,
  isValidAdsterraConfig,
} from '../config/adsConfig';

interface AdsterraBannerProps {
  enabled?: boolean;
  hidden?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
}

type AdsterraWindow = Window & {
  atOptions?: {
    key: string;
    format: typeof BANNER_AD_SPEC.format;
    height: typeof BANNER_AD_SPEC.height;
    width: typeof BANNER_AD_SPEC.width;
    params: Record<string, unknown>;
  };
};

// State singleton tingkat modul agar skrip hanya dimuat SATU kali
// meskipun komponen mengalami remount atau StrictMode double-effect.
let activeBannerSignature: string | null = null;
let bannerRuntimeStatus: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';

function hasVisibleCreative(host: HTMLElement): boolean {
  const creativeNodes = host.querySelectorAll('iframe, img, ins, a, div, object, embed');
  for (const node of creativeNodes) {
    if (node instanceof HTMLElement) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return true;
      }
      // Di lingkungan uji/DOM non-layout tanpa getBoundingClientRect > 0, cukup cek elemen iframe/img non-script
      if (node.tagName === 'IFRAME' || node.tagName === 'IMG') {
        return true;
      }
    }
  }
  return false;
}

function isUnauthorizedBodyAdOverlay(node: HTMLElement): boolean {
  if (node.id === 'root' || node.closest('#root')) return false;
  if (node.dataset.pramukaAllowed === 'true') return false;

  const style = window.getComputedStyle(node);
  const tag = node.tagName;
  const isFixedOrOverlay =
    style.position === 'fixed' ||
    (style.position === 'absolute' && parseInt(style.zIndex || '0', 10) >= 999);
  const isForeignIframe = tag === 'IFRAME';

  return isFixedOrOverlay || isForeignIframe;
}

export function AdsterraBanner({
  enabled = true,
  hidden = false,
  onVisibilityChange,
}: AdsterraBannerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const scriptUrl = ADS_CONFIG.adsterra.scriptUrl.trim();
  const placementId = ADS_CONFIG.adsterra.placementId.trim();
  const signature = `${placementId}::${scriptUrl}`;

  const isConfigValid =
    enabled &&
    ADS_CONFIG.adsterra.enableWebAds &&
    isValidAdsterraConfig(scriptUrl, placementId) &&
    !isAndroidAdMobWrapperActive();

  const [adFailed, setAdFailed] = useState<boolean>(
    () => bannerRuntimeStatus === 'failed' && activeBannerSignature === signature
  );

  const shouldRenderDom = isConfigValid && !adFailed;
  const isVisible = shouldRenderDom && !hidden;

  useEffect(() => {
    onVisibilityChange?.(isVisible);
  }, [isVisible, onVisibilityChange]);

  useEffect(() => {
    if (!isConfigValid) {
      setAdFailed(false);
      return;
    }

    if (activeBannerSignature !== signature) {
      activeBannerSignature = signature;
      bannerRuntimeStatus = 'idle';
      setAdFailed(false);
    } else if (bannerRuntimeStatus === 'failed') {
      setAdFailed(true);
    }
  }, [isConfigValid, signature]);

  useEffect(() => {
    if (!shouldRenderDom || !containerRef.current) return;

    const host = containerRef.current;

    // Blokir elemen iklan non-banner (interstitial/social bar/overlay) yang menyusup ke document.body
    const bodyObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const added of mutation.addedNodes) {
          if (added instanceof HTMLElement && isUnauthorizedBodyAdOverlay(added)) {
            added.remove();
          }
        }
      }
    });
    bodyObserver.observe(document.body, { childList: true });

    // Cegah pemuatan skrip ganda jika skrip dengan signature yang sama sudah dimuat
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-pramuka-banner-sig="${CSS.escape(signature)}"]`
    );

    if (existingScript || host.dataset.bannerSig === signature) {
      if (bannerRuntimeStatus === 'failed') {
        setAdFailed(true);
      }
      return () => {
        bodyObserver.disconnect();
      };
    }

    // Bersihkan sisa slot lama hanya bila signature berbeda
    host.innerHTML = '';
    host.dataset.bannerSig = signature;
    activeBannerSignature = signature;
    bannerRuntimeStatus = 'loading';

    const win = window as AdsterraWindow;
    win.atOptions = {
      key: placementId,
      format: BANNER_AD_SPEC.format,
      height: BANNER_AD_SPEC.height,
      width: BANNER_AD_SPEC.width,
      params: {},
    };

    let emptyCheckTimer: number | undefined;

    const markFailed = () => {
      bannerRuntimeStatus = 'failed';
      host.innerHTML = '';
      delete host.dataset.bannerSig;
      setAdFailed(true);
    };

    const adScript = document.createElement('script');
    adScript.type = 'text/javascript';
    adScript.src = scriptUrl;
    adScript.async = true;
    adScript.setAttribute('data-cfasync', 'false');
    adScript.setAttribute('data-pramuka-banner-script', 'true');
    adScript.setAttribute('data-pramuka-banner-sig', signature);

    adScript.onload = () => {
      emptyCheckTimer = window.setTimeout(() => {
        if (hasVisibleCreative(host)) {
          bannerRuntimeStatus = 'ready';
        } else {
          markFailed();
        }
      }, 4500);
    };

    adScript.onerror = () => {
      if (emptyCheckTimer !== undefined) {
        window.clearTimeout(emptyCheckTimer);
      }
      markFailed();
    };

    host.appendChild(adScript);

    return () => {
      bodyObserver.disconnect();
      if (emptyCheckTimer !== undefined) {
        window.clearTimeout(emptyCheckTimer);
      }
    };
  }, [shouldRenderDom, placementId, scriptUrl, signature]);

  if (!shouldRenderDom) {
    return null;
  }

  return (
    <aside
      aria-label="Iklan Banner Bawah"
      className={
        hidden
          ? 'hidden'
          : 'fixed bottom-16 left-0 right-0 z-30 bg-[#FAF8F5]/95 dark:bg-[#181210]/95 backdrop-blur-sm border-t border-[#A1887F]/25 dark:border-[#3E2D26] py-1.5 px-2 flex items-center justify-center'
      }
    >
      <div
        id={`container-${placementId}`}
        ref={containerRef}
        className="w-[320px] max-w-full h-[50px] overflow-hidden relative isolate flex items-center justify-center"
      />
    </aside>
  );
}
