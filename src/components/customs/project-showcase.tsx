import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { DeviceScene } from "@/components/customs/devices";
import { ScreenLightbox } from "@/components/customs/screen-lightbox";
import { useAutoplay } from "@/hooks/useAutoplay";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/project";
import { isApp, projectColor, projectScreens } from "@/utils/projects";

const DELAY = 5000;

// The top of a case study: the project on its devices (a laptop for a site,
// three phones for an app), every screen changing at once. It moves on by
// itself, and with the arrows, the progress bar, a swipe or the keyboard.
export const ProjectShowcase = ({ project }: { project: Project }) => {
  const { t } = useTranslation();
  const screens = projectScreens(project);
  const count = screens.length;
  const several = count > 1;
  const app = isApp(project);
  const [index, setIndex] = useState(0);
  // The screenshot open full screen, if any
  const [zoomed, setZoomed] = useState<number | null>(null);
  // A swipe ends with a click on the screen: it mustn't open the photo
  const swipedAt = useRef(0);

  const go = useCallback((target: number) => setIndex(((target % count) + count) % count), [count]);
  // Depends on `index` so the autoplay timer restarts after a manual change
  const advance = useCallback(() => go(index + 1), [go, index]);
  const { isPaused, liveMode, togglePause, holdProps } = useAutoplay(advance, DELAY, several && zoomed === null);
  const playing = liveMode === "off";

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") go(index - 1);
    if (e.key === "ArrowRight") go(index + 1);
  };
  const onPanEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) < 50 || Math.abs(info.offset.x) < Math.abs(info.offset.y)) return;
    swipedAt.current = Date.now();
    go(index + (info.offset.x < 0 ? 1 : -1));
  };

  const open = (i: number) => {
    if (Date.now() - swipedAt.current < 400) return;
    setZoomed(i);
  };

  const button =
    "flex size-11 items-center justify-center rounded-full border border-foreground/15 bg-card transition-colors hover:bg-foreground hover:text-background";

  // The lightbox sits beside the carousel, not in it: its keys, clicks and
  // swipes would otherwise bubble up (through the portal) to the carousel's
  return (
    <>
      <div
        {...holdProps}
        role={several ? "region" : undefined}
        aria-roledescription={several ? "carousel" : undefined}
        aria-label={project.title}
        onKeyDown={onKeyDown}
      >
        <motion.div
          onPanEnd={several ? onPanEnd : undefined}
          style={
            {
              "--pc": projectColor(project),
              background: "radial-gradient(90% 80% at 30% 0%, color-mix(in srgb, var(--pc) 18%, hsl(var(--muted))), hsl(var(--muted)))",
              touchAction: "pan-y",
            } as CSSProperties
          }
          className="rounded-[22px] px-[4%] pb-[5%] pt-[7%] sm:rounded-[32px] sm:px-[6%] sm:pb-[3%] sm:pt-[5%]"
        >
          <div aria-live={liveMode} className="mx-auto max-w-[1000px]">
            <DeviceScene
              project={project}
              index={index}
              animated
              showUrl
              eager
              onOpen={open}
              openLabel={t("a11y.openPhoto")}
              className={cn(app ? "aspect-[5/4]" : "aspect-[16/10.4]")}
            />
          </div>
        </motion.div>

        {several && (
          <div className="mx-auto mt-6 flex max-w-[1000px] items-center justify-between gap-4">
            <span className="hidden text-sm text-muted-foreground sm:block">
              <b className="font-semibold text-foreground">{index + 1}</b> / {count}
            </span>
            {/* One segment per screen: the current one fills up until the next change */}
            <div className="flex flex-1 gap-1.5 sm:max-w-[260px]">
              {Array.from({ length: count }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={t("a11y.photoN", { n: i + 1, total: count })}
                  aria-current={i === index ? "true" : undefined}
                  className="flex-1 py-2"
                >
                  <span className="block h-1 overflow-hidden rounded-full bg-foreground/15">
                    <span
                      key={i === index ? `on-${index}` : "off"}
                      className="block h-full origin-left bg-foreground"
                      style={{
                        transform: i < index ? "none" : "scaleX(0)",
                        animation: i === index ? `dv-fill ${DELAY}ms linear forwards` : undefined,
                        animationPlayState: playing ? "running" : "paused",
                      }}
                    />
                  </span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" aria-label={t("a11y.prevPhoto")} onClick={() => go(index - 1)} className={button}>
                <ChevronLeft className="size-[18px]" />
              </button>
              <button
                type="button"
                aria-label={t(isPaused ? "a11y.playSlides" : "a11y.pauseSlides")}
                onClick={togglePause}
                className={button}
              >
                {isPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
              </button>
              <button type="button" aria-label={t("a11y.nextPhoto")} onClick={() => go(index + 1)} className={button}>
                <ChevronRight className="size-[18px]" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ScreenLightbox
        srcs={screens.map((s) => (app ? s.mobile : s.desktop))}
        index={zoomed}
        alt={project.title}
        tall={app}
        onIndexChange={(i) => {
          setZoomed(i);
          // Back on the page, the devices show the last photo seen
          go(i);
        }}
        onClose={() => setZoomed(null)}
      />
    </>
  );
};
