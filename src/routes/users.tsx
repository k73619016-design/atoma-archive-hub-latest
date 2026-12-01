import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout, Card, StatusBadge, RoleGate } from "@/components/AppLayout";
import { useArchive } from "@/hooks/use-archive";
import { useRole } from "@/hooks/use-role";
import {
  PERSONAS,
  ROLE_IDS,
  defaultPermissionsForRole,
  type Permission,
  type RoleId,
} from "@/lib/roles";
import { Plus, Shield } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/users")({
  head: () => ({
    meta: [
      { title: "Users & Access | ATOMA" },
      {
        name: "description",
        content:
          "Create users, assign roles, and set view, edit, print, export, and email permissions.",
      },
    ],
  }),
  component: () => (
    <RoleGate>
      <UsersPage />
    </RoleGate>
  ),
});

const ALL_PERMS: Permission[] = ["view", "edit", "print", "export", "email", "unwatermarked"];

function UsersPage() {
  const { users, addUser, updateUser, addAudit } = useArchive();
  const { persona } = useRole();
  const [selectedId, setSelectedId] = useState(users[0]?.id ?? "");
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<RoleId>("maker");

  const selected = users.find((u) => u.id === selectedId) ?? users[0];

  function togglePerm(perm: Permission) {
    if (!selected) return;
    const has = selected.permissions.includes(perm);
    const next = has
      ? selected.permissions.filter((p) => p !== perm)
      : [...selected.permissions, perm];
    updateUser(selected.id, { permissions: next });
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Configuration",
      targetMsisdn: "—",
      details: `${has ? "Revoked" : "Granted"} ${perm} for ${selected.name} (${selected.id})`,
      ip: "10.44.7.55",
    });
    toast.success(`${has ? "Revoked" : "Granted"} ${perm}`);
  }

  function changeRole(role: RoleId) {
    if (!selected) return;
    updateUser(selected.id, {
      role,
      permissions: defaultPermissionsForRole(role),
    });
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Configuration",
      targetMsisdn: "—",
      details: `Assigned role ${PERSONAS[role].roleLabel} to ${selected.name}`,
      ip: "10.44.7.55",
    });
    toast.success(`Role updated to ${PERSONAS[role].roleLabel}`);
  }

  function createUser() {
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    addUser({
      name: name.trim(),
      email: email.trim(),
      role: newRole,
      permissions: defaultPermissionsForRole(newRole),
      active: true,
    });
    addAudit({
      userLabel: `${persona.userId} / Admin`,
      category: "Configuration",
      targetMsisdn: "—",
      details: `Created user ${name.trim()} with role ${PERSONAS[newRole].roleLabel}`,
      ip: "10.44.7.55",
    });
    toast.success("User created");
    setName("");
    setEmail("");
    setShowCreate(false);
  }

  return (
    <AppLayout
      title="Users & Access"
      subtitle="Create users, assign roles, and set document permissions"
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <StatusBadge tone="info">
          <Shield className="h-3.5 w-3.5" /> {users.length} users
        </StatusBadge>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground transition-colors hover:bg-cyan-accent hover:text-foreground"
        >
          <Plus className="h-4 w-4" /> Create user
        </button>
      </div>

      {showCreate && (
        <Card className="mb-6 p-5">
          <h2 className="text-sm font-semibold">New user</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
                htmlFor="nu-name"
              >
                Full name
              </label>
              <input
                id="nu-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
                htmlFor="nu-email"
              >
                Email
              </label>
              <input
                id="nu-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
                htmlFor="nu-role"
              >
                Role
              </label>
              <select
                id="nu-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as RoleId)}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              >
                {ROLE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {PERSONAS[id].roleLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={() => setShowCreate(false)}
              className="rounded-md border border-border px-4 py-2 text-sm text-muted-foreground"
            >
              Cancel
            </button>
            <button
              onClick={createUser}
              className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-cyan-accent hover:text-foreground"
            >
              Save user
            </button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Directory</h2>
          </div>
          <ul className="divide-y divide-border">
            {users.map((u) => (
              <li key={u.id}>
                <button
                  onClick={() => setSelectedId(u.id)}
                  className={`grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 px-4 py-3 text-left transition-colors ${
                    selected?.id === u.id ? "bg-brand/8 dark:bg-cyan-accent/15" : "hover:bg-subtle"
                  }`}
                >
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-brand text-[11px] font-semibold text-brand-foreground">
                    {u.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{u.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {PERSONAS[u.role].roleLabel} · {u.id}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {selected && (
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">{selected.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {selected.email} · {selected.id}
                </p>
              </div>
              <StatusBadge tone={selected.active ? "success" : "neutral"}>
                {selected.active ? "Active" : "Disabled"}
              </StatusBadge>
            </div>

            <div className="mt-6">
              <label
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
                htmlFor="role"
              >
                Assigned role
              </label>
              <select
                id="role"
                value={selected.role}
                onChange={(e) => changeRole(e.target.value as RoleId)}
                className="w-full max-w-md rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              >
                {ROLE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {PERSONAS[id].roleLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-8">
              <h3 className="text-sm font-semibold">Permissions</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                View, edit, print, export, email, and unwatermarked access
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {ALL_PERMS.map((perm) => {
                  const on = selected.permissions.includes(perm);
                  return (
                    <button
                      key={perm}
                      onClick={() => togglePerm(perm)}
                      className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-left text-sm transition-colors ${
                        on
                          ? "border-brand/30 bg-brand/8 dark:border-cyan-accent/30 dark:bg-cyan-accent/10"
                          : "border-border bg-surface"
                      }`}
                    >
                      <span className="capitalize font-medium">{perm}</span>
                      <span
                        className={`relative h-5 w-9 shrink-0 rounded-full ${on ? "bg-brand" : "bg-border"}`}
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface transition-all dark:bg-brand-foreground ${
                            on ? "left-4.5" : "left-0.5"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
