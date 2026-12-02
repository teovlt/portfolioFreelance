import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Calendar, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { useCallback, useMemo, useState } from "react";
import { useAutoplay } from "@/hooks/useAutoplay";
import { useLocalize, usePublicContent } from "@/hooks/usePublicContent";
import type { Photo } from "@/types/content";
import type { Project } from "@/types/project";

const swipeConfidenceThreshold = 10000;
const swipePower = (offset: number, velocity: number) => Math.abs(offset) * velocity;

const slideVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? "100%" : "-100%", opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? "-100%" : "100%", opacity: 0 }),
};

export const About = () => {
  const { t } = useTranslation();
  const localize = useLocalize();
  const { data: photos } = usePublicContent<Photo[]>("/photos", []);
  // The listing also carries the hero photo when it's hidden from the carousel
  const aboutPhotos = useMemo(() => photos.filter((p) => p.visible), [photos]);
  // The projects published in the admin, the ones listed in the section above
  const { data: projects, isLoading: projectsLoading } = usePublicContent<Project[]>("/projects", []);
  const [[page, direction], setPage] = useState([0, 0]);
  const photoIndex = aboutPhotos.length ? ((page % aboutPhotos.length) + aboutPhotos.length) % aboutPhotos.length : 0;
  const photo = aboutPhotos[photoIndex];

  const paginate = (newDirection: number) => {
    setPage(([prevPage]) => [prevPage + newDirection, newDirection]);
  };
  const advance = useCallback(() => paginate(1), []);
  const hasSeveral = aboutPhotos.length > 1;
  const { isPaused, liveMode, togglePause, holdProps } = useAutoplay(advance, 4000, hasSeveral);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const swipe = swipePower(info.offset.x, info.velocity.x);
    if (swipe < -swipeConfidenceThreshold) {
      paginate(1);
    } else if (swipe > swipeConfidenceThreshold) {
      paginate(-1);
    }
  };

  const skills = ["React", "Next.js", "TypeScript", "Node.js", "PostgreSQL", "MongoDB", "Tailwind CSS", "Docker", "Vercel", "Git"];

  const quickFacts = [
    { value: "4+", label: t("about.quick.experience") },
    ...(projectsLoading || projects.length
      ? [{ value: projectsLoading ? "–" : String(projects.length), label: t("about.quick.projects", { count: projects.length }) }]
      : []),
    { value: t("about.quick.deliveryValue"), label: t("about.quick.delivery") },
    { value: "24h", label: t("about.quick.response") },
  ];

  const sectionVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.15 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
  };

  return (
    <motion.section
      id="about-section"
      className="py-24 sm:py-32"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={sectionVariants}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div>
          <motion.p variants={itemVariants} className="eyebrow mb-4">
            {t("about.eyebrow")}
          </motion.p>

          <motion.h2 variants={itemVariants} className="text-4xl md:text-5xl mb-16 max-w-xl">
            {t("about.title")} <span className="font-serif italic font-medium">{t("about.me")}</span>
          </motion.h2>

          <div className="grid lg:grid-cols-[minmax(0,380px)_1fr] gap-16 items-start">
            {/* Photo et infos */}
            <motion.div variants={itemVariants}>
              <div
                {...holdProps}
                role="region"
                aria-roledescription="carousel"
                aria-label={t("about.eyebrow")}
                className="relative w-full max-w-sm mx-auto lg:mx-0"
              >
                <div className="absolute -bottom-3 -right-3 sm:-bottom-5 sm:-right-5 w-full h-full rounded-2xl bg-accent -z-10" />
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  aria-live={liveMode}
                  className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border bg-muted shadow-sm"
                >
                  <AnimatePresence initial={false} custom={direction} mode="popLayout">
                    {photo && (
                      <motion.img
                        key={page}
                        src={photo.src}
                        alt={localize(photo.alt)}
                        aria-roledescription="slide"
                        aria-label={`${t("a11y.photoN", { n: photoIndex + 1, total: aboutPhotos.length })} : ${localize(photo.alt)}`}
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
                        drag={aboutPhotos.length > 1 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={1}
                        onDragEnd={handleDragEnd}
                        className="absolute inset-0 object-cover w-full h-full rounded-2xl cursor-grab active:cursor-grabbing"
                        style={{ objectPosition: photo.position }}
                      />
                    )}
                  </AnimatePresence>
                  {/* Swiping isn't possible from a keyboard or screen reader */}
                  {hasSeveral && (
                    <div className="absolute bottom-3 right-3 z-10 flex gap-1.5">
                      {[
                        { label: t("a11y.prevPhoto"), icon: ChevronLeft, onClick: () => paginate(-1) },
                        {
                          label: t(isPaused ? "a11y.playSlides" : "a11y.pauseSlides"),
                          icon: isPaused ? Play : Pause,
                          onClick: togglePause,
                        },
                        { label: t("a11y.nextPhoto"), icon: ChevronRight, onClick: () => paginate(1) },
                      ].map(({ label, icon: Icon, onClick }) => (
                        <button
                          key={label}
                          type="button"
                          aria-label={label}
                          onClick={onClick}
                          className="w-8 h-8 rounded-full bg-background/80 backdrop-blur-sm text-foreground flex items-center justify-center shadow-sm hover:bg-background transition-colors"
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 mt-8 max-w-sm mx-auto lg:mx-0">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>{t("about.location")}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>{t("about.availability")}</span>
                </div>
              </div>
            </motion.div>

            {/* Description et détails */}
            <motion.div className="space-y-12" variants={sectionVariants}>
              <motion.p variants={itemVariants} className="text-lg text-muted-foreground leading-relaxed max-w-2xl">
                {t("about.description")}
              </motion.p>
              <motion.div variants={itemVariants} className="-mt-8">
                <Link
                  to="/parcours"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4 hover:text-accent-foreground transition-colors"
                >
                  {t("about.backgroundLink")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>

              {/* Quick facts */}
              <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-y border-border py-8">
                {quickFacts.map((fact, index) => (
                  <div key={index}>
                    <div className="text-3xl font-display font-bold tracking-tight">{fact.value}</div>
                    <div className="text-sm text-muted-foreground mt-1">{fact.label}</div>
                  </div>
                ))}
              </motion.div>

              {/* Skills */}
              <motion.div variants={itemVariants}>
                <h3 className="eyebrow mb-4">{t("about.techTitle")}</h3>
                <motion.div className="flex flex-wrap gap-2" variants={sectionVariants}>
                  {skills.map((skill, index) => (
                    <motion.div key={index} variants={itemVariants}>
                      <Badge variant="outline" className="font-normal">
                        {skill}
                      </Badge>
                    </motion.div>
                  ))}
                </motion.div>
              </motion.div>

              {/* Citation perso */}
              <motion.blockquote variants={itemVariants} className="border-l-2 border-accent pl-6">
                <p className="font-serif italic text-xl sm:text-2xl leading-snug">{`"${t("about.quote")}"`}</p>
              </motion.blockquote>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
