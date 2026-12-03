import { useEffect, useRef } from 'react';
import {
  ADS_CONFIG,
  isAdPlaceholder,
  isAndroidAdMobWrapperActive,
} from '../config/adsConfig';

interface AdsterraBannerProps {
  enabled?: boolean;
}

export function AdsterraBanner({ enabled = true }: AdsterraBannerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { enableWebAds, scriptUrl, placementId } = ADS_CONFIG.adsterra;
  const hasValidScriptUrl =
    !isAdPlaceholder(scriptUrl) &&
    (scriptUrl.startsWith('https://') || scriptUrl.startsWith('//'));
  const hasValidPlacementId = !isAdPlaceholder(placementId);

  const shouldRender =
    enabled &&
    enableWebAds &&
    hasValidScriptUrl &&
    hasValidPlacementId &&
    !isAndroidAdMobWrapperActive();

  useEffect(() => {
    if (!shouldRender || !containerRef.current) return;

    const host = containerRef.current;
    host.innerHTML = '';

    (
      window as unknown as {
        atOptions?: {
          key: string;
          format: string;
          height: number;
          width: number;
          params: Record<string, unknown>;
        };
      }
    ).atOptions = {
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

    host.appendChild(adScript);

    return () => {
      host.innerHTML = '';
    };
  }, [shouldRender, placementId, scriptUrl]);

  if (!shouldRender) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsor"
      className="mt-4 rounded-2xl bg-white border border-khaki/30 p-3 flex flex-col items-center justify-center gap-1.5"
    >
      <span className="text-[10px] font-medium uppercase tracking-wider text-cokelat/55">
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
