import { lazy, Suspense, useEffect, useState } from "react";

// The shader only arrives once the page is idle: it must never delay the hero
const SideRays = lazy(() => import("@/components/customs/side-rays"));

// "229 85% 56%" (a theme variable) → "#3b5bf0", the format SideRays reads
const hslVarToHex = (value: string) => {
  const [h, s, l] = value.trim().split(/[\s,]+/).map(parseFloat);
  if ([h, s, l].some(Number.isNaN)) return "#ffffff";
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
};

type Palette = { primary: string; accent: string; dark: boolean };

const readPalette = (): Palette => {
  const root = document.documentElement;
  const css = getComputedStyle(root);
  return {
    primary: hslVarToHex(css.getPropertyValue("--primary")),
    accent: hslVarToHex(css.getPropertyValue("--accent")),
    dark: root.classList.contains("dark"),
  };
};

/**
 * Soft light rays falling from the top-right corner behind the whole public
 * site, tinted with the current theme's primary and accent colours. They
 * follow light/dark mode and the trade pages' palettes (classes on <html>).
 */
export const SiteRays = () => {
  const [ready, setReady] = useState(false);
  const [palette, setPalette] = useState<Palette | null>(null);

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setReady(true));
    return () => cancel(id);
  }, []);

  useEffect(() => {
    const update = () => setPalette(readPalette());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  if (!ready || !palette) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none">
      <Suspense fallback={null}>
        <SideRays
          rayColor1={palette.accent}
          rayColor2={palette.primary}
          blend={0.55}
          origin="top-right"
          speed={1.6}
          intensity={palette.dark ? 1.55 : 1.25}
          spread={1.9}
          density={4}
          sharpness={0.35}
          falloff={1.65}
          glow={0.7}
          followMouse
          mouseInfluence={0.4}
          lightMode={!palette.dark}
          opacity={palette.dark ? 0.75 : 0.52}
          maxDevicePixelRatio={1}
        />
      </Suspense>
    </div>
  );
};
