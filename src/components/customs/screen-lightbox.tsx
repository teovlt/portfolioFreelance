import { useEffect, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

// A project's screenshots full screen: arrows, keyboard or a swipe to move
// through them, the cross, Escape or a click beside the photo to close
export const ScreenLightbox = ({
  srcs,
  index,
  alt,
  tall = false,
  onIndexChange,
  onClose,
}: {
  srcs: string[];
  // The photo shown, or null when closed
  index: number | null;
  alt: string;
  // Phone screenshots: framed taller and narrower
  tall?: boolean;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  const count = srcs.length;
  const several = count > 1;
  const open = index !== null;
  // Direction of the last move, so the next photo slides in from the right side
  const [direction, setDirection] = useState<1 | -1>(1);

  const go = (step: 1 | -1) => {
    if (index === null) return;
    setDirection(step);
    onIndexChange((((index + step) % count) + count) % count);
  };

  useEffect(() => {
    if (!open || !several) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onPanEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) < 50 || Math.abs(info.offset.x) < Math.abs(info.offset.y)) return;
    go(info.offset.x < 0 ? 1 : -1);
  };

  // Only a click on the backdrop itself closes, not one on the photo or a button
  const closeOnBackdrop = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const button =
    "flex size-11 sm:size-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onClick={closeOnBackdrop}
          className="fixed inset-0 z-50 flex items-center justify-center px-3 py-16 sm:px-20 sm:py-14 focus:outline-none"
        >
          <DialogPrimitive.Title className="sr-only">{alt}</DialogPrimitive.Title>

          {index !== null && (
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.img
                key={index}
                src={srcs[index]}
                alt={`${alt} — ${t("a11y.photoN", { n: index + 1, total: count })}`}
                draggable={false}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ opacity: 0, x: d * 40 }),
                  center: { opacity: 1, x: 0 },
                  exit: (d: number) => ({ opacity: 0, x: d * -40 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25, ease: "easeOut" }}
                onPanEnd={several ? onPanEnd : undefined}
                style={{ touchAction: "pan-y" }}
                className={cn("max-h-full max-w-full select-none rounded-lg object-contain shadow-2xl", tall && "rounded-[1.25rem]")}
              />
            </AnimatePresence>
          )}

          <DialogPrimitive.Close aria-label={t("a11y.closePhoto")} className={cn(button, "absolute right-3 top-3 sm:right-5 sm:top-5")}>
            <X className="size-5" />
          </DialogPrimitive.Close>

          {several && index !== null && (
            <>
              <button
                type="button"
                aria-label={t("a11y.prevPhoto")}
                onClick={() => go(-1)}
                className={cn(button, "absolute left-3 bottom-4 sm:bottom-auto sm:left-5 sm:top-1/2 sm:-translate-y-1/2")}
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label={t("a11y.nextPhoto")}
                onClick={() => go(1)}
                className={cn(button, "absolute right-3 bottom-4 sm:bottom-auto sm:right-5 sm:top-1/2 sm:-translate-y-1/2")}
              >
                <ChevronRight className="size-5" />
              </button>
              <span className="pointer-events-none absolute bottom-7 left-1/2 -translate-x-1/2 text-sm tabular-nums text-white/70 sm:bottom-5">
                <b className="font-semibold text-white">{index + 1}</b> / {count}
              </span>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
