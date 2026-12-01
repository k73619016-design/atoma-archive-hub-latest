import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout, Card, RoleGate, StatusBadge } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { toast } from "sonner";

export const Route = createFileRoute("/migration")({
  component: () => (
    <RoleGate>
      <MigrationPage />
    </RoleGate>
  ),
});

function MigrationPage() {
  const { addAudit } = useArchive();
  const { persona } = useRole();
  const [exceptions, setExceptions] = useState([
    { id: "EX-1042", issue: "Unmatched MSISDN", detail: "0790 555 219", resolved: false },
    {
      id: "EX-1058",
      issue: "Low DPI document",
      detail: "national_id_batch_442.jpg",
      resolved: false,
    },
  ]);

  function resolve(id: string) {
    setExceptions((current) =>
      current.map((item) => (item.id === id ? { ...item, resolved: true } : item)),
    );
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Workflow",
      targetMsisdn: "—",
      details: `Migration exception ${id} resolved`,
      ip: "10.44.7.55",
    });
    toast.success("Exception resolved");
  }

  function downloadReport() {
    const csv =
      "Batch,Load,Index,MSISDN Mapping,Quality Check,Reconciliation\nMIG-2026-08,100%,100%,98%,96%,94%\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "atoma-migration-report.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppLayout
      title="Legacy Data Migration"
      subtitle="Onboarding ATOMA's existing digitized archive"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Migrated", "1,284,902", "success"],
          ["Failed", "126", "danger"],
          ["Exceptions", String(exceptions.filter((item) => !item.resolved).length), "warning"],
        ].map(([label, value, tone]) => (
          <Card key={label} className="p-5">
            <p className="text-xs uppercase text-muted-foreground">{label}</p>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-3xl font-semibold">{value}</p>
              <StatusBadge tone={tone as "success" | "danger" | "warning"}>{label}</StatusBadge>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Batch MIG-2026-08</h2>
          <StatusBadge tone="warning">94% reconciled</StatusBadge>
        </div>
        <div className="grid gap-3 md:grid-cols-5">
          {[
            ["Load", 100],
            ["Index", 100],
            ["MSISDN Mapping", 98],
            ["Quality Check", 96],
            ["Reconciliation", 94],
          ].map(([stage, progress]) => (
            <div key={String(stage)} className="rounded-md border border-border p-3">
              <p className="text-xs font-medium">{stage}</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-subtle">
                <div className="h-full bg-brand" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-right text-xs text-muted-foreground">{progress}%</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">Exception resolution</h2>
          <button
            onClick={downloadReport}
            className="rounded-md border border-border px-3 py-2 text-xs font-medium"
          >
            Download Migration Report
          </button>
        </div>
        <div className="divide-y divide-border">
          {exceptions.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div>
                <p className="text-sm font-medium">{item.issue}</p>
                <p className="text-xs text-muted-foreground">
                  {item.id} · {item.detail}
                </p>
              </div>
              <button
                onClick={() => resolve(item.id)}
                disabled={item.resolved}
                className="rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-50"
              >
                {item.resolved ? "Resolved" : "Resolve Exception"}
              </button>
            </div>
          ))}
        </div>
      </Card>
    </AppLayout>
  );
}
