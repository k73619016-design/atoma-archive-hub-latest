import { createFileRoute, Link } from "@tanstack/react-router";
import type { ComponentType } from "react";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import {
  Archive,
  Clock,
  AlertTriangle,
  TrendingUp,
  CloudUpload,
  ClipboardList,
  FileCheck2,
  Search,
  ScrollText,
  Server,
  DatabaseBackup,
  Activity,
} from "lucide-react";
import { useRole } from "@/hooks/use-role";
import { useArchive } from "@/hooks/use-archive";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Operational Dashboard | ATOMA Digital Archiving" },
      {
        name: "description",
        content:
          "Monitor archived telecom documents, pending maker reviews and live ingestion status across ATOMA platforms.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <Home />
    </RoleGate>
  ),
});

const INGEST_ROWS = [
  { id: "TXN-90341827", src: "SIM Reg Platform", status: "Successful", ts: "2026-08-13 15:22:41 UTC" },
  { id: "TXN-90341826", src: "Corporate KYC Portal", status: "Pending Queue", ts: "2026-08-13 15:21:03 UTC" },
  { id: "TXN-90341825", src: "Retail POS Gateway", status: "Failed - Retry", ts: "2026-08-13 15:19:57 UTC" },
  { id: "TXN-90341824", src: "SIM Reg Platform", status: "Successful", ts: "2026-08-13 15:18:12 UTC" },
  { id: "TXN-90341823", src: "Agent Mobile App", status: "Successful", ts: "2026-08-13 15:16:44 UTC" },
  { id: "TXN-90341822", src: "Corporate KYC Portal", status: "Pending Queue", ts: "2026-08-13 15:14:09 UTC" },
  { id: "TXN-90341821", src: "Retail POS Gateway", status: "Failed - Retry", ts: "2026-08-13 15:11:38 UTC" },
];

function tone(status: string) {
  if (status === "Successful") return "success" as const;
  if (status === "Pending Queue") return "warning" as const;
  return "danger" as const;
}

function Home() {
  const { role } = useRole();
  if (role === "admin") return <AdminHome />;
  if (role === "operator") return <OperatorHome />;
  if (role === "maker") return <MakerHome />;
  if (role === "checker") return <CheckerHome />;
  if (role === "retrieval") return <RetrievalHome />;
  return <AuditorHome />;
}

