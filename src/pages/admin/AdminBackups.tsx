import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DatabaseBackup, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError, downloadFile } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

type BackupConfiguration = {
  isEnabled: boolean;
  isActive: boolean;
  configError: string | null;
  schedule: string;
  backupEmail: string | null;
  contactEmail: string | null;
  isEncryptionKeyConfigured: boolean;
};

type BackupRun = {
  _id: string;
  status: "success" | "failed";
  trigger: "scheduled" | "manual";
  recipient?: string;
  filename?: string;
  documentCount?: number;
  sizeBytes?: number;
  error?: string;
  user?: { username: string } | null;
  createdAt: string;
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`);

const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{children}</p>
);

const ModeOption = ({
  checked,
  disabled,
  onSelect,
  title,
  description,
}: {
  checked: boolean;
  disabled: boolean;
  onSelect: () => void;
  title: string;
  description: string;
}) => (
  <label
    className={cn(
      "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
      checked ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
      disabled && "cursor-not-allowed opacity-60",
    )}
  >
    <input type="radio" name="backup-mode" className="mt-1 accent-primary" checked={checked} disabled={disabled} onChange={onSelect} />
    <span>
      <span className="block font-medium">{title}</span>
      <span className="block text-sm text-muted-foreground">{description}</span>
    </span>
  </label>
);

export const AdminBackups = () => {
  const { token } = useAuth();
  const [configuration, setConfiguration] = useState<BackupConfiguration | null>(null);
  const [runs, setRuns] = useState<BackupRun[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    apiRequest<{ configuration: BackupConfiguration; runs: BackupRun[] }>("/backups", { token })
      .then((data) => {
        setConfiguration(data.configuration);
        setRuns(data.runs);
      })
      .catch(() => toast.error("Impossible de charger les sauvegardes."))
      .finally(() => setIsLoading(false));
  }, [token]);

  const setEnabled = async (isEnabled: boolean) => {
    if (configuration?.isEnabled === isEnabled) return;
    setIsSaving(true);
    try {
      const data = await apiRequest<{ configuration: BackupConfiguration }>("/backups/settings", {
        method: "PUT",
        body: { isEnabled },
        token,
      });
      setConfiguration(data.configuration);
      toast.success(isEnabled ? "Sauvegardes nocturnes activées." : "Sauvegardes nocturnes désactivées.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Enregistrement impossible.");
    } finally {
      setIsSaving(false);
    }
  };

  const runNow = async () => {
    setIsRunning(true);
    try {
      const { run } = await apiRequest<{ run: BackupRun }>("/backups", { method: "POST", token });
      setRuns((current) => [run, ...current]);
      if (run.status === "success") toast.success(`Sauvegarde envoyée à ${run.recipient}.`);
      else toast.error(`Échec de la sauvegarde : ${run.error}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Sauvegarde impossible.");
    } finally {
      setIsRunning(false);
    }
  };

  const download = async () => {
    setIsDownloading(true);
    try {
      await downloadFile("/backups/download", token, "portfolio.tvbk");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Téléchargement impossible.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoading || !configuration) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 rounded-lg bg-muted animate-pulse" />
        <div className="h-80 rounded-2xl bg-muted animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <p className="eyebrow mb-3">Système</p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">Sauvegardes</h1>
        <p className="mt-2 text-muted-foreground">Les sauvegardes chiffrées de la base de données.</p>
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-6">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-display font-bold">Configuration</h2>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
              configuration.isActive ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground",
            )}
          >
            {configuration.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        {configuration.configError && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            {configuration.configError}
          </p>
        )}

        <div className="space-y-3">
          <p className="font-medium">Envoi des sauvegardes nocturnes</p>
          <ModeOption
            checked={!configuration.isEnabled}
            disabled={isSaving}
            onSelect={() => setEnabled(false)}
            title="Désactivées"
            description="Aucune sauvegarde nocturne n'est envoyée."
          />
          <ModeOption
            checked={configuration.isEnabled}
            disabled={isSaving || configuration.configError !== null}
            onSelect={() => setEnabled(true)}
            title="Par email"
            description={`Envoyées en pièce jointe à ${configuration.backupEmail ?? "BACKUP_EMAIL"}.`}
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-5">
          <div className="space-y-1">
            <Label>Horaire</Label>
            <p className="font-semibold">{configuration.isEnabled ? configuration.schedule : "Désactivé"}</p>
          </div>
          <div className="space-y-1">
            <Label>Email des sauvegardes</Label>
            <p className="font-semibold break-all">{configuration.backupEmail ?? "Non configuré"}</p>
          </div>
          <div className="space-y-1">
            <Label>Email de contact</Label>
            <p className="font-semibold break-all">{configuration.contactEmail ?? "Non configuré"}</p>
            <p className="text-xs text-muted-foreground">Reçoit les messages, rendez-vous et avis.</p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          La clé de chiffrement et la clé Resend sont des secrets : elles restent dans l'environnement du serveur.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button onClick={runNow} disabled={isRunning || configuration.configError !== null}>
            <DatabaseBackup />
            {isRunning ? "Sauvegarde en cours..." : "Lancer une sauvegarde"}
          </Button>
          <Button variant="outline" onClick={download} disabled={isDownloading || !configuration.isEncryptionKeyConfigured}>
            <Download />
            {isDownloading ? "Préparation..." : "Télécharger une archive chiffrée"}
          </Button>
        </div>

        <p className="text-sm text-muted-foreground">
          L'archive se restaure avec <code className="rounded bg-muted px-1.5 py-0.5 text-xs">pnpm backup:restore &lt;fichier&gt;</code>,
          avec la clé BACKUP_ENCRYPTION_KEY. Les images importées ne sont pas incluses.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-display font-bold">Historique</h2>
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium">Résultat</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium text-right">Documents</th>
                <th className="px-5 py-3 font-medium text-right">Taille</th>
                <th className="px-5 py-3 font-medium">Détail</th>
              </tr>
            </thead>
            <tbody>
              {runs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                    Aucune sauvegarde pour l'instant.
                  </td>
                </tr>
              )}
              {runs.map((run) => (
                <tr key={run._id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 whitespace-nowrap">{formatDate(run.createdAt)}</td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        run.status === "success"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-destructive/15 text-destructive",
                      )}
                    >
                      {run.status === "success" ? "Réussie" : "Échouée"}
                    </span>
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap">{run.trigger === "manual" ? "Manuelle" : "Nocturne"} · Email</td>
                  <td className="px-5 py-3 text-right tabular-nums">{run.documentCount ?? "—"}</td>
                  <td className="px-5 py-3 text-right tabular-nums whitespace-nowrap">{run.sizeBytes ? formatSize(run.sizeBytes) : "—"}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {run.status === "failed" ? run.error : run.user ? `Lancée par ${run.user.username}` : run.recipient}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
