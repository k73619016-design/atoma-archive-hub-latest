import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import {
  ZoomIn,
  RotateCw,
  Crop,
  Sun,
  AlertCircle,
  Printer,
  Download,
  Mail,
  EyeOff,
  ZoomOut,
  Maximize2,
  Save,
} from "lucide-react";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { hasActivePermission } from "@/lib/roles";
import { toast } from "sonner";
import type { ArchiveDocument } from "@/lib/mock-data";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ViewerSearch = { id?: string };

export const Route = createFileRoute("/viewer")({
  validateSearch: (search: Record<string, unknown>): ViewerSearch => {
    const id = search["id"];
    return typeof id === "string" ? { id } : {};
  },
  head: () => ({
    meta: [
      { title: "Document Viewer | ATOMA" },
      {
        name: "description",
        content:
          "Review scanned identity documents side by side with OCR-extracted data before submitting to a Checker.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <Viewer />
    </RoleGate>
  ),
});

function Viewer() {
  const { id } = Route.useSearch();
  const { role, persona } = useRole();
  const {
    documents,
    users,
    policies,
    makerQueue,
    checkerQueue,
    archivedDocs,
    getDocument,
    submitToChecker,
    approveDocument,
    rejectDocument,
    logAccess,
    updateDocument,
    addAudit,
  } = useArchive();
  const navigate = useNavigate();

  const defaultDoc = useMemo(() => {
    if (id) return getDocument(id);
    if (role === "maker") return makerQueue[0] ?? documents[0];
    if (role === "checker") return checkerQueue[0] ?? documents[0];
    if (role === "retrieval")
      return archivedDocs[0] ?? documents.find((d) => d.status === "archived");
    return documents[0];
  }, [id, role, makerQueue, checkerQueue, archivedDocs, documents, getDocument]);

  const doc = id ? (getDocument(id) ?? defaultDoc) : defaultDoc;

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    nationalId: "",
    msisdn: "",
    iccid: "",
    kycCode: "",
    makerNotes: "",
  });
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectComments, setRejectComments] = useState("");
  const [hideWatermark, setHideWatermark] = useState(false);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(1);
  const [contrast, setContrast] = useState(1);
  const [cropEnabled, setCropEnabled] = useState(false);
  const [page, setPage] = useState(1);
  const [checkerChecks, setCheckerChecks] = useState([false, false, false]);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!doc) return;
    setForm({
      firstName: doc.firstName,
      lastName: doc.lastName,
      nationalId: doc.nationalId,
      msisdn: doc.msisdn,
      iccid: doc.iccid,
      kycCode: doc.kycCode,
      makerNotes: doc.makerNotes,
    });
    setHideWatermark(false);
  }, [doc]);

  useEffect(() => {
    if (role === "retrieval" && doc) {
      logAccess(`Viewed watermarked document ${doc.id}`, doc.msisdn, {
        userId: persona.userId,
        roleLabel: "Retrieval",
      });
    }
  }, [role, doc, logAccess, persona.userId, persona.roleLabel]);

  if (!doc) {
    return (
      <AppLayout title="Document Viewer" subtitle="No document selected">
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No document available. Open one from the Maker or Checker queue, or Search.
        </Card>
      </AppLayout>
    );
  }

  const nidValid = /^\d{13}$/.test(form.nationalId.replace(/\s/g, ""));
  const requiredOk =
    form.firstName.trim() &&
    form.lastName.trim() &&
    form.msisdn.trim() &&
    form.iccid.trim() &&
    form.kycCode.trim() &&
    nidValid;

  const watermarkParts = [
    policies.showUser ? persona.name.toUpperCase() : "",
    policies.showRole ? role.toUpperCase() : "",
    policies.showIp ? "10.44.12.87" : "",
  ].filter(Boolean);
  const watermarkLine = watermarkParts.join(" · ");
  const showWm = role === "retrieval" ? !hideWatermark : true;

  function attemptRestricted(action: "print" | "export" | "email" | "unwatermarked") {
    const labels = {
      print: "Print",
      export: "Export",
      email: "Email",
      unwatermarked: "View without watermark",
    };
    if (
      !hasActivePermission(
        users,
        persona.userId,
        role,
        action === "unwatermarked" ? "unwatermarked" : action,
      )
    ) {
      toast.error(`Restricted action blocked: ${labels[action]}`);
      logAccess(
        `${labels[action]} attempt blocked — insufficient permission (${doc!.id})`,
        doc!.msisdn,
        {
          userId: persona.userId,
          roleLabel: persona.roleLabel.split(" / ")[0] ?? persona.roleLabel,
        },
        action === "print" || action === "export" || action === "email" ? "Export" : "Access",
      );
      return;
    }
    if (action === "unwatermarked") {
      setHideWatermark((current) => !current);
      toast.success(hideWatermark ? "Watermark shown (audited)" : "Watermark hidden (audited)");
    } else if (action === "email") {
      setEmailOpen(true);
    } else {
      toast.success(`${labels[action]} started (demo)`);
    }
    logAccess(
      `${labels[action]} performed on ${doc!.id}`,
      doc!.msisdn,
      { userId: persona.userId, roleLabel: persona.roleLabel },
      action === "print" || action === "export" || action === "email" ? "Export" : "Access",
    );
  }

  function handleSubmitToChecker() {
    if (!requiredOk) {
      toast.error("Fix missing or invalid fields before submitting");
      return;
    }
    submitToChecker(
      doc!.id,
      {
        ...form,
        customerName: `${form.firstName} ${form.lastName}`.trim(),
      },
      { userId: persona.userId, roleLabel: "Maker" },
    );
    toast.success("Submitted to Checker");
    void navigate({ to: "/maker" });
  }

  function handleSaveEditedVersion() {
    if (!hasActivePermission(users, persona.userId, role, "edit")) {
      toast.error("Restricted action blocked: Edit");
      logAccess(
        `Document Edit attempt blocked (${doc!.id})`,
        doc!.msisdn,
        {
          userId: persona.userId,
          roleLabel: persona.roleLabel,
        },
        "Document Edit",
      );
      return;
    }
    const match = /^v(\d+)\.(\d+)$/.exec(doc!.version);
    const nextVersion = match ? `v${match[1]}.${Number(match[2]) + 1}` : "v1.1";
    updateDocument(doc!.id, { version: nextVersion });
    addAudit({
      userLabel: `${persona.userId} / ${persona.roleLabel}`,
      category: "Document Edit",
      targetMsisdn: doc!.msisdn,
      details: `Document Edit saved as ${nextVersion} (${doc!.id})`,
      ip: "10.44.12.87",
    });
    toast.success(`Saved edited version ${nextVersion}`);
  }

  function handleApprove() {
    approveDocument(doc!.id, { userId: persona.userId, roleLabel: "Checker" });
    toast.success("Approved for archive");
    void navigate({ to: "/checker" });
  }

  function handleReject() {
    if (!rejectComments.trim()) {
      toast.error("Add rejection comments");
      return;
    }
    rejectDocument(doc!.id, rejectComments.trim(), {
      userId: persona.userId,
      roleLabel: "Checker",
    });
    toast.message("Rejected — returned to Maker");
    setRejectOpen(false);
    void navigate({ to: "/checker" });
  }

  const subtitle =
    role === "retrieval"
      ? `Watermarked retrieval · ${doc.msisdn || doc.id}`
      : role === "checker"
        ? `Checker review · ${doc.msisdn || doc.id}`
        : `Maker / Checker workflow · ${doc.msisdn || doc.id}`;

  return (
    <AppLayout title="Document Viewer" subtitle={subtitle}>
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setHistoryOpen(true)}
          className="rounded-md border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:border-brand hover:text-brand"
        >
          Version history
        </button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-lg border border-border bg-canvas shadow-card">
          <div className="relative flex min-h-[460px] items-center justify-center p-6 sm:p-8">
            <div className="relative max-h-[520px] w-full max-w-md overflow-hidden rounded-md shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
              <img
                src="/tazkira-sample.png"
                alt="Scanned Afghan National ID (Tazkira) for review"
                className="max-h-[520px] w-full select-none object-contain"
                style={{
                  transform: `scale(${scale}) rotate(${rotation}deg)`,
                  filter: `brightness(${brightness}) contrast(${contrast})`,
                }}
                onContextMenu={(event) => event.preventDefault()}
                draggable={false}
              />

              {showWm && (
                <div
                  className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
                  aria-hidden="true"
                >
                  <div className="absolute left-1/2 top-1/2 flex w-[160%] -translate-x-1/2 -translate-y-1/2 -rotate-30 flex-col items-center gap-8">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="flex w-full justify-around gap-10">
                        {Array.from({ length: 3 }).map((__, j) => (
                          <div key={j} className="shrink-0 text-center leading-tight">
                            <p
                              className="text-[13px] font-bold tracking-[0.18em] text-black/45"
                              style={{
                                textShadow:
                                  "0 0 1px rgba(255,255,255,0.95), 0 1px 0 rgba(255,255,255,0.9), 0 -1px 0 rgba(255,255,255,0.9), 1px 0 0 rgba(255,255,255,0.9), -1px 0 0 rgba(255,255,255,0.9)",
                              }}
                            >
                              {watermarkLine}
                            </p>
                            <p
                              className="mt-0.5 font-mono text-[11px] font-semibold tracking-wide text-black/40"
                              style={{
                                textShadow:
                                  "0 0 1px rgba(255,255,255,0.95), 0 1px 0 rgba(255,255,255,0.9), 0 -1px 0 rgba(255,255,255,0.9), 1px 0 0 rgba(255,255,255,0.9), -1px 0 0 rgba(255,255,255,0.9)",
                              }}
                            >
                              10.44.12.87
                            </p>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {cropEnabled && (
              <div className="pointer-events-none absolute left-[12%] top-[12%] z-10 h-[76%] w-[76%] border-2 border-dashed border-cyan-accent" />
            )}
            <div className="absolute bottom-5 left-1/2 z-20 flex max-w-[95%] -translate-x-1/2 items-center gap-1 rounded-lg border border-white/10 bg-black/55 p-1.5 backdrop-blur">
              <button
                onClick={() => setScale((v) => Math.min(2, v + 0.1))}
                className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                onClick={() => setScale((v) => Math.max(0.5, v - 0.1))}
                className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                onClick={() => setRotation((v) => v + 90)}
                className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                aria-label="Rotate"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                onClick={() => setCropEnabled((v) => !v)}
                className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                aria-label="Toggle crop box"
              >
                <Crop className="h-4 w-4" />
              </button>
              <button
                onClick={() => setBrightness((v) => (v === 1 ? 1.2 : 1))}
                className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                aria-label="Brightness"
              >
                <Sun className="h-4 w-4" />
              </button>
              <button
                onClick={() => setContrast((v) => (v === 1 ? 1.35 : 1))}
                className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                aria-label="Auto-enhance"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              {hasActivePermission(users, persona.userId, role, "edit") && (
                <button
                  onClick={handleSaveEditedVersion}
                  className="rounded-md p-2 text-white/70 hover:bg-white/10 hover:text-cyan-accent"
                  aria-label="Save edited version"
                >
                  <Save className="h-4 w-4" />
                </button>
              )}
            </div>
            {doc.pages > 1 && (
              <div className="absolute right-3 top-3 z-20 flex items-center gap-2 rounded-md bg-black/55 px-2 py-1 text-[11px] text-white backdrop-blur">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  ←
                </button>
                <span>
                  Page {page} of {doc.pages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(doc.pages, p + 1))}
                  disabled={page === doc.pages}
                >
                  →
                </button>
              </div>
            )}
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 bg-black/70 px-3 py-1 text-center text-[10px] text-white/70">
              Protected View · Right-click &amp; download restricted
            </div>
          </div>
        </div>

        <Card className="flex flex-col p-5 sm:p-6">
          {role === "retrieval" ? (
            <RetrievalPanel doc={doc} onAction={attemptRestricted} hideWatermark={hideWatermark} />
          ) : role === "checker" ? (
            <CheckerPanel
              doc={doc}
              rejectOpen={rejectOpen}
              setRejectOpen={setRejectOpen}
              rejectComments={rejectComments}
              setRejectComments={setRejectComments}
              onApprove={handleApprove}
              onReject={handleReject}
              checkerChecks={checkerChecks}
              setCheckerChecks={setCheckerChecks}
            />
          ) : (
            <MakerPanel
              form={form}
              setForm={setForm}
              nidValid={nidValid}
              requiredOk={!!requiredOk}
              ocrConfidence={doc.ocrConfidence}
              onSubmit={() => setSubmitConfirmOpen(true)}
            />
          )}
        </Card>
      </div>
      <AlertDialog open={submitConfirmOpen} onOpenChange={setSubmitConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit to Checker?</AlertDialogTitle>
            <AlertDialogDescription>
              Validate {doc.customerName || `${form.firstName} ${form.lastName}`} · MSISDN{" "}
              {form.msisdn} · National ID {form.nationalId}. This creates a Checker workflow record.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitToChecker}>Submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {emailOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-5">
            <h2 className="text-sm font-semibold">Send via Microsoft Outlook</h2>
            <label className="mt-4 block text-xs text-muted-foreground" htmlFor="email-recipient">
              Recipient (@atoma.com.af)
            </label>
            <input
              id="email-recipient"
              defaultValue="recipient@atoma.com.af"
              className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
            <p className="mt-3 text-xs text-muted-foreground">
              Watermark status: {hideWatermark ? "Unwatermarked (restricted)" : "Watermarked"}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setEmailOpen(false)}
                className="rounded-md border border-border px-3 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  logAccess(
                    `Email sent via Microsoft Outlook (${doc.id})`,
                    doc.msisdn,
                    { userId: persona.userId, roleLabel: persona.roleLabel },
                    "Export",
                  );
                  setEmailOpen(false);
                  toast.success("Email queued in Microsoft Outlook");
                }}
                className="rounded-md bg-brand px-3 py-2 text-sm text-brand-foreground"
              >
                Send
              </button>
            </div>
          </Card>
        </div>
      )}
      {historyOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <Card className="w-full max-w-md p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Version history</h2>
              <button onClick={() => setHistoryOpen(false)}>×</button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-md border border-border p-3">
                <b>v1.0</b> · Immutable Original
                <br />
                <span className="text-xs text-muted-foreground">SHA-256: 3f92c…a91b</span>
                <p className="mt-1 text-xs text-danger">Deletion locked by retention policy</p>
              </div>
              {doc.version !== "v1.0" && (
                <div className="rounded-md border border-border p-3">
                  <b>{doc.version}</b> · Annotated working version
                  <br />
                  <span className="text-xs text-muted-foreground">
                    Maker/Checker review annotations
                  </span>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </AppLayout>
  );
}

function MakerPanel({
  form,
  setForm,
  nidValid,
  requiredOk,
  ocrConfidence,
  onSubmit,
}: {
  form: {
    firstName: string;
    lastName: string;
    nationalId: string;
    msisdn: string;
    iccid: string;
    kycCode: string;
    makerNotes: string;
  };
  setForm: Dispatch<SetStateAction<typeof form>>;
  nidValid: boolean;
  requiredOk: boolean;
  ocrConfidence: number;
  onSubmit: () => void;
}) {
  function field(
    key: keyof typeof form,
    label: string,
    opts?: { mono?: boolean; invalid?: boolean; hint?: string },
  ) {
    return (
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground" htmlFor={key}>
            {label}
          </label>
          {key === "firstName" && (
            <StatusBadge tone="success">OCR Confidence: {ocrConfidence}%</StatusBadge>
          )}
        </div>
        <input
          id={key}
          value={form[key]}
          onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
          aria-invalid={opts?.invalid}
          className={`w-full rounded-md border bg-surface px-3 py-2 text-sm outline-none focus:ring-2 ${
            opts?.invalid
              ? "border-danger bg-danger/4 text-danger focus:ring-danger/20"
              : "border-border focus:border-brand focus:ring-brand/15"
          } ${opts?.mono ? "font-mono text-xs" : ""}`}
        />
        {opts?.invalid && opts.hint && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {opts.hint}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 className="truncate text-sm font-semibold">OCR Data Entry &amp; KYC Link</h2>
        <StatusBadge tone="neutral">Maker</StatusBadge>
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">
        OCR Engine Version: OCR v4.2 · Extraction Timestamp: 2026-08-13 15:24:12 UTC
      </p>

      <div className="mt-6 space-y-4">
        {field("firstName", "First Name")}
        {field("lastName", "Last Name")}
        {field("nationalId", "National ID / ID number", {
          mono: true,
          invalid: form.nationalId.length > 0 && !nidValid,
          hint: "Validation Error: Must be exactly 13 digits",
        })}
        {field("msisdn", "MSISDN", { mono: true })}
        {field("iccid", "ICCID", { mono: true })}
        {field("kycCode", "KYC code", { mono: true })}
        <div>
          <label className="mb-2 block text-xs font-medium text-muted-foreground" htmlFor="notes">
            Maker Notes
          </label>
          <textarea
            id="notes"
            rows={3}
            value={form.makerNotes}
            onChange={(e) => setForm((f) => ({ ...f, makerNotes: e.target.value }))}
            placeholder="Optional remarks for the Checker…"
            className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
        </div>
      </div>

      {!requiredOk && (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-warning">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          Fix missing or invalid fields to enable submit
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row">
        <button
          disabled={!requiredOk}
          onClick={onSubmit}
          className="flex-1 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Submit to Checker
        </button>
      </div>
    </>
  );
}

function CheckerPanel({
  doc,
  rejectOpen,
  setRejectOpen,
  rejectComments,
  setRejectComments,
  onApprove,
  onReject,
  checkerChecks,
  setCheckerChecks,
}: {
  doc: ArchiveDocument;
  rejectOpen: boolean;
  setRejectOpen: (v: boolean) => void;
  rejectComments: string;
  setRejectComments: (v: string) => void;
  onApprove: () => void;
  onReject: () => void;
  checkerChecks: boolean[];
  setCheckerChecks: (checks: boolean[]) => void;
}) {
  const rows: [string, string][] = [
    ["Customer name", doc.customerName || `${doc.firstName} ${doc.lastName}`],
    ["MSISDN", doc.msisdn],
    ["ICCID", doc.iccid],
    ["National ID", doc.nationalId],
    ["KYC code", doc.kycCode],
    ["Maker notes", doc.makerNotes || "—"],
    ["Quality score", doc.qualityScore != null ? `${doc.qualityScore}/100` : "—"],
  ];

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 className="truncate text-sm font-semibold">Checker review</h2>
        <StatusBadge tone="warning">Pending approval</StatusBadge>
      </div>

      <ul className="mt-5 space-y-2">
        {["Document quality acceptable", "Metadata complete", "Maker corrections verified"].map(
          (item, index) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                checked={checkerChecks[index]}
                onChange={(event) =>
                  setCheckerChecks(
                    checkerChecks.map((value, i) => (i === index ? event.target.checked : value)),
                  )
                }
                className="h-4 w-4 accent-[var(--brand)]"
              />
              <span className={checkerChecks[index] ? "text-success" : ""}>{item}</span>
            </li>
          ),
        )}
      </ul>

      <dl className="mt-6 space-y-3">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[140px_minmax(0,1fr)] gap-2 text-sm">
            <dt className="text-xs font-medium text-muted-foreground">{k}</dt>
            <dd className="min-w-0 break-words font-medium">{v || "—"}</dd>
          </div>
        ))}
      </dl>

      {rejectOpen && (
        <div className="mt-5">
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground" htmlFor="rej">
            Rejection comments
          </label>
          <textarea
            id="rej"
            rows={3}
            value={rejectComments}
            onChange={(e) => setRejectComments(e.target.value)}
            placeholder="Explain what the Maker must fix…"
            className="w-full resize-none rounded-md border border-danger/40 bg-surface px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-danger/20"
          />
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row">
        <button
          onClick={onApprove}
          disabled={!checkerChecks.every(Boolean)}
          className="flex-1 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Approve for archive
        </button>
        {!rejectOpen ? (
          <button
            onClick={() => setRejectOpen(true)}
            className="flex-1 rounded-md border border-danger px-4 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger/8"
          >
            Reject with comments
          </button>
        ) : (
          <button
            onClick={onReject}
            className="flex-1 rounded-md bg-danger px-4 py-2.5 text-sm font-medium text-white transition-colors hover:opacity-90"
          >
            Confirm reject
          </button>
        )}
      </div>
    </>
  );
}

function RetrievalPanel({
  doc,
  onAction,
  hideWatermark,
}: {
  doc: ArchiveDocument;
  onAction: (a: "print" | "export" | "email" | "unwatermarked") => void;
  hideWatermark: boolean;
}) {
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <h2 className="truncate text-sm font-semibold">Archived document</h2>
        <StatusBadge tone="success">Archived · {doc.version}</StatusBadge>
      </div>
      <dl className="mt-6 space-y-3 text-sm">
        {(
          [
            ["Customer", doc.customerName],
            ["MSISDN", doc.msisdn],
            ["ICCID", doc.iccid],
            ["ID number", doc.nationalId],
            ["KYC code", doc.kycCode],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-2">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted-foreground">
        Access is audited. Extra actions require Admin-granted permissions.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-2 border-t border-border pt-5">
        <button
          onClick={() => onAction("print")}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
        >
          <Printer className="h-4 w-4" /> Print
        </button>
        <button
          onClick={() => onAction("export")}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
        >
          <Download className="h-4 w-4" /> Export
        </button>
        <button
          onClick={() => onAction("email")}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
        >
          <Mail className="h-4 w-4" /> Email
        </button>
        <button
          onClick={() => onAction("unwatermarked")}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
        >
          <EyeOff className="h-4 w-4" /> {hideWatermark ? "Show watermark" : "Hide watermark"}
        </button>
      </div>
    </>
  );
}
