import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SocialIcon } from "@/components/SocialIcon";
import { useLocalize, usePublicContent } from "@/hooks/usePublicContent";
import type { Post, Social } from "@/types/content";
import { POSTS_SHOWN, byNewest, isRecent } from "@/utils/posts";

// The latest LinkedIn posts, added by hand from the admin (LinkedIn has no API
// to read them). Plain cards linking out rather than LinkedIn's embeds, which
// load an iframe and its scripts per post.
export const Posts = () => {
  const { t, i18n } = useTranslation();
  const localize = useLocalize();
  const { data } = usePublicContent<Post[]>("/posts", []);
  const { data: socials } = usePublicContent<Social[]>("/socials", []);
  const profile = socials.find((s) => s.icon === "linkedin");

  const posts = [...data].sort(byNewest).slice(0, POSTS_SHOWN);

  // An old latest post says "inactive" more than no section at all
  if (!posts[0] || !isRecent(posts[0])) return null;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });

  return (
    <section className="py-24 sm:py-32" id="posts-section">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-12"
        >
          <div>
            <p className="eyebrow mb-4">{t("posts.eyebrow")}</p>
            <h2 className="text-4xl md:text-5xl mb-4">
              {t("posts.titleStart")} <span className="font-serif italic font-medium">{t("posts.titleHighlight")}</span>
            </h2>
            <p className="text-muted-foreground max-w-xl">{t("posts.description")}</p>
          </div>
          {profile && (
            <a
              href={profile.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold underline underline-offset-4 hover:text-accent-foreground transition-colors"
            >
              {t("posts.follow")}
              <ArrowUpRight className="h-4 w-4" />
            </a>
          )}
        </motion.div>

        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <motion.li
              key={post._id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
            >
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                {post.image && (
                  <div className="aspect-[16/9] overflow-hidden bg-muted">
                    <img
                      src={post.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <p className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                    <SocialIcon icon="linkedin" className="h-3.5 w-3.5" />
                    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                  </p>
                  <p className={`whitespace-pre-line leading-relaxed ${post.image ? "line-clamp-4" : "line-clamp-[8]"}`}>
                    {localize(post.excerpt)}
                  </p>
                  <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-sm font-semibold">
                    {t("posts.read")}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </a>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
};
