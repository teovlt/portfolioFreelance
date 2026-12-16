import { useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Monitor, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useProjects } from "@/hooks/useProjects";
import { cn } from "@/lib/utils";
import { DeviceScene } from "@/components/customs/devices";
import { ProjectPlatform, ProjectStatus, type Project } from "@/types/project";
import { isApp, projectCategory, projectColor, projectPlatform, sortProjects } from "@/utils/projects";

type Filter = "all" | ProjectPlatform;

const pad = (n: number) => String(n).padStart(2, "0");

// Soft wash of the project's colour behind its devices
const panelStyle = (project: Project) =>
  ({
    "--pc": projectColor(project),
    background: "radial-gradient(120% 90% at 20% 0%, color-mix(in srgb, var(--pc) 16%, hsl(var(--muted))), hsl(var(--muted)))",
  }) as CSSProperties;

const Kind = ({ project }: { project: Project }) => {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
      <span className="size-2 rounded-full" style={{ background: projectColor(project) }} />
      {t(`projects.kind.${projectCategory(project)}`)}
    </span>
  );
};

const TypePill = ({ project }: { project: Project }) => {
  const { t } = useTranslation();
  const Icon = isApp(project) ? Smartphone : Monitor;
  return (
    <span
      className={cn(
        "inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full py-1 pl-2 pr-2.5 text-xs font-semibold",
        isApp(project) ? "bg-accent/25" : "bg-muted",
      )}
    >
      <Icon className="size-3.5" />
      {t(`projects.platform.${projectPlatform(project)}`)}
    </span>
  );
};

const Stack = ({ project }: { project: Project }) => (
  <div className="flex flex-wrap gap-1.5">
    {project.stack.slice(0, 5).map((s) => (
      <span key={s} className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground/80">
        {s}
      </span>
    ))}
  </div>
);

const Status = ({ project }: { project: Project }) => {
  const { t } = useTranslation();
  if (project.status === ProjectStatus.DONE) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span className="size-1.5 animate-pulse rounded-full bg-current" />
      {t(`projects.status.${project.status}`)}
    </span>
  );
};

// Desktop: a stack of folder tabs. Each card sticks a tab's height below the
// previous one, so once covered it still shows its tab: at the end every
// project is listed, like the dividers of a binder.
const Binder = ({ projects }: { projects: Project[] }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "fr";
  const vars = {
    "--n": projects.length,
    "--t0": "96px",
    // Tabs get thinner as the binder fills up, so the last card keeps room
    "--tab": "max(42px, min(58px, calc(34vh / var(--n))))",
  } as CSSProperties;

  return (
    <div style={vars} className="hidden pb-[10vh] md:block">
      {projects.map((project, i) => (
        <article
          key={project._id}
          className="sticky"
          style={{ top: `calc(var(--t0) + ${i} * var(--tab))`, "--pc": projectColor(project) } as CSSProperties}
        >
          <Link
            to={`/projects/${project.slug}`}
            className={cn(
              "group flex min-h-[380px] flex-col overflow-hidden border border-border bg-card shadow-[0_-14px_30px_-24px_rgba(10,15,28,0.4)]",
              i === projects.length - 1 ? "rounded-[22px]" : "rounded-t-[22px]",
            )}
            style={{ height: "calc(100vh - var(--t0) - (var(--n) - 1) * var(--tab) - 16px)" }}
          >
            <div className="relative flex h-[var(--tab)] flex-shrink-0 items-center gap-4 border-b border-border px-6">
              <span className="absolute inset-y-0 left-0 w-[5px]" style={{ background: "var(--pc)" }} />
              <span className="font-display text-sm font-semibold text-muted-foreground">{pad(i + 1)}</span>
              <h3 className="min-w-0 flex-1 truncate font-display text-xl font-bold lg:text-[22px]">{project.title}</h3>
              <span className="flex items-center gap-4">
                <Status project={project} />
                <TypePill project={project} />
                <span className="hidden text-sm text-muted-foreground lg:inline">{project.timeline[lang]}</span>
              </span>
              <span
                className="flex size-8 items-center justify-center rounded-full text-white transition-transform duration-300 group-hover:-rotate-45"
                style={{ background: "var(--pc)" }}
              >
                <ArrowRight className="size-4" />
              </span>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,4fr)_minmax(0,7fr)] items-center gap-9 py-6 pl-8 pr-7">
              <div className="flex flex-col items-start gap-4">
                <Kind project={project} />
                <p className="text-[17px] text-muted-foreground">{project.tagline[lang]}</p>
                <Stack project={project} />
                <span className="mt-1 inline-flex items-center gap-2 text-[15px] font-semibold">
                  {t("projects.viewProject")}
                  <span className="flex size-8 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
                    <ArrowUpRight className="size-4" />
                  </span>
                </span>
              </div>
              <div className="flex h-full min-h-0 items-center justify-center rounded-2xl px-[6%] py-[4%]" style={panelStyle(project)}>
                <DeviceScene project={project} className="h-full max-h-full w-auto max-w-full" />
              </div>
            </div>
          </Link>
        </article>
      ))}
    </div>
  );
};

