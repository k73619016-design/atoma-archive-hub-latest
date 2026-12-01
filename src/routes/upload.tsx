import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import {
  CloudUpload,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  XCircle,
  Loader2,
  RefreshCw,
  Bookmark,
  Play,
} from "lucide-react";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { toast } from "sonner";
import type { UploadQueueItem } from "@/lib/mock-data";

export const Route = createFileRoute("/upload")({
  head: () => ({
    meta: [
      { title: "Document Upload & Ingestion | ATOMA" },
      {
        name: "description",
        content:
          "Drag and drop PDF, JPG and PNG customer documents into the ATOMA ingestion queue with malware and quality checks.",
      },
      { property: "og:title", content: "Document Upload & Ingestion | ATOMA" },
      {
        property: "og:description",
        content:
          "Ingest customer documents with automated malware scanning and image quality validation.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <UploadPage />
    </RoleGate>
  ),
});

function UploadPage() {
  const {
    uploadQueue,
    rescanUploadItem,
    saveUploadDraft,
    resumeUploadDraft,
    submitUploadQueueToMaker,
    removeUploadItem,
    addUploadItems,
    addAudit,
  } = useArchive();
  const { persona } = useRole();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [captureSource, setCaptureSource] = useState<
    "File Upload" | "TWAIN/ISIS Scanner" | "Approved Mobile Capture Device"
  >("File Upload");
  const [previewItem, setPreviewItem] = useState<UploadQueueItem | null>(null);

  const passedCount = uploadQueue.filter((q) => q.status === "passed").length;
  const rejectedCount = uploadQueue.filter((q) => q.status === "rejected").length;
  const draftCount = uploadQueue.filter((q) => q.status === "draft").length;
  const uploadingCount = uploadQueue.filter((q) => q.status === "uploading").length;

  function attentionMessage(): string | null {
    const parts: string[] = [];
    if (rejectedCount > 0) parts.push(`${rejectedCount} rejected`);
    if (draftCount > 0) parts.push(`${draftCount} saved as draft`);
    if (uploadingCount > 0) parts.push(`${uploadingCount} still uploading`);
    if (parts.length === 0) return null;
    const total = rejectedCount + draftCount + uploadingCount;
    return `${total} file${total === 1 ? "" : "s"} need attention: ${parts.join(", ")}`;
  }

  function handleSubmit() {
    const attention = attentionMessage();
    if (rejectedCount > 0 || draftCount > 0 || uploadingCount > 0) {
      toast.error(attention ?? "Resolve incomplete files before submitting");
      return;
    }
    if (passedCount === 0) {
      toast.error("No documents ready to submit");
      return;
    }
    const n = submitUploadQueueToMaker({
      userId: persona.userId,
      roleLabel: "Operator",
    });
    toast.success(`Submitted ${n} document(s) to Maker`);
  }

  function handleSaveDraft(item: UploadQueueItem) {
    const ok = saveUploadDraft(item.id, {
      userId: persona.userId,
      roleLabel: "Operator",
    });
    if (ok) toast.success(`Draft saved: ${item.fileName}`);
    else toast.error("Only in-progress uploads can be saved as draft");
  }

  function handleResume(item: UploadQueueItem) {
    const ok = resumeUploadDraft(item.id, {
      userId: persona.userId,
      roleLabel: "Operator",
    });
    if (ok) toast.success(`Resumed ${item.fileName} — malware & quality OK`);
    else toast.error("Could not resume this draft");
  }

  function handleBrowseFiles(files: FileList | null) {
    if (!files?.length) return;
    const items: UploadQueueItem[] = Array.from(files).map((file, index) => {
      const kind = file.type === "application/pdf" ? "pdf" : "image";
      const nextId = `UQ-${Date.now()}-${index}`;
      addAudit({
        userLabel: `${persona.userId} / Operator`,
        category: "Ingestion",
        targetMsisdn: "—",
        details: `Malware scan completed and clear for ${file.name} (${captureSource})`,
        ip: "10.44.12.40",
      });
      return {
        id: nextId,
        fileName: file.name,
        kind,
        sizeLabel: `${Math.max(0.1, file.size / 1024 / 1024).toFixed(1)} MB`,
        pages: kind === "pdf" ? 1 : 1,
        qualityScore: 94,
        malwarePassed: true,
        status: "passed",
        captureSource,
        statusMessage: "Malware scan & quality checks passed",
      };
    });
    addUploadItems(items);
    toast.success(`Added ${items.length} file(s) to the queue`);
  }

  const attention = attentionMessage();

  return (
    <AppLayout
      title="Document Upload & Ingestion"
      subtitle="Batch ingest scanned KYC documentation"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.9fr)]">
        <Card className="p-5 sm:p-6">
          <div className="flex min-h-[520px] flex-col rounded-lg border-2 border-dashed border-border bg-subtle/50 px-6 py-10 text-center transition-colors hover:border-cyan-accent hover:bg-cyan-accent/5">
            <div className="m-auto max-w-sm">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand/8 text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent">
                <CloudUpload className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-semibold">Drag & drop documents here</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Add scanned KYC files to the batch queue. Each file is checked for malware and image
                quality before processing. Incomplete uploads can be saved as draft and resumed
                later.
              </p>
              <select
                value={captureSource}
                onChange={(event) => setCaptureSource(event.target.value as typeof captureSource)}
                className="mt-5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
                aria-label="Capture source"
              >
                <option>File Upload</option>
                <option>TWAIN/ISIS Scanner</option>
                <option>Approved Mobile Capture Device</option>
              </select>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(event) => {
                  handleBrowseFiles(event.target.files);
                  event.currentTarget.value = "";
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
              >
                Browse files
              </button>
            </div>
            <p className="mt-8 text-xs text-muted-foreground">
              Supported formats: PDF, JPG, PNG. Max 25 MB per file. Drafts persist across refresh.
            </p>
          </div>
        </Card>

        <Card className="flex min-h-[520px] flex-col overflow-hidden">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">Upload Queue</h2>
              <p className="truncate text-xs text-muted-foreground">
                {passedCount} ready · {draftCount} draft · {rejectedCount} rejected
              </p>
            </div>
            <StatusBadge tone="info">{uploadQueue.length} Files</StatusBadge>
          </div>

          <ul className="flex-1 divide-y divide-border">
            {uploadQueue.length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">
                <p className="font-medium text-foreground">No files in queue</p>
                <p className="mt-1">
                  Browse files to start a batch, or resume a saved draft after upload.
                </p>
              </li>
            )}
            {uploadQueue.map((item) => (
              <li
                key={item.id}
                className={`space-y-3 px-5 py-4 ${
                  item.status === "rejected"
                    ? "bg-danger/4"
                    : item.status === "draft"
                      ? "bg-cyan-accent/5"
                      : ""
                }`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${
                      item.status === "rejected"
                        ? "bg-danger/10 text-danger"
                        : item.status === "uploading"
                          ? "bg-warning/12 text-warning"
                          : item.status === "draft"
                            ? "bg-cyan-accent/15 text-cyan-accent"
                            : "bg-brand/8 text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent"
                    }`}
                    aria-hidden
                  >
                    {item.status === "uploading" ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : item.status === "draft" ? (
                      <Bookmark className="h-5 w-5" />
                    ) : item.kind === "pdf" ? (
                      <FileText className="h-5 w-5" />
                    ) : (
                      <ImageIcon className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.fileName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.kind === "pdf"
                        ? "PDF"
                        : item.kind === "image"
                          ? "Image"
                          : "Pending type"}
                      {item.pages ? ` · ${item.pages} pages` : ""}
                      {` · ${item.sizeLabel}`}
                      {item.qualityScore != null ? ` · Quality ${item.qualityScore}/100` : ""}
                      {item.malwarePassed === true
                        ? " · Malware clear"
                        : item.malwarePassed === false
                          ? " · Malware failed"
                          : item.status === "uploading" || item.status === "draft"
                            ? " · Checks pending"
                            : ""}
                      {item.status === "uploading" && item.progress != null
                        ? ` · ${item.progress}% uploaded`
                        : ""}
                    </p>
                    {item.status === "draft" && item.draftSavedAt && (
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        Saved {item.draftSavedAt}
                      </p>
                    )}
                    {item.status === "uploading" && item.progress != null && (
                      <div className="mt-2 h-1.5 w-40 max-w-full overflow-hidden rounded-full bg-subtle">
                        <div
                          className="h-full rounded-full bg-cyan-accent"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                    {item.status === "draft" && item.progress != null && (
                      <div className="mt-2 h-1.5 w-40 max-w-full overflow-hidden rounded-full bg-subtle">
                        <div
                          className="h-full rounded-full bg-muted-foreground/40"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setPreviewItem(item)}
                  className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:border-brand hover:text-brand"
                >
                  Preview
                </button>

                {item.status === "passed" && (
                  <StatusBadge tone="success">
                    <ShieldCheck className="h-3.5 w-3.5" /> Malware &amp; quality OK
                  </StatusBadge>
                )}
                {item.status === "rejected" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="danger">
                      <XCircle className="h-3.5 w-3.5" />{" "}
                      {item.rejectionReason ?? "High glare & blur — rescan required"}
                    </StatusBadge>
                    <button
                      onClick={() => {
                        rescanUploadItem(item.id);
                        toast.success("Rescan complete — quality now 91/100");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Rescan
                    </button>
                  </div>
                )}
                {item.status === "uploading" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="warning">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Upload in progress
                    </StatusBadge>
                    <button
                      onClick={() => handleSaveDraft(item)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Save as Draft
                    </button>
                  </div>
                )}
                {item.status === "draft" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="info">
                      <Bookmark className="h-3.5 w-3.5" /> Draft saved
                    </StatusBadge>
                    <button
                      onClick={() => handleResume(item)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
                    >
                      <Play className="h-3.5 w-3.5" /> Resume
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {attention && (
            <div className="border-t border-border bg-warning/8 px-5 py-2.5 text-xs text-warning">
              {attention}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 border-t border-border bg-subtle/35 px-5 py-4">
            <button
              onClick={() => {
                uploadQueue.forEach((item) => removeUploadItem(item.id));
                toast.success("Upload queue cleared");
              }}
              className="rounded-md border border-border px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
            >
              Clear Queue
            </button>
            <button
              onClick={handleSubmit}
              className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
            >
              Submit to Maker
            </button>
          </div>
        </Card>
      </div>
      {previewItem && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-lg p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold">Document preview</h2>
                <p className="mt-1 text-xs text-muted-foreground">{previewItem.fileName}</p>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Close preview"
              >
                ×
              </button>
            </div>
            <div className="mt-4 rounded-md border border-border bg-canvas p-6 text-center">
              {previewItem.kind === "pdf" ? (
                <FileText className="mx-auto h-16 w-16 text-brand" />
              ) : (
                <ImageIcon className="mx-auto h-16 w-16 text-brand" />
              )}
              <p className="mt-3 text-xs text-muted-foreground">
                {previewItem.captureSource ?? captureSource} · {previewItem.sizeLabel}
              </p>
            </div>
            {previewItem.qualityBreakdown && (
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                {Object.entries(previewItem.qualityBreakdown).map(([key, value]) => (
                  <div key={key} className="rounded-md border border-border p-2">
                    <span className="block text-muted-foreground capitalize">
                      {key.replace(/([A-Z])/g, " $1")}
                    </span>
                    <span className="font-medium">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </AppLayout>
  );
}
