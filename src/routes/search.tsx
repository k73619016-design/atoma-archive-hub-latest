import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout, Card, RoleGate, StatusBadge } from "@/components/AppLayout";
import { Search, SlidersHorizontal, Download, Eye, Printer } from "lucide-react";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { hasPermission } from "@/lib/roles";
import { toast } from "sonner";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q.trim() ? { q: q.trim() } : {};
  },
  head: () => ({
    meta: [
      { title: "Search & Retrieval | ATOMA Digital Archiving" },
      {
        name: "description",
        content:
          "Retrieve archived subscriber documents by MSISDN, customer name, ICCID, ID number or KYC code.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <SearchPage />
    </RoleGate>
  ),
});

function SearchPage() {
  const { archivedDocs, documents, logAccess } = useArchive();
  const { role, persona } = useRole();
  const { q: initialQuery } = Route.useSearch();
  const [query, setQuery] = useState(initialQuery ?? "");
  const [showFilters, setShowFilters] = useState(false);
  const [field, setField] = useState<"all" | "msisdn" | "name" | "iccid" | "nid" | "kyc">("all");

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
  }, [initialQuery]);

  const canPrint = hasPermission(role, "print");
  const canExport = hasPermission(role, "export");

  const source = role === "retrieval" || role === "auditor" ? archivedDocs : documents.filter((d) => d.status === "archived" || d.status === "ready_for_checker");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s/g, "");
    if (!q) return source;
    return source.filter((d) => {
      const msisdn = d.msisdn.toLowerCase().replace(/\s/g, "");
      const name = d.customerName.toLowerCase();
      const iccid = d.iccid.toLowerCase();
      const nid = d.nationalId.toLowerCase();
      const kyc = d.kycCode.toLowerCase();
      if (field === "msisdn") return msisdn.includes(q);
      if (field === "name") return name.includes(query.trim().toLowerCase());
      if (field === "iccid") return iccid.includes(q);
      if (field === "nid") return nid.includes(q);
      if (field === "kyc") return kyc.includes(q);
      return (
        msisdn.includes(q) ||
        name.includes(query.trim().toLowerCase()) ||
        iccid.includes(q) ||
        nid.includes(q) ||
        kyc.includes(q)
      );
    });
  }, [query, field, source]);

  return (
    <AppLayout title="Search & Retrieval" subtitle={`${archivedDocs.length} archived documents indexed`}>
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by MSISDN, name, ICCID, ID number, or KYC code"
              className="w-full rounded-md border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <div className="flex shrink-0 gap-3">
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
            <button
              onClick={() => {
                if (!canExport) {
                  toast.error("Restricted action blocked: Export");
                  logAccess("Export attempt blocked — insufficient permission", "—", {
                    userId: persona.userId,
                    roleLabel: "Retrieval",
                  }, "Export");
                  return;
                }
                toast.success("Export started (demo CSV/PDF)");
              }}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
                canExport
                  ? "bg-brand text-brand-foreground hover:bg-cyan-accent hover:text-foreground"
                  : "border border-border text-muted-foreground opacity-70"
              }`}
            >
              <Download className="h-4 w-4" /> Export (CSV/PDF)
            </button>
          </div>
        </div>
        {showFilters && (
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                ["all", "All fields"],
                ["msisdn", "MSISDN"],
                ["name", "Name"],
                ["iccid", "ICCID"],
                ["nid", "ID number"],
                ["kyc", "KYC code"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setField(id)}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${
                  field === id
                    ? "bg-brand/10 text-brand ring-brand/25 dark:bg-cyan-accent/15 dark:text-cyan-accent dark:ring-cyan-accent/25"
                    : "bg-subtle text-muted-foreground ring-border"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">MSISDN</th>
                <th className="px-5 py-3 font-medium">Customer Name</th>
                <th className="px-5 py-3 font-medium">Document Type</th>
                <th className="px-5 py-3 font-medium">KYC / ICCID</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {results.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                    No matching archived documents. Approve a KYC as Checker to populate results.
                  </td>
                </tr>
              )}
              {results.map((doc, i) => (
                <tr
                  key={doc.id}
                  className={`border-b border-border/70 last:border-0 ${i % 2 === 1 ? "bg-subtle/70" : ""}`}
                >
                  <td className="px-5 py-3 font-mono text-xs">{doc.msisdn || "—"}</td>
                  <td className="px-5 py-3 font-medium">{doc.customerName || "—"}</td>
                  <td className="px-5 py-3 text-muted-foreground">{doc.docType}</td>
                  <td className="px-5 py-3 font-mono text-[11px] text-muted-foreground">
                    {doc.kycCode || "—"}
                    <br />
                    {doc.iccid || "—"}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge tone={doc.status === "archived" ? "success" : "neutral"}>
                      {doc.status}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        to="/viewer"
                        search={{ id: doc.id }}
                        aria-label="View document"
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-brand/8 hover:text-brand dark:hover:bg-cyan-accent/15 dark:hover:text-cyan-accent"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        aria-label="Print document"
                        disabled={!canPrint}
                        onClick={() => {
                          if (!canPrint) {
                            toast.error("Restricted action blocked: Print");
                            logAccess(
                              `Print attempt blocked — insufficient permission (${doc.id})`,
                              doc.msisdn,
                              { userId: persona.userId, roleLabel: "Retrieval" },
                              "Export",
                            );
                            return;
                          }
                          toast.success("Print started (demo)");
                        }}
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-brand/8 hover:text-brand disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-cyan-accent/15 dark:hover:text-cyan-accent"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-t border-border px-5 py-3 text-xs text-muted-foreground">
          <span className="truncate">
            Showing {results.length} of {source.length} results
          </span>
        </div>
      </Card>
    </AppLayout>
  );
}
