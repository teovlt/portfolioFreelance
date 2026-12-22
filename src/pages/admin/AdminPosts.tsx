import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ExternalLink, Newspaper } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CollectionPage } from "@/components/admin/CollectionPage";
import { EDITOR_FORM_ID, EditorDialog } from "@/components/admin/EditorDialog";
import { Field, LocalizedField } from "@/components/admin/fields";
import { ImageUpload } from "@/components/admin/ImageUpload";
import { useEditor } from "@/components/admin/useEditor";
import { useAdminCollection } from "@/hooks/useAdminCollection";
import type { Post } from "@/types/content";
import { POST_MAX_AGE_DAYS, POSTS_SHOWN, byNewest, isRecent } from "@/utils/posts";

const schema = z
  .object({
    url: z
      .string()
      .min(1, "Requis")
      .regex(/^https:\/\/([a-z]+\.)?linkedin\.com\//, "Doit être un lien linkedin.com"),
    publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Requis"),
    excerpt: z.object({ fr: z.string(), en: z.string() }),
    image: z.string(),
  })
  .superRefine((values, ctx) => {
    if (!values.excerpt.fr.trim() && !values.excerpt.en.trim()) {
      ctx.addIssue({ code: "custom", path: ["excerpt", "fr"], message: "Au moins une langue" });
    }
  });

type FormValues = z.infer<typeof schema>;

const today = () => new Date().toISOString().slice(0, 10);

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

const PostForm = ({ item, onSubmit }: { item?: Post; onSubmit: (values: FormValues) => void }) => {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      url: item?.url ?? "",
      publishedAt: item?.publishedAt.slice(0, 10) ?? today(),
      excerpt: item?.excerpt ?? { fr: "", en: "" },
      image: item?.image ?? "",
    },
  });
  const image = watch("image");

  return (
    <form id={EDITOR_FORM_ID} onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid sm:grid-cols-[1fr_11rem] gap-5">
        <Field
          label="Lien du post"
          htmlFor="url"
          error={errors.url?.message}
          hint="Sur LinkedIn : « … » en haut du post → Copier le lien du post"
        >
          <Input id="url" placeholder="https://www.linkedin.com/posts/..." className="font-mono text-xs md:text-xs" {...register("url")} />
        </Field>
        <Field label="Publié le" htmlFor="publishedAt" error={errors.publishedAt?.message}>
          <Input id="publishedAt" type="date" {...register("publishedAt")} />
        </Field>
      </div>
      <LocalizedField
        label="Extrait"
        multiline
        rows={4}
        fr={register("excerpt.fr")}
        en={register("excerpt.en")}
        errors={errors.excerpt}
        hint="Les premières lignes du post. Une seule langue suffit : le site affiche l'autre à défaut."
      />
      <Field label="Image" htmlFor="image" optional hint="L'image ou la vignette du post, sinon la carte n'affiche que le texte.">
        <ImageUpload id="image" value={image} onChange={(url) => setValue("image", url)} previewClassName="aspect-[16/9] max-w-xs" allowClear />
      </Field>
    </form>
  );
};

export const AdminPosts = () => {
  const { items, isLoading, error, save, remove } = useAdminCollection<Post>("posts");
  const editor = useEditor(save, items);
  const posts = [...items].sort(byNewest);
  const shown = posts.filter((p) => p.visible).slice(0, POSTS_SHOWN);
  const latest = shown[0];
  const sectionHidden = !isLoading && !error && (!latest || !isRecent(latest));

  return (
    <>
      <CollectionPage
        title="Posts LinkedIn"
        description={`Les ${POSTS_SHOWN} posts visibles les plus récents s'affichent dans la section « Derniers posts », du plus récent au plus ancien.`}
        icon={Newspaper}
        newLabel="Nouveau post"
        onNew={editor.openNew}
        items={posts}
        isLoading={isLoading}
        error={error}
        toolbar={
          sectionHidden && posts.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              La section est masquée sur le site : le dernier post visible a plus de {POST_MAX_AGE_DAYS} jours. Ajoute un post récent pour
              la réafficher.
            </p>
          ) : undefined
        }
        emptyTitle="Aucun post"
        emptyText={`La section est masquée sur le site tant qu'il n'y a pas de post de moins de ${POST_MAX_AGE_DAYS} jours.`}
        itemLabel={(p) => (p.excerpt.fr || p.excerpt.en).slice(0, 60)}
        onEdit={editor.openEdit}
        onDelete={(p) => remove(p._id)}
        isVisible={(p) => p.visible}
        onToggleVisible={async (p) => {
          await save({ visible: !p.visible }, p._id);
        }}
        renderItem={(p) => (
          <div className="flex items-center gap-4 min-w-0">
            <span className="flex h-12 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
              {p.image ? (
                <img src={p.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <Newspaper className="h-5 w-5 text-muted-foreground" />
              )}
            </span>
            <div className="min-w-0">
              <p className="line-clamp-2 text-sm font-medium">{p.excerpt.fr || p.excerpt.en}</p>
              <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <span>{formatDate(p.publishedAt)}</span>
                {shown.includes(p) && !sectionHidden && (
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 font-semibold text-primary">Affiché</span>
                )}
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                  Voir sur LinkedIn
                  <ExternalLink className="h-3 w-3" />
                </a>
              </p>
            </div>
          </div>
        )}
      />
      <EditorDialog
        open={editor.isOpen}
        onOpenChange={editor.onOpenChange}
        title={editor.item ? "Modifier le post" : "Nouveau post"}
        isSubmitting={editor.isSubmitting}
      >
        <PostForm item={editor.item} onSubmit={editor.submit} />
      </EditorDialog>
    </>
  );
};
