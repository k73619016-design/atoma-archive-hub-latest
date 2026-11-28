import { createFileRoute } from "@tanstack/react-router";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { Check, ChevronDown, CircleX, Copy, FileStack, GripVertical, Trash2 } from "lucide-react";

export const Route = createFileRoute("/form-builder")({
  head: () => ({
    meta: [
      { title: "Dynamic Form Builder | ATOMA" },
      {
        name: "description",
        content:
          "Configure KYC capture templates, field validation rules and OCR extraction settings, then deploy them instantly.",
      },
      { property: "og:title", content: "Dynamic Form Builder | ATOMA" },
      {
        property: "og:description",
        content: "Configure KYC capture templates, validation rules and OCR extraction settings.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <FormBuilder />
    </RoleGate>
  ),
});

const TEMPLATES = [
  {
    name: "SIM Registration Form",
    description: "Standard prepaid SIM activation",
    version: "v3.1",
    fields: 12,
    active: true,
  },
  {
    name: "Corporate KYC",
    description: "B2B account onboarding",
    version: "v2.8",
    fields: 18,
    active: false,
  },
  {
    name: "SIM Swap Request",
    description: "Identity recovery workflow",
    version: "v1.4",
    fields: 9,
    active: false,
  },
  {
    name: "Agent Onboarding",
    description: "Retail partner verification",
    version: "v2.0",
    fields: 14,
    active: false,
  },
];

const FIELDS = ["First Name", "Last Name", "Date of Birth"];

function Toggle({ label, on }: { label: string; on: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface px-3 py-2.5">
      <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">{label}</span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-border"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-all dark:bg-brand-foreground ${on ? "left-4.5" : "left-0.5"}`}
        />
      </span>
    </div>
  );
}

function FormBuilder() {
  return (
    <AppLayout title="Dynamic Form Builder" subtitle="Design and deploy KYC capture templates">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StatusBadge tone="info">Form Builder</StatusBadge>
        <button className="rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground">
          Save &amp; Deploy Changes
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Form Templates</h2>
          </div>
          <ul className="p-2">
            {TEMPLATES.map((t) => (
              <li key={t.name}>
                <button
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                    t.active
                      ? "bg-brand/8 text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent"
                      : "text-muted-foreground hover:bg-subtle"
                  }`}
                >
                  <FileStack className="h-4 w-4 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{t.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {t.description}
                    </span>
                    <span className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                      <span className="rounded bg-subtle px-1.5 py-0.5">{t.version}</span>
                      <span className="rounded bg-subtle px-1.5 py-0.5">{t.fields} fields</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="overflow-hidden">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">SIM Registration Form</h2>
              <p className="truncate text-xs text-muted-foreground">
                Version 3.1 · Last deployed 2026-08-09
              </p>
            </div>
            <StatusBadge tone="success">Live</StatusBadge>
          </div>

          <div className="space-y-3 p-5">
            {FIELDS.map((f) => (
              <div
                key={f}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border bg-surface px-4 py-3"
              >
                <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate text-sm font-medium">{f}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
            ))}

            <div className="overflow-hidden rounded-lg border border-brand/30 bg-brand/4 dark:border-cyan-accent/30 dark:bg-cyan-accent/10">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border/70 px-4 py-3">
                <GripVertical className="h-4 w-4 shrink-0 text-brand dark:text-cyan-accent" />
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Editing Field
                  </p>
                  <p className="truncate text-sm font-semibold text-brand dark:text-cyan-accent">
                    National ID
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-subtle hover:text-brand dark:hover:text-cyan-accent"
                    aria-label="Duplicate field"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
                    aria-label="Delete field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <ChevronDown className="h-4 w-4 rotate-180 text-brand dark:text-cyan-accent" />
                </div>
              </div>

              <div className="grid gap-3 p-4 sm:grid-cols-2">
                <Toggle label="Mandatory Field" on />
                <Toggle label="Enable OCR Extraction" on />

                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                    htmlFor="validation"
                  >
                    Validation Type
                  </label>
                  <select
                    id="validation"
                    defaultValue="Regex"
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  >
                    <option>None</option>
                    <option>Numeric</option>
                    <option>Regex</option>
                    <option>Date</option>
                  </select>
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                    htmlFor="maxlen"
                  >
                    Max Length
                  </label>
                  <input
                    id="maxlen"
                    defaultValue="13"
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                    htmlFor="pattern"
                  >
                    Regex Pattern
                  </label>
                  <input
                    id="pattern"
                    defaultValue={"^\\d{13}$"}
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-3 border-t border-border/70 bg-surface/70 px-4 py-3 sm:flex-row sm:justify-end">
                <button className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent">
                  <CircleX className="h-4 w-4" /> Cancel
                </button>
                <button className="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground">
                  <Check className="h-4 w-4" /> Done Editing
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
