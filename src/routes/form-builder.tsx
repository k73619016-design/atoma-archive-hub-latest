import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { Check, ChevronDown, CircleX, Copy, FileStack, GripVertical, Trash2 } from "lucide-react";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import { toast } from "sonner";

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

function Toggle({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="flex items-center justify-between gap-4 rounded-md border border-border bg-surface px-3 py-2.5"
    >
      <span className="min-w-0 truncate text-xs font-medium text-muted-foreground">{label}</span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-border"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-all dark:bg-brand-foreground ${on ? "left-4.5" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}

function FormBuilder() {
  const { addAudit } = useArchive();
  const { persona } = useRole();
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES[0].name);
  const [fields, setFields] = useState([
    { name: "First Name", mandatory: true, ocr: true, defaultValue: "", minLength: "1" },
    { name: "Last Name", mandatory: true, ocr: true, defaultValue: "", minLength: "1" },
    { name: "Date of Birth", mandatory: false, ocr: true, defaultValue: "", minLength: "8" },
    { name: "National ID", mandatory: true, ocr: true, defaultValue: "", minLength: "13" },
  ]);
  const [editingIndex, setEditingIndex] = useState(3);

  const template = TEMPLATES.find((item) => item.name === selectedTemplate) ?? TEMPLATES[0];

  function save() {
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Configuration",
      targetMsisdn: "—",
      details: `Form configuration deployed: ${selectedTemplate} (${fields.length} fields)`,
      ip: "10.44.7.55",
    });
    toast.success("Form changes deployed");
  }
  return (
    <AppLayout title="Dynamic Form Builder" subtitle="Design and deploy KYC capture templates">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StatusBadge tone="info">Form Builder</StatusBadge>
        <button
          onClick={save}
          className="rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
        >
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
                  onClick={() => {
                    setSelectedTemplate(t.name);
                    setEditingIndex(0);
                  }}
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                    selectedTemplate === t.name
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
              <h2 className="truncate text-sm font-semibold">{template.name}</h2>
              <p className="truncate text-xs text-muted-foreground">
                Version {template.version} · Last deployed 2026-08-09
              </p>
            </div>
            <StatusBadge tone="success">Live</StatusBadge>
          </div>

          <div className="space-y-3 p-5">
            {fields.map((field, index) => (
              <button
                key={field.name}
                type="button"
                onClick={() => setEditingIndex(index)}
                className={`grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border px-4 py-3 text-left ${
                  editingIndex === index ? "border-brand/40 bg-brand/5" : "border-border bg-surface"
                }`}
              >
                <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate text-sm font-medium">{field.name}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setFields((current) => [
                  ...current,
                  {
                    name: `New Field ${current.length + 1}`,
                    mandatory: false,
                    ocr: true,
                    defaultValue: "",
                    minLength: "1",
                  },
                ]);
                setEditingIndex(fields.length);
              }}
              className="w-full rounded-md border border-dashed border-border px-4 py-3 text-xs font-medium text-muted-foreground hover:border-brand hover:text-brand"
            >
              + Add new field
            </button>

            {editingIndex >= 0 && (
              <div className="overflow-hidden rounded-lg border border-brand/30 bg-brand/4 dark:border-cyan-accent/30 dark:bg-cyan-accent/10">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border/70 px-4 py-3">
                  <GripVertical className="h-4 w-4 shrink-0 text-brand dark:text-cyan-accent" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Editing Field
                    </p>
                    <p className="truncate text-sm font-semibold text-brand dark:text-cyan-accent">
                      {fields[editingIndex]?.name ?? "Field"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      onClick={() => {
                        const source = fields[editingIndex];
                        if (!source) return;
                        setFields((current) => [
                          ...current,
                          { ...source, name: `${source.name} Copy` },
                        ]);
                        toast.success("Field duplicated");
                      }}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-subtle hover:text-brand dark:hover:text-cyan-accent"
                      aria-label="Duplicate field"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (fields.length <= 1) return;
                        setFields((current) =>
                          current.filter((_, index) => index !== editingIndex),
                        );
                        setEditingIndex(0);
                        toast.success("Field deleted");
                      }}
                      className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
                      aria-label="Delete field"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <ChevronDown className="h-4 w-4 rotate-180 text-brand dark:text-cyan-accent" />
                  </div>
                </div>

                <div className="grid gap-3 p-4 sm:grid-cols-2">
                  <Toggle
                    label="Mandatory Field"
                    on={fields[editingIndex]?.mandatory ?? false}
                    onChange={(mandatory) =>
                      setFields((current) =>
                        current.map((field, index) =>
                          index === editingIndex ? { ...field, mandatory } : field,
                        ),
                      )
                    }
                  />
                  <Toggle
                    label="Enable OCR Extraction"
                    on={fields[editingIndex]?.ocr ?? false}
                    onChange={(ocr) =>
                      setFields((current) =>
                        current.map((field, index) =>
                          index === editingIndex ? { ...field, ocr } : field,
                        ),
                      )
                    }
                  />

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
                      Min Length
                    </label>
                    <input
                      id="maxlen"
                      type="number"
                      value={fields[editingIndex]?.minLength ?? ""}
                      onChange={(event) =>
                        setFields((current) =>
                          current.map((field, index) =>
                            index === editingIndex
                              ? { ...field, minLength: event.target.value }
                              : field,
                          ),
                        )
                      }
                      className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                    />
                  </div>
                  <div>
                    <label
                      className="mb-1.5 block text-xs font-medium text-muted-foreground"
                      htmlFor="default-value"
                    >
                      Default Value
                    </label>
                    <input
                      id="default-value"
                      value={fields[editingIndex]?.defaultValue ?? ""}
                      onChange={(event) =>
                        setFields((current) =>
                          current.map((field, index) =>
                            index === editingIndex
                              ? { ...field, defaultValue: event.target.value }
                              : field,
                          ),
                        )
                      }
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
                  <button
                    onClick={() => setEditingIndex(-1)}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-brand hover:text-brand dark:hover:border-cyan-accent dark:hover:text-cyan-accent"
                  >
                    <CircleX className="h-4 w-4" /> Cancel
                  </button>
                  <button
                    onClick={() => toast.success("Field changes applied")}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
                  >
                    <Check className="h-4 w-4" /> Done Editing
                  </button>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