// Phones: a plain list of cards, the devices on top and the text under them
const Showcase = ({ projects }: { projects: Project[] }) => {
  const { i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "fr";
  return (
    <div className="flex flex-col gap-11 pb-20 md:hidden">
      {projects.map((project, i) => (
        <motion.div
          key={project._id}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link to={`/projects/${project.slug}`} className="group block">
            <div className="rounded-[20px] px-[9%] pb-[6%] pt-[8%]" style={panelStyle(project)}>
              <DeviceScene project={project} eager={i === 0} />
            </div>
            <div className="mt-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Kind project={project} />
                  <Status project={project} />
                </div>
                <h3 className={cn("mb-1.5 mt-2 font-display font-bold leading-tight", i === 0 ? "text-[30px]" : "text-2xl")}>
                  {project.title}
                </h3>
                <p className="line-clamp-2 text-[15px] text-muted-foreground">{project.tagline[lang]}</p>
              </div>
              <TypePill project={project} />
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
};

export const Projects = () => {
  const { t } = useTranslation();
  const { projects } = useProjects();
  const [filter, setFilter] = useState<Filter>("all");

  const sorted = sortProjects(projects);
  const count = (platform: ProjectPlatform) => sorted.filter((project) => projectPlatform(project) === platform).length;
  // Filtering by type only makes sense once there are both sites and apps
  const filters =
    count(ProjectPlatform.WEB) && count(ProjectPlatform.APP)
      ? [
          { value: "all" as Filter, label: t("projects.filterAll"), icon: null, count: sorted.length },
          { value: ProjectPlatform.WEB, label: t("projects.filterWeb"), icon: Monitor, count: count(ProjectPlatform.WEB) },
          { value: ProjectPlatform.APP, label: t("projects.filterApp"), icon: Smartphone, count: count(ProjectPlatform.APP) },
        ]
      : [];
  const visible = filter === "all" ? sorted : sorted.filter((project) => projectPlatform(project) === filter);

  return (
    <section className="pt-20" id="projects-section">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <p className="eyebrow mb-4">{t("projects.eyebrow")}</p>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-4xl md:text-5xl">
              {t("projects.title")} <span className="font-serif italic font-medium">{t("projects.highlight")}</span>
            </h2>
            <p className="text-muted-foreground max-w-xs">{t("projects.description")}</p>
          </div>
        </motion.div>

        {filters.length > 0 && (
          <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {filters.map(({ value, label, icon: Icon, count: n }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={cn(
                  "flex flex-shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                  filter === value ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/40",
                )}
              >
                {Icon && <Icon className="size-4" />}
                {label}
                <span className={cn("text-xs", filter === value ? "text-background/60" : "text-muted-foreground")}>{n}</span>
              </button>
            ))}
          </div>
        )}

        <Binder key={`binder-${filter}`} projects={visible} />
        <Showcase key={`list-${filter}`} projects={visible} />
      </div>
    </section>
  );
};
