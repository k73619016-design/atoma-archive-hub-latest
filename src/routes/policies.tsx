import { createFileRoute } from "@tanstack/react-router";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { toast } from "sonner";

export const Route = createFileRoute("/policies")({
  head: () => ({
    meta: [
      { title: "Watermark & Retention Policies | ATOMA" },
      {
        name: "description",
        content: "Configure watermark templates and document retention policies for the archive.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <PoliciesPage />
    </RoleGate>
  ),
});

function PoliciesPage() {
  const { policies, setPolicies, addAudit } = useArchive();
  const { persona } = useRole();

  function save() {
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Configuration",
      targetMsisdn: "—",
      details: `Updated watermark/retention policy (${policies.retentionYears}y retention)`,
      ip: "10.44.7.55",
    });
    toast.success("Policies saved");
  }

  const preview = policies.watermarkTemplate
    .replace("{user}", persona.name.toUpperCase())
    .replace("{role}", "ADMIN")
    .replace("{ip}", "10.44.7.55");

  return (
    <AppLayout
      title="Watermark & Retention Policies"
      subtitle="Leak-trace watermarks and long-term retention controls"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Watermark policy</h2>
            <StatusBadge tone="info">Dynamic</StatusBadge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Tokens: {"{user}"}, {"{role}"}, {"{ip}"} — applied on every retrieved document.
          </p>

          <div className="mt-5">
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground" htmlFor="tpl">
              Template
            </label>
            <input
              id="tpl"
              value={policies.watermarkTemplate}
              onChange={(e) => setPolicies({ ...policies, watermarkTemplate: e.target.value })}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
          </div>

          <div className="mt-4 space-y-2">
            {(
              [
                ["showUser", "Include user name"],
                ["showRole", "Include role"],
                ["showIp", "Include IP address"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-md border border-border px-3 py-2.5 text-sm"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={policies[key]}
                  onChange={(e) => setPolicies({ ...policies, [key]: e.target.checked })}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
              </label>
            ))}
          </div>

          <div className="mt-6">
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground" htmlFor="ret">
              Retention period (years)
            </label>
            <input
              id="ret"
              type="number"
              min={1}
              max={25}
              value={policies.retentionYears}
              onChange={(e) =>
                setPolicies({ ...policies, retentionYears: Number(e.target.value) || 10 })
              }
              className="w-32 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Regulatory default for KYC archives is 10 years.
            </p>
          </div>

          <button
            onClick={save}
            className="mt-6 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
          >
            Save &amp; deploy policies
          </button>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold">Live watermark preview</h2>
            <p className="text-xs text-muted-foreground">As shown on retrieval views</p>
          </div>
          <div className="relative flex min-h-[320px] items-center justify-center bg-canvas p-8">
            <div className="relative w-full max-w-sm overflow-hidden rounded-md bg-white p-8 shadow-lg">
              <div className="space-y-2 text-sm text-black/70">
                <div className="h-3 w-2/3 rounded bg-black/10" />
                <div className="h-3 w-full rounded bg-black/10" />
                <div className="h-3 w-5/6 rounded bg-black/10" />
                <div className="mt-6 h-24 rounded bg-black/5" />
              </div>
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                aria-hidden
              >
                <p className="-rotate-30 text-center text-xs font-bold tracking-widest text-black/35">
                  {preview}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
