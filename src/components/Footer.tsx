import { Button } from "@/components/ui/button";
import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowUpRight, Mail, PenLine, Phone } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useSectionNav } from "@/hooks/useSectionNav";
import { useTranslation } from "react-i18next";
import { isExternalUrl, SocialIcon } from "@/components/SocialIcon";
import { OPEN_REVIEW_EVENT } from "@/utils/reviewDialog";
import { usePublicContent } from "@/hooks/usePublicContent";
import type { ContactInfo, Social } from "@/types/content";
import { WhatsAppIcon, whatsAppLink } from "@/components/WhatsApp";

// Only fetched once someone opens it: most visitors never do
const ReviewDialog = lazy(() => import("@/components/customs/review-dialog").then((m) => ({ default: m.ReviewDialog })));

export function Footer() {
  const { t } = useTranslation();
  const { handleNavLinkClick, handleSectionButtonClick } = useSectionNav();
  const { data: socials } = usePublicContent<Social[]>("/socials", []);
  const { data: info } = usePublicContent<ContactInfo | null>("/contact", null);
  const { data: trades } = usePublicContent<{ slug: string; trade: string }[]>("/landings", []);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  // Stays mounted after the first opening so the closing animation still plays
  const [reviewRequested, setReviewRequested] = useState(false);
  useEffect(() => {
    if (isReviewOpen) setReviewRequested(true);
  }, [isReviewOpen]);
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    const open = () => setIsReviewOpen(true);
    window.addEventListener(OPEN_REVIEW_EVENT, open);
    return () => window.removeEventListener(OPEN_REVIEW_EVENT, open);
  }, []);

  // `/?avis` is the link I send clients: it opens the review form directly
  useEffect(() => {
    if (!params.has("avis")) return;
    setIsReviewOpen(true);
    params.delete("avis");
    setParams(params, { replace: true });
  }, [params, setParams]);

  // Home sections, plus the background timeline which has its own page
  const navItems: { label: string; sectionId?: string; to?: string }[] = [
    { label: t("footer.nav.home"), sectionId: "home-section" },
    { label: t("footer.nav.services"), sectionId: "services-section" },
    { label: t("footer.nav.process"), sectionId: "process-section" },
    { label: t("footer.nav.projects"), sectionId: "projects-section" },
    { label: t("footer.nav.about"), sectionId: "about-section" },
    { label: t("footer.nav.experiences"), to: "/parcours" },
    { label: t("footer.nav.faq"), sectionId: "faq-section" },
    { label: t("footer.nav.contact"), sectionId: "contact-section" },
  ];

  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative bg-ink text-ink-foreground overflow-hidden grain">
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        {/* CTA */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10 pb-16 border-b border-ink-foreground/15">
          <div>
            <p className="eyebrow text-ink-foreground/50 mb-5">{t("footer.brand.eyebrow")}</p>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight md:whitespace-nowrap">
              {t("footer.brand.titleStart")}{" "}
              <span className="font-serif italic font-medium text-accent">{t("footer.brand.titleHighlight")}</span>
            </h2>
          </div>
          <Button
            asChild
            size="lg"
            className="rounded-full bg-ink-foreground text-ink hover:bg-ink-foreground/90 flex-shrink-0 w-fit lg:mb-1"
          >
            <a href="#contact-section" onClick={(e) => handleSectionButtonClick("contact-section", e)}>
              {t("footer.cta")}
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </Button>
        </div>

        {/* Columns */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10 py-16 border-b border-ink-foreground/15">
          <div>
            <p className="font-serif italic text-2xl text-ink-foreground mb-3">Téo Villet</p>
            <p className="text-sm text-ink-foreground/60 max-w-xs leading-relaxed">{t("footer.brand.tagline")}</p>
          </div>

          <div>
            <p className="eyebrow text-ink-foreground/50 mb-4">{t("footer.columns.navTitle")}</p>
            {/* Filled column by column, so each column reads in page order */}
            <nav className="grid grid-rows-4 grid-flow-col gap-x-8 gap-y-2.5 text-sm w-fit">
              {navItems.map(({ label, sectionId, to }) => (
                <Link
                  key={label}
                  to={to ?? (sectionId === "home-section" ? "/" : `/#${sectionId}`)}
                  className="text-ink-foreground/70 hover:text-ink-foreground transition-colors w-fit"
                  onClick={sectionId ? (e) => handleNavLinkClick(sectionId, e) : undefined}
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          {trades.length > 0 && (
            <div>
              <p className="eyebrow text-ink-foreground/50 mb-4">{t("footer.columns.tradesTitle")}</p>
              <nav className="flex flex-col gap-2.5 text-sm">
                {trades.map(({ slug, trade }) => (
                  <Link key={slug} to={`/${slug}`} className="text-ink-foreground/70 hover:text-ink-foreground transition-colors w-fit">
                    {trade}
                  </Link>
                ))}
              </nav>
            </div>
          )}

          <div>
            <p className="eyebrow text-ink-foreground/50 mb-4">{t("footer.columns.contactTitle")}</p>
            {/* Written out in full: a visible number and address reassure more than icons alone */}
            {info && (
              <div className="flex flex-col gap-2.5 text-sm mb-4">
                {info.phone && (
                  <a
                    href={`tel:${info.phone.replace(/[^\d+]/g, "")}`}
                    className="inline-flex items-center gap-2 text-ink-foreground/70 hover:text-ink-foreground transition-colors w-fit"
                  >
                    <Phone className="h-4 w-4" />
                    {info.phone}
                  </a>
                )}
                {info.email && (
                  <a
                    href={`mailto:${info.email}`}
                    className="inline-flex items-center gap-2 text-ink-foreground/70 hover:text-ink-foreground transition-colors w-fit break-all"
                  >
                    <Mail className="h-4 w-4 flex-shrink-0" />
                    {info.email}
                  </a>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-1 -ml-2">
              {/* The address is already written out above, so its icon would repeat it */}
              {socials
                .filter((s) => !(info?.email && s.url.startsWith("mailto:")))
                .map((social) => (
                  <Button
                    key={social._id}
                    variant="ghost"
                    size="icon"
                    asChild
                    aria-label={social.label}
                    title={social.label}
                    className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
                  >
                    <a href={social.url} {...(isExternalUrl(social.url) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      <SocialIcon icon={social.icon} className="h-5 w-5" />
                    </a>
                  </Button>
                ))}
              {/* From the contact info, unless an older WhatsApp social already shows it */}
              {info?.whatsapp && !socials.some((s) => s.icon === "whatsapp") && (
                <Button
                  variant="ghost"
                  size="icon"
                  asChild
                  aria-label="WhatsApp"
                  title="WhatsApp"
                  className="text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
                >
                  <a href={whatsAppLink(info.whatsapp, t("whatsapp.message"))} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon className="h-5 w-5" />
                  </a>
                </Button>
              )}
            </div>
            <button
              onClick={() => setIsReviewOpen(true)}
              className="mt-5 inline-flex items-center gap-2 text-sm text-ink-foreground/70 hover:text-ink-foreground transition-colors"
            >
              <PenLine className="h-4 w-4" />
              {t("reviews.leave")}
            </button>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-8">
          <p className="text-sm text-ink-foreground/50 text-center sm:text-left">
            © {currentYear} Téo Villet, {t("footer.status")}
            {info?.siret && (
              <>
                {" · "}
                <span className="whitespace-nowrap">SIRET {info.siret}</span>
              </>
            )}
            . {t("footer.rights")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-ink-foreground/50">
            <Link to="/mentions-legales" className="hover:text-ink-foreground transition-colors">
              {t("footer.legal")}
            </Link>
            <Link to="/confidentialite" className="hover:text-ink-foreground transition-colors">
              {t("footer.privacy")}
            </Link>
            <span>{t("footer.location")}</span>
          </div>
        </div>
      </div>
      {reviewRequested && (
        <Suspense fallback={null}>
          <ReviewDialog open={isReviewOpen} onOpenChange={setIsReviewOpen} />
        </Suspense>
      )}
    </footer>
  );
}
