import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/mock-data";

interface AdData {
  id?: string | number;
  name: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  previewUrl?: string;
  body?: string;
  creativeTitle?: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  leads: number;
  purchases: number;
  revenue: number;
  roas: number;
}

interface AdPreviewDialogProps {
  ad: AdData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AdPreviewDialog = ({ ad, open, onOpenChange }: AdPreviewDialogProps) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageSrc, setImageSrc] = useState("");
  const [iframeFailed, setIframeFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
    setIframeFailed(false);
    setImageSrc(ad?.imageUrl || ad?.thumbnailUrl || "");
  }, [ad?.id, ad?.name, ad?.videoUrl, ad?.imageUrl, ad?.thumbnailUrl, ad?.previewUrl]);

  if (!ad) return null;

  const hasVideo = !!ad.videoUrl && !videoFailed;
  const hasPreview = !!ad.previewUrl && !iframeFailed;
  const hasImage = !!imageSrc;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-card border-border p-0">
        <div className="p-5 pb-0">
          <DialogHeader>
            <DialogTitle className="text-foreground font-display text-sm leading-tight pr-6">
              {ad.name}
            </DialogTitle>
            <DialogDescription className="sr-only">Pré-visualização do anúncio</DialogDescription>
          </DialogHeader>
        </div>

        <div className="mx-5 rounded-lg overflow-hidden border border-border bg-black">
          {hasVideo ? (
            <video
              src={ad.videoUrl}
              controls
              playsInline
              preload="metadata"
              poster={ad.thumbnailUrl || ad.imageUrl}
              className="w-full max-h-[60vh] object-contain"
              onError={() => setVideoFailed(true)}
            />
          ) : hasPreview ? (
            <iframe
              src={ad.previewUrl}
              title={`Prévia do anúncio ${ad.name}`}
              className="w-full h-[60vh] bg-background"
              loading="lazy"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
              onError={() => setIframeFailed(true)}
            />
          ) : hasImage ? (
            <img
              src={imageSrc}
              alt={ad.name}
              className="w-full max-h-[60vh] object-contain"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => {
                if (imageSrc === ad.imageUrl && ad.thumbnailUrl && ad.thumbnailUrl !== ad.imageUrl) {
                  setImageSrc(ad.thumbnailUrl);
                  return;
                }
                setImageSrc("");
              }}
            />
          ) : (
            <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
              Sem mídia disponível
            </div>
          )}
        </div>

        {hasPreview && (
          <div className="px-5 pt-2">
            <a
              href={ad.previewUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary underline underline-offset-4"
            >
              Assistir anúncio em nova aba
            </a>
          </div>
        )}

        <div className="p-5 pt-3 space-y-4">
          {ad.body && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Texto principal
              </h4>
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {ad.body}
              </p>
            </div>
          )}

          {ad.creativeTitle && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Título
              </h4>
              <p className="text-sm text-foreground font-medium">{ad.creativeTitle}</p>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Performance
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <MetricCard label="Investimento" value={formatCurrency(ad.spend)} />
              <MetricCard label="Impressões" value={formatNumber(ad.impressions)} />
              <MetricCard label="Cliques" value={formatNumber(ad.clicks)} />
              <MetricCard label="CTR" value={formatPercent(ad.ctr)} />
              <MetricCard label="Leads" value={ad.leads > 0 ? formatNumber(ad.leads) : "—"} />
              <MetricCard label="Vendas" value={ad.purchases > 0 ? formatNumber(ad.purchases) : "—"} />
              <MetricCard label="Receita" value={formatCurrency(ad.revenue)} />
              <MetricCard
                label="ROAS"
                value={`${ad.roas.toFixed(2)}x`}
                highlight={ad.roas >= 5 ? "success" : ad.roas >= 4 ? "primary" : "warning"}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

function MetricCard({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  const colorClass =
    highlight === "success"
      ? "text-success"
      : highlight === "primary"
      ? "text-primary"
      : highlight === "warning"
      ? "text-warning"
      : "text-foreground";

  return (
    <div className="rounded-md bg-secondary/50 p-2.5">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">{label}</p>
      <p className={`text-sm font-semibold ${colorClass}`}>{value}</p>
    </div>
  );
}

export default AdPreviewDialog;

