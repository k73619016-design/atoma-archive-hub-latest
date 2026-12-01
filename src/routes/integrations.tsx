import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout, Card, RoleGate, StatusBadge } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { toast } from "sonner";

export const Route = createFileRoute("/integrations")({
  component: () => (
    <RoleGate>
      <IntegrationsPage />
    </RoleGate>
  ),
});

type IngestStatus = "Successful" | "Pending Queue" | "Duplicate Blocked" | "Failed";

function IntegrationsPage() {
  const { addAudit } = useArchive();
  const { persona } = useRole();
  const [rows, setRows] = useState<
    Array<{ id: string; event: string; hash: string; status: IngestStatus; error: string }>
  >([
    {
      id: "TXN-90341827",
      event: "New Activation",
      hash: "a4f2…c91e",
      status: "Successful",
      error: "—",
    },
    {
      id: "TXN-90341826",
      event: "Re-registration",
      hash: "78bd…41aa",
      status: "Pending Queue",
      error: "Awaiting ingestion",
    },
    {
      id: "TXN-90341825",
      event: "SIM Swap",
      hash: "912c…09df",
      status: "Failed",
      error: "API timeout after 30s",
    },
    {
      id: "TXN-90341824",
      event: "SIM Recycling",
      hash: "d661…b2c7",
      status: "Duplicate Blocked",
      error: "Document hash already archived",
    },
  ]);

  function update(id: string, action: "Retry Now" | "Manual Reprocess") {
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, status: "Successful", error: "—" } : row)),
    );
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Ingestion",
      targetMsisdn: "—",
      details: `${action} completed for ${id}`,
      ip: "172.16.4.11",
    });
    toast.success(`${action} completed`);
  }

  return (
    <AppLayout
      title="Integrations & API Transactions"
      subtitle="SIM registration ingestion and enterprise connectors"
    >
      <Card className="overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-sm font-semibold">SIM Registration Inbound Queue</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="px-5 py-3">Transaction ID</th>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">SHA-256 Hash</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Error details</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border/70">
                  <td className="px-5 py-3 font-mono text-xs">{row.id}</td>
                  <td className="px-5 py-3">{row.event}</td>
                  <td className="px-5 py-3 font-mono text-xs">{row.hash}</td>
                  <td className="px-5 py-3">
                    <StatusBadge
                      tone={
                        row.status === "Successful"
                          ? "success"
                          : row.status === "Failed"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {row.status}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-3 text-xs text-muted-foreground">{row.error}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => update(row.id, "Retry Now")}
                      className="mr-2 rounded-md border border-border px-2 py-1 text-xs"
                    >
                      Retry Now
                    </button>
                    <button
                      onClick={() => update(row.id, "Manual Reprocess")}
                      className="rounded-md border border-border px-2 py-1 text-xs"
                    >
                      Manual Reprocess
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {["mTLS", "OAuth 2.0", "IP Allowlist", "Service Account (SVC-API)"].map((badge) => (
          <Card key={badge} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{badge}</span>
              <StatusBadge tone="success">Enforced</StatusBadge>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {["IAM", "SMS/OTP Gateway", "Email (Microsoft Outlook)", "SIEM", "Data Warehouse"].map(
          (name) => (
            <Card key={name} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{name}</h3>
                <StatusBadge tone="success">Live</StatusBadge>
              </div>
              {name === "Data Warehouse" && (
                <p className="mt-3 text-xs font-medium text-warning">
                  Metadata-only sync by default (no KYC images)
                </p>
              )}
              {name !== "Data Warehouse" && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Enterprise connector operational
                </p>
              )}
            </Card>
          ),
        )}
      </div>
    </AppLayout>
  );
}