function AdminHome() {
  const { makerQueue, archivedDocs, uploadQueue } = useArchive();

  const draftCount = uploadQueue.filter((q) => q.status === "draft").length;
  const readyCount = uploadQueue.filter((q) => q.status === "passed").length;
  const awaitingChecks = uploadQueue.filter(
    (q) => q.status === "uploading" || q.status === "ready",
  ).length;

  const metrics = [
    {
      label: "Total Archived Documents",
      value: String(1_284_902 + archivedDocs.length),
      delta: `${archivedDocs.length} newly archived`,
      icon: Archive,
      tone: "brand" as const,
    },
    {
      label: "Pending Maker Reviews",
      value: String(makerQueue.length),
      delta: "Awaiting Maker action",
      icon: Clock,
      tone: "warning" as const,
    },
    {
      label: "Failed API Ingestions",
      value: "126",
      delta: "18 in the last hour",
      icon: AlertTriangle,
      tone: "danger" as const,
    },
  ];

  const health = [
    {
      label: "Draft uploads",
      value: `${draftCount} saved · resume to continue`,
      icon: Server,
    },
    {
      label: "Awaiting checks",
      value: `${awaitingChecks} uploading · ${readyCount} ready for Maker`,
      icon: DatabaseBackup,
    },
    { label: "System health", value: "All services operational", icon: Activity },
  ];

  return (
    <AppLayout title="Operational Dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(({ label, value, delta, icon: Icon, tone: t }) => (
          <MetricCard key={label} label={label} value={value} delta={delta} Icon={Icon} tone={t} />
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {health.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-brand/8 text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate text-sm font-medium">{value}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <IngestionTable />
    </AppLayout>
  );
}

function OperatorHome() {
  const { uploadQueue } = useArchive();
  const rejected = uploadQueue.filter((q) => q.status === "rejected").length;
  const passed = uploadQueue.filter((q) => q.status === "passed").length;
  const drafts = uploadQueue.filter((q) => q.status === "draft").length;

  return (
    <AppLayout title="Operator workspace" subtitle="Scan, quality-check, and submit batches to Maker">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Draft uploads"
          value={String(drafts)}
          delta={drafts > 0 ? "Resume to finish checks" : "No drafts saved"}
          Icon={CloudUpload}
          tone="brand"
        />
        <MetricCard
          label="Quality failures"
          value={String(rejected)}
          delta="Rescan required"
          Icon={AlertTriangle}
          tone="danger"
        />
        <MetricCard
          label="Ready for Maker"
          value={String(passed)}
          delta="Passed malware & quality"
          Icon={Clock}
          tone="warning"
        />
      </div>
      <Card className="mt-6 p-6 text-center">
        <p className="text-sm text-muted-foreground">
          Open the upload workspace to rescan failed documents, resume drafts, and submit the batch.
        </p>
        <Link
          to="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:bg-cyan-accent hover:text-foreground"
        >
          Go to Upload
        </Link>
      </Card>
    </AppLayout>
  );
}

function MakerHome() {
  const { makerQueue } = useArchive();
  return (
    <AppLayout title="Maker workspace" subtitle="OCR review and KYC metadata entry">
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard
          label="Pending data entry"
          value={String(makerQueue.length)}
          delta="Includes Checker rejections"
          Icon={ClipboardList}
          tone="warning"
        />
        <MetricCard
          label="Rejected by Checker"
          value={String(makerQueue.filter((d) => d.status === "rejected").length)}
          delta="Needs correction"
          Icon={AlertTriangle}
          tone="danger"
        />
      </div>
      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">Queue preview</h2>
        </div>
        <ul className="divide-y divide-border">
          {makerQueue.slice(0, 5).map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <span className="min-w-0 truncate font-medium">{d.fileName}</span>
              <Link
                to="/viewer"
                search={{ id: d.id }}
                className="shrink-0 text-xs font-medium text-brand dark:text-cyan-accent"
              >
                Open
              </Link>
            </li>
          ))}
          {makerQueue.length === 0 && (
            <li className="px-5 py-8 text-center text-sm text-muted-foreground">Queue empty</li>
          )}
        </ul>
        <div className="border-t border-border px-5 py-3">
          <Link to="/maker" className="text-sm font-medium text-brand dark:text-cyan-accent">
            Open full Maker queue →
          </Link>
        </div>
      </Card>
    </AppLayout>
  );
}

function CheckerHome() {
  const { checkerQueue } = useArchive();
  return (
    <AppLayout title="Checker workspace" subtitle="Approve or reject Maker submissions">
      <MetricCard
        label="Pending approvals"
        value={String(checkerQueue.length)}
        delta="Awaiting your review"
        Icon={FileCheck2}
        tone="warning"
      />
      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">Approval preview</h2>
        </div>
        <ul className="divide-y divide-border">
          {checkerQueue.slice(0, 5).map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <span className="min-w-0 truncate">
                <span className="font-medium">{d.customerName || d.fileName}</span>
                <span className="ml-2 font-mono text-xs text-muted-foreground">{d.msisdn}</span>
              </span>
              <Link
                to="/viewer"
                search={{ id: d.id }}
                className="shrink-0 text-xs font-medium text-brand dark:text-cyan-accent"
              >
                Review
              </Link>
            </li>
          ))}
          {checkerQueue.length === 0 && (
            <li className="px-5 py-8 text-center text-sm text-muted-foreground">Nothing pending</li>
          )}
        </ul>
        <div className="border-t border-border px-5 py-3">
          <Link to="/checker" className="text-sm font-medium text-brand dark:text-cyan-accent">
            Open full approval queue →
          </Link>
        </div>
      </Card>
    </AppLayout>
  );
}

