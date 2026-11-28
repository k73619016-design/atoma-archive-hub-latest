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
  CheckSquare,
} from "lucide-react";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { hasPermission } from "@/lib/roles";
import { toast } from "sonner";
import type { ArchiveDocument } from "@/lib/mock-data";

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
    makerQueue,
    checkerQueue,
    archivedDocs,
    getDocument,
    submitToChecker,
    approveDocument,
    rejectDocument,
    logAccess,
  } = useArchive();
  const navigate = useNavigate();

  const defaultDoc = useMemo(() => {
    if (id) return getDocument(id);
    if (role === "maker") return makerQueue[0] ?? documents[0];
    if (role === "checker") return checkerQueue[0] ?? documents[0];
    if (role === "retrieval") return archivedDocs[0] ?? documents.find((d) => d.status === "archived");
    return documents[0];
  }, [id, role, makerQueue, checkerQueue, archivedDocs, documents, getDocument]);

  const doc = id ? getDocument(id) ?? defaultDoc : defaultDoc;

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
  }, [doc?.id]);

  useEffect(() => {
    if (role === "retrieval" && doc) {
      logAccess(`Viewed watermarked document ${doc.id}`, doc.msisdn, {
        userId: persona.userId,
        roleLabel: "Retrieval",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- log once per doc open for retrieval
  }, [role, doc?.id]);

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

  const watermarkLine = `${persona.name.toUpperCase()} · ${role.toUpperCase()}`;
  const showWm = role === "retrieval" ? !hideWatermark : true;

  function attemptRestricted(action: "print" | "export" | "email" | "unwatermarked") {
    const labels = {
      print: "Print",
      export: "Export",
      email: "Email",
      unwatermarked: "View without watermark",
    };
    if (!hasPermission(role, action === "unwatermarked" ? "unwatermarked" : action)) {
      toast.error(`Restricted action blocked: ${labels[action]}`);
      logAccess(
        `${labels[action]} attempt blocked — insufficient permission (${doc!.id})`,
        doc!.msisdn,
        { userId: persona.userId, roleLabel: persona.roleLabel.split(" / ")[0] ?? persona.roleLabel },
        action === "print" || action === "export" || action === "email" ? "Export" : "Access",
      );
      return;
    }
    if (action === "unwatermarked") {
      setHideWatermark(true);
      toast.success("Watermark hidden (audited)");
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
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-lg border border-border bg-canvas shadow-card">
          <div className="relative flex min-h-[460px] items-center justify-center p-6 sm:p-8">
            <div className="relative max-h-[520px] w-full max-w-md overflow-hidden rounded-md shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
              <img
                src="/tazkira-sample.png"
                alt="Scanned Afghan National ID (Tazkira) for review"
                className="max-h-[520px] w-full object-contain"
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

            <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-white/10 bg-black/55 p-1.5 backdrop-blur">
              {[ZoomIn, RotateCw, Crop, Sun].map((Icon, i) => (
                <button
                  key={i}
                  className="rounded-md p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-cyan-accent"
                  aria-label="Canvas tool"
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <Card className="flex flex-col p-5 sm:p-6">
          {role === "retrieval" ? (
            <RetrievalPanel
              doc={doc}
              onAction={attemptRestricted}
              hideWatermark={hideWatermark}
            />
          ) : role === "checker" ? (
            <CheckerPanel
              doc={doc}
              rejectOpen={rejectOpen}
              setRejectOpen={setRejectOpen}
              rejectComments={rejectComments}
              setRejectComments={setRejectComments}
              onApprove={handleApprove}
              onReject={handleReject}
            />
          ) : (
            <MakerPanel
              form={form}
              setForm={setForm}
              nidValid={nidValid}
              requiredOk={!!requiredOk}
              ocrConfidence={doc.ocrConfidence}
              onSubmit={handleSubmitToChecker}
            />
          )}
        </Card>
      </div>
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
}: {
  doc: ArchiveDocument;
  rejectOpen: boolean;
  setRejectOpen: (v: boolean) => void;
  rejectComments: string;
  setRejectComments: (v: string) => void;
  onApprove: () => void;
  onReject: () => void;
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
        {[
          "Document quality acceptable",
          "Metadata complete",
          "Maker corrections verified",
        ].map((item) => (
          <li
            key={item}
            className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
          >
            <CheckSquare className="h-4 w-4 text-success" />
            {item}
          </li>
        ))}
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
          className="flex-1 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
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
          <EyeOff className="h-4 w-4" /> {hideWatermark ? "No watermark" : "No watermark"}
        </button>
      </div>
    </>
  );
}
