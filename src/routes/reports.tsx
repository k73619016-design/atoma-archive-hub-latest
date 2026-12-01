import { createFileRoute } from "@tanstack/react-router";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { FileBarChart, Download } from "lucide-react";
import { toast } from "sonner";
import { nowUtcLabel } from "@/lib/mock-data";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Compliance Reports | ATOMA" },
      {
        name: "description",
        content:
          "Generate audit and compliance reports for Maker/Checker activity and access history.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <ReportsPage />
    </RoleGate>
  ),
});

function ReportsPage() {
  const { auditEvents, documents, makerQueue, checkerQueue, addAudit } = useArchive();
  const { persona } = useRole();

  const workflowCount = auditEvents.filter((e) => e.category === "Workflow").length;
  const exportCount = auditEvents.filter((e) => e.category === "Export").length;
  const accessCount = auditEvents.filter(
    (e) => e.category === "Access" || e.category === "Retrieval",
  ).length;

  function generate(kind: string) {
    addAudit({
      userLabel: `${persona.userId} / Auditor`,
      category: "Access",
      targetMsisdn: "—",
      details: `Generated compliance report: ${kind}`,
      ip: "10.44.30.12",
    });
    toast.success(`${kind} report downloaded (demo)`, {
      description: `Generated ${nowUtcLabel()}`,
    });
  }

  return (
    <AppLayout
      title="Audit & Compliance Reports"
      subtitle="Export Maker/Checker, access, and retention evidence packs"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Workflow actions</p>
          <p className="mt-2 text-3xl font-semibold">{workflowCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Print / export events
          </p>
          <p className="mt-2 text-3xl font-semibold">{exportCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Access / retrieval
          </p>
          <p className="mt-2 text-3xl font-semibold">{accessCount}</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {[
          {
            title: "Maker / Checker activity report",
            desc: `Covers ${makerQueue.length} Maker queue items and ${checkerQueue.length} pending approvals, plus historical workflow events.`,
            kind: "Maker-Checker Activity",
          },
          {
            title: "Access & retrieval report",
            desc: "Logins, watermarked views, and blocked print/export attempts.",
            kind: "Access & Retrieval",
          },
          {
            title: "Export / print / email history",
            desc: "Every successful and blocked export action for compliance sampling.",
            kind: "Export History",
          },
          {
            title: "Full compliance pack",
            desc: `All ${auditEvents.length} audit events and ${documents.length} documents in the demo store.`,
            kind: "Full Compliance Pack",
          },
        ].map((r) => (
          <Card key={r.kind} className="flex flex-col p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand/8 text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent">
                <FileBarChart className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold">{r.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
              </div>
              <StatusBadge tone="info">PDF</StatusBadge>
            </div>
            <button
              onClick={() => generate(r.kind)}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
            >
              <Download className="h-4 w-4" /> Generate report
            </button>
          </Card>
        ))}
      </div>
    </AppLayout>
  );
}