function RetrievalHome() {
  const { archivedDocs } = useArchive();
  return (
    <AppLayout title="Retrieval workspace" subtitle="Search and view watermarked archives">
      <MetricCard
        label="Searchable archives"
        value={String(archivedDocs.length)}
        delta="In demo index"
        Icon={Search}
        tone="brand"
      />
      <Card className="mt-6 p-6">
        <p className="text-sm text-muted-foreground">
          Search by MSISDN, name, ICCID, ID number, or KYC code. Print/export require extra
          permissions.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {archivedDocs.slice(0, 4).map((d) => (
            <Link
              key={d.id}
              to="/viewer"
              search={{ id: d.id }}
              className="rounded-md border border-border px-3 py-1.5 text-xs hover:border-brand dark:hover:border-cyan-accent"
            >
              {d.msisdn || d.customerName}
            </Link>
          ))}
        </div>
        <Link
          to="/search"
          className="mt-5 inline-flex rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:bg-cyan-accent hover:text-foreground"
        >
          Open Search
        </Link>
      </Card>
    </AppLayout>
  );
}

function AuditorHome() {
  const { auditEvents } = useArchive();
  const exports = auditEvents.filter((e) => e.category === "Export").length;
  const workflow = auditEvents.filter((e) => e.category === "Workflow").length;

  return (
    <AppLayout title="Auditor workspace" subtitle="Compliance snapshot across access and workflow">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Audit events"
          value={String(auditEvents.length)}
          delta="Live demo log"
          Icon={ScrollText}
          tone="brand"
        />
        <MetricCard
          label="Maker / Checker actions"
          value={String(workflow)}
          delta="Workflow category"
          Icon={ClipboardList}
          tone="warning"
        />
        <MetricCard
          label="Print / export events"
          value={String(exports)}
          delta="Including blocked attempts"
          Icon={AlertTriangle}
          tone="danger"
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/audit"
          className="rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:bg-cyan-accent hover:text-foreground"
        >
          Open audit trail
        </Link>
        <Link
          to="/reports"
          className="rounded-md border border-border px-4 py-2.5 text-sm font-medium hover:border-brand dark:hover:border-cyan-accent"
        >
          Generate reports
        </Link>
      </div>
    </AppLayout>
  );
}

function MetricCard({
  label,
  value,
  delta,
  Icon,
  tone: t,
}: {
  label: string;
  value: string;
  delta: string;
  Icon: ComponentType<{ className?: string }>;
  tone: "brand" | "warning" | "danger";
}) {
  return (
    <Card className="p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p
            className={`mt-3 text-3xl font-semibold tracking-tight ${
              t === "warning" ? "text-warning" : t === "danger" ? "text-danger" : "text-foreground"
            }`}
          >
            {value}
          </p>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingUp className="h-3 w-3 shrink-0" />
            <span className="truncate">{delta}</span>
          </p>
        </div>
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
            t === "warning"
              ? "bg-warning/12 text-warning"
              : t === "danger"
                ? "bg-danger/10 text-danger"
                : "bg-brand/8 text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}

function IngestionTable() {
  return (
    <Card className="mt-6 overflow-hidden">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">Live Ingestion Monitor</h2>
          <p className="truncate text-xs text-muted-foreground">Auto-refreshing every 15 seconds</p>
        </div>
        <StatusBadge tone="info">Live</StatusBadge>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border bg-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-5 py-3 font-medium">Transaction ID</th>
              <th className="px-5 py-3 font-medium">Source</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {INGEST_ROWS.map((r) => (
              <tr key={r.id} className="border-b border-border/70 last:border-0 hover:bg-subtle/60">
                <td className="px-5 py-3 font-mono text-xs text-foreground">{r.id}</td>
                <td className="px-5 py-3 text-muted-foreground">{r.src}</td>
                <td className="px-5 py-3">
                  <StatusBadge tone={tone(r.status)}>{r.status}</StatusBadge>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{r.ts}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
