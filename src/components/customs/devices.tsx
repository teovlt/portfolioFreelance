import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Project } from "@/types/project";
import { isApp, projectScreens } from "@/utils/projects";

// The screenshots of one screen, stacked; only the one at `index` shows, the
// others fade out. A single image when the screen never changes.
const Shots = ({ srcs, index, alt, eager }: { srcs: string[]; index: number; alt: string; eager?: boolean }) => (
  <>
    {srcs.map((src, i) => (
      <img
        key={`${src}-${i}`}
        src={src}
        alt={i === index ? alt : ""}
        aria-hidden={i !== index}
        loading={eager && i === 0 ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className={cn("dv-shot", i === index && "is-on")}
      />
    ))}
  </>
);

// Makes a screen open its screenshot full screen
const Zoom = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="absolute inset-0 z-[4] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
  />
);

const Phone = ({
  srcs,
  index,
  alt,
  className,
  eager,
  zoom,
}: {
  srcs: string[];
  index: number;
  alt: string;
  className?: string;
  eager?: boolean;
  zoom?: { label: string; onClick: () => void };
}) => (
  <div className={cn("dv-phone", className)}>
    <div className="dv-viewport">
      <Shots srcs={srcs} index={index} alt={alt} eager={eager} />
      {zoom && <Zoom {...zoom} />}
    </div>
  </div>
);

const wrap = (i: number, n: number) => ((i % n) + n) % n;

// A website on a laptop, or an app on three phones (the current screen in
// the middle, its neighbours either side). With `animated`, every screenshot
// is loaded and `index` picks the one shown; without, a still. With
// `onOpen`, clicking a screen calls it with the index of the screenshot shown.
export const DeviceScene = ({
  project,
  index = 0,
  animated = false,
  showUrl = false,
  eager = false,
  onOpen,
  openLabel = "",
  className,
}: {
  project: Project;
  index?: number;
  animated?: boolean;
  showUrl?: boolean;
  eager?: boolean;
  onOpen?: (index: number) => void;
  openLabel?: string;
  className?: string;
}) => {
  const screens = projectScreens(project);
  const n = Math.max(screens.length, 1);
  const at = (offset: number) => screens[wrap(index + offset, n)] ?? { desktop: project.image, mobile: project.image };
  const alt = project.title;

  if (isApp(project)) {
    const phones = [
      { offset: -1, className: "dv-side dv-left" },
      { offset: 1, className: "dv-side dv-right" },
      { offset: 0, className: "dv-mid" },
    ];
    return (
      <div className={cn("dv-scene is-app aspect-[16/10] w-full", className)}>
        {phones.map(({ offset, className: position }) => {
          // Stills: the cover in the middle, the next screens either side
          const still = at(offset === 0 ? 0 : offset === -1 ? 1 : 2).mobile;
          return (
            <Phone
              key={offset}
              srcs={animated ? screens.map((s) => s.mobile) : [still]}
              index={animated ? wrap(index + offset, n) : 0}
              alt={offset === 0 ? alt : ""}
              className={position}
              eager={eager && offset === 0}
              zoom={onOpen && { label: openLabel, onClick: () => onOpen(wrap(index + offset, n)) }}
            />
          );
        })}
      </div>
    );
  }

  const host = project.liveLink?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return (
    <div className={cn("dv-scene is-web aspect-[16/10] w-full", className)}>
      <div className="dv-laptop">
        <div className="dv-laptop-screen">
          {showUrl && host && (
            <div className="dv-url" aria-hidden>
              <span>
                <Globe className="size-[1.1em]" />
                {host}
              </span>
            </div>
          )}
          <div className="dv-viewport">
            <Shots
              srcs={animated ? screens.map((s) => s.desktop) : [at(0).desktop]}
              index={animated ? wrap(index, n) : 0}
              alt={alt}
              eager={eager}
            />
            {onOpen && <Zoom label={openLabel} onClick={() => onOpen(wrap(index, n))} />}
          </div>
        </div>
        <div className="dv-laptop-base" />
      </div>
    </div>
  );
};
