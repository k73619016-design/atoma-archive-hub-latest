import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { FileSearch } from "lucide-react";

export const Route = createFileRoute("/maker")({
  head: () => ({
    meta: [
      { title: "Maker Queue | ATOMA" },
      {
        name: "description",
        content: "Review OCR data and enter KYC metadata before submitting to Checker.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <MakerQueue />
    </RoleGate>
  ),
});

function statusTone(status: string) {
  if (status === "rejected") return "danger" as const;
  return "warning" as const;
}

function MakerQueue() {
  const { makerQueue } = useArchive();

  return (
    <AppLayout
      title="Maker Queue"
      subtitle="Documents awaiting OCR review and KYC metadata entry"
    >
      <Card className="overflow-hidden">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">Pending data entry</h2>
            <p className="truncate text-xs text-muted-foreground">
              Includes new submissions and Checker rejections
            </p>
          </div>
          <StatusBadge tone="warning">{makerQueue.length} items</StatusBadge>
        </div>

        {makerQueue.length === 0 ? (
          <div className="px-5 py-16 text-center text-sm text-muted-foreground">
            No documents waiting. Switch to Operator and submit a batch to populate this queue.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-sm">
              <thead>
                <tr className="border-b border-border bg-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Document</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Uploaded</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {makerQueue.map((doc) => (
                  <tr
                    key={doc.id}
                    className="border-b border-border/70 last:border-0 hover:bg-subtle/60"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium">{doc.fileName}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{doc.id}</p>
                      {doc.checkerComments && doc.status === "rejected" && (
                        <p className="mt-1 text-xs text-danger">{doc.checkerComments}</p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{doc.docType}</td>
                    <td className="px-5 py-3">
                      <StatusBadge tone={statusTone(doc.status)}>
                        {doc.status === "rejected" ? "Rejected — fix" : "Ready for Maker"}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">
                      {doc.uploadedAt}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to="/viewer"
                        search={{ id: doc.id }}
                        className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
                      >
                        <FileSearch className="h-3.5 w-3.5" /> Open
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
