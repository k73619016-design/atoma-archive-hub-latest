import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Menu, CircleX, Bell, Sun, Moon, Plus, ChevronDown, Check, Search } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { useRole } from "@/hooks/use-role";
import { PERSONAS, ROLE_IDS, isPathAllowed, type RoleId } from "@/lib/roles";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AppLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { toggleTheme } = useTheme();
  const { role, setRole, persona } = useRole();
  const navigate = useNavigate();

  const nav = persona.nav;
  const showGlobalSearch = isPathAllowed(role, "/search");

  function handleRoleChange(next: RoleId) {
    setRole(next);
    const nextPersona = PERSONAS[next];
    // Always land on the role home so RoleGate never runs against a stale role
    // on a path the previous role was allowed to visit.
    void navigate({ to: nextPersona.home });
  }

  function handleGlobalSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const q = String(data.get("q") ?? "").trim();
    void navigate({
      to: "/search",
      search: q ? { q } : {},
    });
  }

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-border bg-brand transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-2.5 flex h-16 items-center gap-2 border-b border-brand-foreground/10 px-5">
          <div className="">
            <img
              src="/logo.png"
              alt="ATOMA Archive"
              className="h-[50px] w-auto rounded-md bg-white object-contain object-left px-2 py-1"
            />
          </div>
          <button
            onClick={() => setOpen(false)}
            className="ml-auto text-brand-foreground/70 lg:hidden"
            aria-label="Close navigation"
          >
            <CircleX className="h-5 w-5" />
          </button>
        </div>
        {persona.showUploadBatch && (
          <div className="px-3 pb-2">
            <Link
              to="/upload"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 rounded-md bg-brand-foreground px-3 py-2.5 text-sm font-semibold text-brand shadow-card transition-colors hover:bg-cyan-accent hover:text-foreground"
            >
              <Plus className="h-4 w-4" />
              Upload Batch
            </Link>
          </div>
        )}
        <nav className="space-y-1 p-3">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  active
                    ? "bg-brand-foreground/12 font-medium text-brand-foreground"
                    : "text-brand-foreground/65 hover:bg-brand-foreground/8 hover:text-cyan-accent"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
      )}

      <div className="lg:pl-64">
        <header
          className={`sticky top-0 z-20 grid min-h-16 items-center gap-4 border-b border-border bg-surface px-4 py-3 sm:px-6 ${
            showGlobalSearch
              ? "grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_minmax(280px,480px)_auto]"
              : "grid-cols-[minmax(0,1fr)_auto]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="shrink-0 text-muted-foreground lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                {title}
              </h1>
              {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
            </div>
          </div>
          {showGlobalSearch && (
            <form className="relative hidden min-w-0 md:block" onSubmit={handleGlobalSearch}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                name="q"
                aria-label="Search archives"
                placeholder="Search archives, MSISDN, customer, or KYC code"
                className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-2 focus:ring-brand/15 dark:focus:border-cyan-accent dark:focus:ring-cyan-accent/15"
              />
            </form>
          )}
          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={toggleTheme}
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-subtle hover:text-brand dark:hover:text-cyan-accent"
              aria-label="Toggle light and dark mode"
            >
              <Sun className="hidden h-4 w-4 dark:block" />
              <Moon className="h-4 w-4 dark:hidden" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="hidden rounded-md p-2 text-muted-foreground transition-colors hover:bg-subtle hover:text-brand dark:hover:text-cyan-accent sm:block"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>System alerts</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex flex-col items-start gap-1">
                  <span className="text-sm font-medium">Image quality warning</span>
                  <span className="text-xs text-muted-foreground">
                    2 rejected captures require rescanning
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex flex-col items-start gap-1">
                  <span className="text-sm font-medium">API ingestion failed</span>
                  <span className="text-xs text-muted-foreground">
                    TXN-90341825 timed out; retry available
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex flex-col items-start gap-1">
                  <span className="text-sm font-medium">Password expiry alert</span>
                  <span className="text-xs text-muted-foreground">
                    3 accounts expire within 30 days
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 rounded-md border border-border bg-background py-1 pl-2 pr-2 text-left transition-colors hover:border-brand dark:hover:border-cyan-accent"
                  aria-label="Switch demo role"
                >
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-semibold text-brand-foreground">
                    {persona.initials}
                  </div>
                  <div className="hidden min-w-0 text-right sm:block">
                    <p className="truncate text-[11px] text-muted-foreground">
                      Logged in as: {shortRoleLabel(persona.id)}
                    </p>
                    <p className="truncate text-xs font-medium">{persona.name}</p>
                  </div>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>Switch demo role</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ROLE_IDS.map((id) => {
                  const p = PERSONAS[id];
                  return (
                    <DropdownMenuItem
                      key={id}
                      onClick={() => handleRoleChange(id)}
                      className="flex cursor-pointer items-center gap-3"
                    >
                      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/10 text-[10px] font-semibold text-brand dark:bg-cyan-accent/15 dark:text-cyan-accent">
                        {p.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{p.roleLabel}</p>
                      </div>
                      {role === id && (
                        <Check className="h-4 w-4 shrink-0 text-brand dark:text-cyan-accent" />
                      )}
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void navigate({ to: "/login" })}
                  className="cursor-pointer"
                >
                  Demo Login / OTP Flow
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

function shortRoleLabel(id: RoleId): string {
  const map: Record<RoleId, string> = {
    admin: "Admin",
    operator: "Operator",
    maker: "Maker",
    checker: "Checker",
    retrieval: "Retrieval",
    auditor: "Auditor",
  };
  return map[id];
}

/** Redirect to role home when the current path is not allowed. */
export function RoleGate({ children }: { children: ReactNode }) {
  const { role, persona, ready } = useRole();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    if (!isPathAllowed(role, pathname)) {
      void navigate({ to: persona.home });
    }
  }, [ready, role, pathname, persona.home, navigate]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading workspace…
      </div>
    );
  }

  if (!isPathAllowed(role, pathname)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Redirecting to your workspace…
      </div>
    );
  }

  return <>{children}</>;
}

export function StatusBadge({
  tone,
  children,
}: {
  tone: "success" | "warning" | "danger" | "neutral" | "info";
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    success: "bg-success/10 text-success ring-success/20",
    warning: "bg-warning/12 text-warning ring-warning/25",
    danger: "bg-danger/10 text-danger ring-danger/20",
    info: "bg-cyan-accent/10 text-cyan-accent ring-cyan-accent/25",
    neutral: "bg-subtle text-muted-foreground ring-border",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-lg border border-border bg-surface shadow-card ${className}`}>
      {children}
    </div>
  );
}
