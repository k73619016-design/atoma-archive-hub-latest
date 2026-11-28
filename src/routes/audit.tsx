import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { Download, Filter, Search } from "lucide-react";
import { useArchive } from "@/hooks/use-archive";
import { toast } from "sonner";
import type { AuditCategory } from "@/lib/mock-data";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Immutable Audit Trail | ATOMA" },
      {
        name: "description",
        content:
          "Tamper-proof chronological log of every login, document change and approval action inside the ATOMA archive.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <Audit />
    </RoleGate>
  ),
});

type TabId = "access" | "export" | "version" | "workflow" | "all";

const TABS: { id: TabId; label: string; categories?: AuditCategory[] }[] = [
  { id: "all", label: "All events" },
  { id: "access", label: "Access logs", categories: ["Access", "Authentication", "Retrieval"] },
  { id: "export", label: "Print / Export / Email", categories: ["Export"] },
  { id: "version", label: "Version history", categories: ["Version", "Document Edit"] },
  { id: "workflow", label: "Maker & Checker", categories: ["Workflow"] },
];

function Audit() {
  const { auditEvents } = useArchive();
  const [tab, setTab] = useState<TabId>("all");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const tabDef = TABS.find((t) => t.id === tab);
    let rows = auditEvents;
    if (tabDef?.categories) {
      rows = rows.filter((e) => tabDef.categories!.includes(e.category));
    }
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      (e) =>
        e.userLabel.toLowerCase().includes(needle) ||
        e.details.toLowerCase().includes(needle) ||
        e.targetMsisdn.toLowerCase().includes(needle) ||
        e.ip.toLowerCase().includes(needle) ||
        e.category.toLowerCase().includes(needle),
    );
  }, [auditEvents, tab, q]);

  return (
    <AppLayout
      title="Immutable Audit Trail"
      subtitle="Write-once event log · retained for 10 years"
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
              tab === t.id
                ? "bg-brand/10 text-brand ring-brand/25 dark:bg-cyan-accent/15 dark:text-cyan-accent dark:ring-cyan-accent/25"
                : "bg-subtle text-muted-foreground ring-border hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search audit logs"
              placeholder="Search audit logs by user, MSISDN, action, or IP"
              className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/15 dark:focus:border-cyan-accent dark:focus:ring-cyan-accent/15"
            />
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button
              onClick={() => toast.success("Audit CSV export started (demo)")}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent">
              <Filter className="h-4 w-4" /> Advanced Filter
            </button>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="truncate text-sm font-semibold">System Event Log</h2>
          <p className="truncate text-xs text-muted-foreground">
            All timestamps centralized in UTC · {filtered.length} events in view
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-border bg-subtle/70 text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">Timestamp</th>
                <th className="px-4 py-2.5 font-medium">User ID / Role</th>
                <th className="px-4 py-2.5 font-medium">Event Category</th>
                <th className="px-4 py-2.5 font-medium">Target MSISDN</th>
                <th className="px-4 py-2.5 font-medium">Action Details</th>
                <th className="px-4 py-2.5 font-medium">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, i) => (
                <tr
                  key={row.id}
                  className={`border-b border-border/60 last:border-0 hover:bg-cyan-accent/5 ${
                    i % 2 === 1 ? "bg-subtle/60" : ""
                  }`}
                >
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-muted-foreground">
                    {row.timestamp}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs">{row.userLabel}</td>
                  <td className="whitespace-nowrap px-4 py-2">
                    <StatusBadge tone="neutral">{row.category}</StatusBadge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs">
                    {row.targetMsisdn}
                  </td>
                  <td className="px-4 py-2">{row.details}</td>
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-muted-foreground">
                    {row.ip}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppLayout>
  );
}
