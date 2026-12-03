import { useEffect, useRef, useState } from 'react';
import {
  ADS_CONFIG,
  isAndroidAdMobWrapperActive,
  isValidAdsterraConfig,
} from '../config/adsConfig';

interface AdsterraBannerProps {
  enabled?: boolean;
}

type AdsterraWindow = Window & {
  atOptions?: {
    key: string;
    format: string;
    height: number;
    width: number;
    params: Record<string, unknown>;
  };
};

export function AdsterraBanner({ enabled = true }: AdsterraBannerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [adLoadFailed, setAdLoadFailed] = useState(false);

  const scriptUrl = ADS_CONFIG.adsterra.scriptUrl.trim();
  const placementId = ADS_CONFIG.adsterra.placementId.trim();
  const shouldRender =
    enabled &&
    ADS_CONFIG.adsterra.enableWebAds &&
    isValidAdsterraConfig(scriptUrl, placementId) &&
    !isAndroidAdMobWrapperActive() &&
    !adLoadFailed;

  useEffect(() => {
    setAdLoadFailed(false);
  }, [scriptUrl, placementId, enabled]);

  useEffect(() => {
    if (!shouldRender || !containerRef.current) return;

    const host = containerRef.current;
    host.innerHTML = '';

    const win = window as AdsterraWindow;
    win.atOptions = {
      key: placementId,
      format: 'iframe',
      height: 50,
      width: 320,
      params: {},
    };

    const adScript = document.createElement('script');
    adScript.type = 'text/javascript';
    adScript.src = scriptUrl;
    adScript.async = true;
    adScript.setAttribute('data-cfasync', 'false');
    adScript.onerror = () => {
      setAdLoadFailed(true);
    };

    host.appendChild(adScript);

    return () => {
      host.innerHTML = '';
      delete win.atOptions;
    };
  }, [shouldRender, placementId, scriptUrl]);

  if (!shouldRender) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsor"
      className="mt-4 rounded-2xl bg-white dark:bg-[#241B18] border border-khaki/30 dark:border-[#3E2D26] p-3 flex flex-col items-center justify-center gap-1.5"
    >
      <span className="text-[10px] font-medium uppercase tracking-wider text-cokelat/55 dark:text-[#B8A39B]">
        Iklan
      </span>
      <div
        id={`container-${placementId}`}
        ref={containerRef}
        className="min-h-[50px] w-full max-w-[320px] flex items-center justify-center overflow-hidden"
      />
    </aside>
  );
}
