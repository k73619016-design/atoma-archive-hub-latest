import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { FileCheck2 } from "lucide-react";

export const Route = createFileRoute("/checker")({
  head: () => ({
    meta: [
      { title: "Approval Queue | ATOMA" },
      {
        name: "description",
        content: "Review Maker submissions and approve or reject documents for archive.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <CheckerQueue />
    </RoleGate>
  ),
});

function CheckerQueue() {
  const { checkerQueue } = useArchive();

  return (
    <AppLayout
      title="Approval Queue"
      subtitle="Verify document quality, completeness, and Maker corrections"
    >
      <Card className="overflow-hidden">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">Pending Checker approval</h2>
            <p className="truncate text-xs text-muted-foreground">
              Approve for archive or reject with comments
            </p>
          </div>
          <StatusBadge tone="warning">{checkerQueue.length} pending</StatusBadge>
        </div>

        {checkerQueue.length === 0 ? (
          <div className="px-5 py-16 text-center text-sm text-muted-foreground">
            No documents awaiting approval. Switch to Maker and submit KYC metadata.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead>
                <tr className="border-b border-border bg-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">MSISDN</th>
                  <th className="px-5 py-3 font-medium">KYC code</th>
                  <th className="px-5 py-3 font-medium">Document</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {checkerQueue.map((doc) => (
                  <tr
                    key={doc.id}
                    className="border-b border-border/70 last:border-0 hover:bg-subtle/60"
                  >
                    <td className="px-5 py-3 font-medium">
                      {doc.customerName || `${doc.firstName} ${doc.lastName}`.trim() || "—"}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs">{doc.msisdn || "—"}</td>
                    <td className="px-5 py-3 font-mono text-xs">{doc.kycCode || "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{doc.fileName}</td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to="/viewer"
                        search={{ id: doc.id }}
                        className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" /> Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppLayout>
  );
}
