import { Helmet } from "react-helmet-async";
import { Link, useParams } from "react-router-dom";
import NotFound from "@/pages/ErrorPage";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Github, Globe, Monitor, Smartphone } from "lucide-react";
import type { ReactNode, SVGProps } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProjects } from "@/hooks/useProjects";
import { ProjectCategory } from "@/types/project";
import { isApp, projectCategory, sortProjects } from "@/utils/projects";
import { ProjectShowcase } from "@/components/customs/project-showcase";
import { ProjectReview } from "@/components/customs/project-review";
import { usePublicContent } from "@/hooks/usePublicContent";
import type { Review } from "@/types/content";

export const ProjectCaseStudy = () => {
  const { slug } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "fr" ? "fr" : "en";
  const { projects, isLoading, error, refresh } = useProjects();
  // Shares the request the home page's review card already made
  const { data: reviews } = usePublicContent<Review[]>("/reviews", []);

  // Keeps the page's height while loading so the footer doesn't jump up
  if (isLoading) return <section className="min-h-screen" aria-busy="true" />;

  // The API being down isn't a missing project: offer a retry, not a 404
  if (error) {
    return (
      <section className="min-h-screen pt-32 pb-24 px-4 flex flex-col items-center justify-center text-center gap-5">
        <p className="text-muted-foreground">
          {lang === "fr" ? "Impossible de charger ce projet pour le moment." : "This project couldn't be loaded right now."}
        </p>
        <Button variant="outline" onClick={refresh}>
          {lang === "fr" ? "Réessayer" : "Try again"}
        </Button>
      </section>
    );
  }

  const study = projects.find((p) => p.slug === slug);
  // A not-found page rather than a redirect to the list, so a deleted or
  // mistyped project isn't indexed as a copy of the home page
  if (!study) return <NotFound />;

  const sorted = sortProjects(projects);
  const isDemo = projectCategory(study) === ProjectCategory.DEMO;
  const app = isApp(study);
  const currentIndex = sorted.findIndex((p) => p.slug === slug);
  const next = sorted[(currentIndex + 1) % sorted.length];
  const projectReviews = reviews.filter((review) => typeof review.linkedProject === "object" && review.linkedProject?.slug === study.slug);

  return (
    <section className="pt-32 pb-24 px-4">
      <Helmet>
        <title>{`${study.title} — Téo Villet`}</title>
        <meta name="description" content={study.tagline[lang]} />
        {/* Lets Google show "teovillet.fr › <title>" instead of the raw URL */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              // No "Projects" level: the list is a section of the home page, not a page of its own
              { "@type": "ListItem", position: 1, name: lang === "fr" ? "Accueil" : "Home", item: "https://www.teovillet.fr/" },
              { "@type": "ListItem", position: 2, name: study.title },
            ],
          })}
        </script>
      </Helmet>

      <div className="container max-w-6xl mx-auto">
        <Link
          to="/#projects-section"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors mb-10"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {lang === "fr" ? "Tous les projets" : "All projects"}
        </Link>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* Screens on the left, kept in view while the story scrolls on the right.
              On a phone: the header, the screens, then the story. */}
          <div className="grid gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-14 lg:items-start">
            <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-28">
              <ProjectShowcase project={study} />
              {/* On a computer the reviews fill the space under the screens; on a phone they close the story */}
              {projectReviews.length > 0 && (
                <div className="mt-10 hidden gap-3 lg:grid">
                  {projectReviews.map((review) => (
                    <ProjectReview key={review._id} review={review} className="bg-card" />
                  ))}
                </div>
              )}
            </div>

            <div className="order-1 lg:order-none lg:col-start-2 lg:row-start-1">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="eyebrow mr-1">{lang === "fr" ? "Étude de cas" : "Case study"}</span>
                {isDemo && <Pill>{t("projects.demoBadge")}</Pill>}
                <Pill>
                  {app ? <Smartphone className="size-3.5" /> : <Monitor className="size-3.5" />}
                  {t(`projects.platform.${app ? "app" : "web"}`)}
                </Pill>
                {app ? (
                  <>
                    {study.appStoreLink && (
                      <Pill>
                        <AppleLogo className="size-3.5" /> iPhone
                      </Pill>
                    )}
                    {study.playStoreLink && (
                      <Pill>
                        <AndroidLogo className="size-3.5" /> Android
                      </Pill>
                    )}
                  </>
                ) : (
                  <Pill>
                    <Check className="size-3.5" />
                    {lang === "fr" ? "Adapté au mobile" : "Mobile-friendly"}
                  </Pill>
                )}
              </div>
              <h1 className="text-4xl md:text-6xl lg:text-[3.4rem] lg:leading-[1.05] mb-5">{study.title}</h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl">{study.tagline[lang]}</p>

              {/* Only what the admin filled in: the site and its code, or the app's stores */}
              {(app ? study.appStoreLink || study.playStoreLink : study.liveLink || study.githubLink) && (
                <div className="mt-7 flex flex-wrap gap-2.5">
                  {app ? (
                    <>
                      {study.appStoreLink && (
                        <StoreBadge
                          href={study.appStoreLink}
                          logo={<AppleLogo className="size-[26px]" />}
                          small={lang === "fr" ? "Télécharger dans" : "Download on the"}
                        >
                          App Store
                        </StoreBadge>
                      )}
                      {study.playStoreLink && (
                        <StoreBadge
                          href={study.playStoreLink}
                          logo={<PlayLogo className="size-6" />}
                          small={lang === "fr" ? "Disponible sur" : "Get it on"}
                        >
                          Google Play
                        </StoreBadge>
                      )}
                    </>
                  ) : (
                    <>
                      {study.liveLink && (
                        <a
                          href={study.liveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-colors hover:bg-foreground/90 sm:flex-none"
                        >
                          <Globe className="size-4" />
                          {lang === "fr" ? "Voir le site" : "Visit the site"}
                          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </a>
                      )}
                      {study.githubLink && (
                        <a
                          href={study.githubLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-foreground/20 bg-card px-6 text-sm font-semibold transition-colors hover:border-foreground sm:flex-none"
                        >
                          <Github className="size-4" />
                          {lang === "fr" ? "Code source" : "Source code"}
                        </a>
                      )}
                    </>
                  )}
                </div>
              )}

              {isDemo && (
                <p className="mt-8 text-sm text-muted-foreground border border-border rounded-lg bg-muted/40 px-4 py-3">
                  {t("projects.demoNotice")}
                </p>
              )}

              <div className="mt-9 grid grid-cols-2 gap-x-8 gap-y-5 py-6 border-y border-border">
                <Fact label={lang === "fr" ? "Rôle" : "Role"}>{study.role[lang]}</Fact>
                <Fact label={lang === "fr" ? "Période" : "Timeline"}>{study.timeline[lang]}</Fact>
                <Fact label={lang === "fr" ? "Statut" : "Status"}>{t(`projects.status.${study.status}`)}</Fact>
                {app
                  ? (study.appStoreLink || study.playStoreLink) && (
                      <Fact label={lang === "fr" ? "Disponible sur" : "Available on"}>
                        {[study.appStoreLink && "iPhone", study.playStoreLink && "Android"].filter(Boolean).join(" · ")}
                      </Fact>
                    )
                  : study.liveLink && (
                      <Fact label={lang === "fr" ? "Adresse" : "Address"}>
                        <a
                          href={study.liveLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 border-b border-foreground"
                        >
                          <Globe className="size-3.5" />
                          {study.liveLink.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                          <ArrowUpRight className="size-3" />
                        </a>
                      </Fact>
                    )}
              </div>
            </div>

            <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-2 divide-y divide-border">
              <Story title={lang === "fr" ? "Aperçu" : "Overview"}>
                <p>{study.overview[lang]}</p>
              </Story>
              <Story title={lang === "fr" ? "Le défi" : "The challenge"}>
                <p>{study.challenge[lang]}</p>
              </Story>
              <Story title={lang === "fr" ? "L'approche" : "The approach"}>
                <p>{study.approach[lang]}</p>
              </Story>
              {study.features.length > 0 && (
                <Story title={lang === "fr" ? "Fonctionnalités clés" : "Key features"}>
                  <ul className="grid gap-2.5">
                    {study.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-foreground">
                        <span className="mt-0.5 flex size-5 flex-none items-center justify-center rounded-full bg-primary/10 text-primary">
                          <Check className="size-3" />
                        </span>
                        {feature[lang]}
                      </li>
                    ))}
                  </ul>
                </Story>
              )}
              <Story title={lang === "fr" ? "Stack technique" : "Stack"}>
                <div className="flex flex-wrap gap-2">
                  {study.stack.map((tech) => (
                    <Badge key={tech} variant="outline">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </Story>
              {projectReviews.length > 0 && (
                <div className="grid gap-3 pt-7 lg:hidden">
                  {projectReviews.map((review) => (
                    <ProjectReview key={review._id} review={review} className="bg-card" />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Turns a reader who liked the project into a call */}
          <div className="mt-20 mb-16 relative rounded-3xl overflow-hidden bg-foreground text-background grain">
            <div className="relative px-8 sm:px-12 py-12 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
              <div className="max-w-md">
                <h2 className="text-2xl sm:text-3xl font-display font-bold mb-3">
                  {lang === "fr" ? "Un projet dans le même esprit ?" : "Got a project like this one?"}
                </h2>
                <p className="text-background/70">
                  {lang === "fr"
                    ? "Parlons-en lors d'un appel gratuit. Je vous envoie ensuite un devis détaillé sous 24 h."
                    : "Let's talk about it on a free call. I'll then send you a detailed quote within 24 hours."}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/#contact-section"
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-background text-foreground font-semibold text-sm hover:bg-background/90 transition-colors"
                >
                  {lang === "fr" ? "Réserver un appel" : "Book a call"}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/#services-section"
                  className="inline-flex items-center h-12 px-6 rounded-full border border-background/30 font-semibold text-sm hover:bg-background/10 transition-colors"
                >
                  {lang === "fr" ? "Voir les tarifs" : "See pricing"}
                </Link>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4 pt-8 border-t border-border">
            <Link to="/#projects-section" className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors">
              ← {lang === "fr" ? "Retour aux projets" : "Back to all projects"}
            </Link>
            {next && (
              <Button asChild variant="ghost" className="font-semibold">
                <Link to={`/projects/${next.slug}`}>
                  {lang === "fr" ? "Projet suivant" : "Next project"}: {next.title}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const Story = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="py-7 first:pt-0">
    <h2 className="text-xl font-bold mb-3">{title}</h2>
    <div className="text-muted-foreground leading-relaxed">{children}</div>
  </section>
);

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-muted py-1 pl-2 pr-2.5 text-xs font-semibold">
    {children}
  </span>
);

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">{label}</div>
    <div className="text-sm font-semibold">{children}</div>
  </div>
);

// Black badge in the stores' own style
const StoreBadge = ({ href, logo, small, children }: { href: string; logo: ReactNode; small: string; children: ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="inline-flex h-[52px] flex-1 items-center justify-center gap-2.5 rounded-[13px] bg-black pl-3.5 pr-5 text-white transition-transform hover:-translate-y-0.5 sm:flex-none"
  >
    {logo}
    <span className="flex flex-col text-[17px] font-semibold leading-[1.05]">
      <small className="text-[10.5px] font-medium opacity-85">{small}</small>
      {children}
    </span>
  </a>
);

const AppleLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
    <path d="M16.4 12.6c0-2.5 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9s-2-.9-3.3-.9c-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6s1.8-.8 3.3-.8 2 .8 3.3.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.8-1.1-2.8-4.3zM14 5.2c.7-.9 1.2-2 1-3.2-1 0-2.2.7-3 1.5-.6.7-1.2 1.9-1 3.1 1.1.1 2.3-.6 3-1.4z" />
  </svg>
);

const AndroidLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
    <path d="M17.6 9.5l1.8-3.1a.4.4 0 0 0-.7-.4l-1.8 3.1A11 11 0 0 0 12 8a11 11 0 0 0-4.9 1.1L5.3 6a.4.4 0 1 0-.7.4l1.8 3.1A10 10 0 0 0 1.5 17h21a10 10 0 0 0-4.9-7.5zM7 14.2a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm10 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" />
  </svg>
);

const PlayLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden {...props}>
    <path d="M3.6 2.3 13.4 12l-9.8 9.7c-.4-.2-.6-.6-.6-1.1V3.4c0-.5.2-.9.6-1.1z" fill="#00d7fe" />
    <path d="m16.8 8.6-3.4 3.4-9.8-9.7c.2-.1.5-.1.8 0l12.4 6.3z" fill="#00f076" />
    <path d="m16.8 15.4-12.4 6.3c-.3.1-.6.1-.8 0l9.8-9.7 3.4 3.4z" fill="#ff3a44" />
    <path d="M20.4 12c0 .5-.3.9-.7 1.1l-2.9 2.3-3.4-3.4 3.4-3.4 2.9 2.3c.4.2.7.6.7 1.1z" fill="#ffd400" />
  </svg>
);
