import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  CloudUpload,
  FileSearch,
  Search,
  ScrollText,
  SlidersHorizontal,
  Users,
  Shield,
  ClipboardList,
  FileCheck2,
  FileBarChart,
  Network,
  DatabaseBackup,
} from "lucide-react";

export type RoleId = "admin" | "operator" | "maker" | "checker" | "retrieval" | "auditor";

export type Permission = "view" | "edit" | "print" | "export" | "email" | "unwatermarked";

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

export type Persona = {
  id: RoleId;
  roleLabel: string;
  name: string;
  initials: string;
  userId: string;
  permissions: Permission[];
  home: string;
  nav: NavItem[];
  showUploadBatch: boolean;
};

export const ROLE_IDS: RoleId[] = ["admin", "operator", "maker", "checker", "retrieval", "auditor"];

export const PERSONAS: Record<RoleId, Persona> = {
  admin: {
    id: "admin",
    roleLabel: "System Administrator",
    name: "N. Karimi",
    initials: "NK",
    userId: "U-30021",
    permissions: ["view", "edit", "print", "export", "email", "unwatermarked"],
    home: "/",
    showUploadBatch: false,
    nav: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard },
      { to: "/users", label: "Users & Access", icon: Users },
      { to: "/form-builder", label: "Form Builder", icon: SlidersHorizontal },
      { to: "/policies", label: "Policies", icon: Shield },
      { to: "/integrations", label: "Integrations", icon: Network },
      { to: "/migration", label: "Migration", icon: DatabaseBackup },
      { to: "/audit", label: "Audit", icon: ScrollText },
    ],
  },
  operator: {
    id: "operator",
    roleLabel: "Scanning / Upload Operator",
    name: "S. Haidari",
    initials: "SH",
    userId: "U-10110",
    permissions: ["view", "edit"],
    home: "/upload",
    showUploadBatch: true,
    nav: [{ to: "/upload", label: "Upload", icon: CloudUpload }],
  },
  maker: {
    id: "maker",
    roleLabel: "Maker / Data Entry",
    name: "A. Rahimi",
    initials: "AR",
    userId: "U-10482",
    permissions: ["view", "edit"],
    home: "/maker",
    showUploadBatch: false,
    nav: [
      { to: "/maker", label: "Maker Queue", icon: ClipboardList },
      { to: "/viewer", label: "Viewer", icon: FileSearch },
    ],
  },
  checker: {
    id: "checker",
    roleLabel: "Checker / Approver",
    name: "M. Yusufzai",
    initials: "MY",
    userId: "U-20117",
    permissions: ["view", "edit", "print"],
    home: "/checker",
    showUploadBatch: false,
    nav: [
      { to: "/checker", label: "Approval Queue", icon: FileCheck2 },
      { to: "/viewer", label: "Viewer", icon: FileSearch },
    ],
  },
  retrieval: {
    id: "retrieval",
    roleLabel: "Search / Retrieval",
    name: "L. Noori",
    initials: "LN",
    userId: "U-40105",
    permissions: ["view"],
    home: "/search",
    showUploadBatch: false,
    nav: [{ to: "/search", label: "Search", icon: Search }],
  },
  auditor: {
    id: "auditor",
    roleLabel: "Auditor / Compliance",
    name: "F. Qaderi",
    initials: "FQ",
    userId: "U-50033",
    permissions: ["view", "export", "print"],
    home: "/audit",
    showUploadBatch: false,
    nav: [
      { to: "/audit", label: "Audit", icon: ScrollText },
      { to: "/reports", label: "Reports", icon: FileBarChart },
    ],
  },
};

/** Paths each role may visit (includes `/` as role home when applicable). */
export function allowedPaths(role: RoleId): string[] {
  const persona = PERSONAS[role];
  const paths = new Set<string>([persona.home, "/"]);
  for (const item of persona.nav) paths.add(item.to);
  paths.add("/login");
  // Viewer is shared for maker/checker/retrieval document open
  if (role === "maker" || role === "checker" || role === "retrieval") {
    paths.add("/viewer");
  }
  if (role === "retrieval") paths.add("/viewer");
  return [...paths];
}

export function isPathAllowed(role: RoleId, pathname: string): boolean {
  const allowed = allowedPaths(role);
  if (allowed.includes(pathname)) return true;
  // Allow /viewer with query for document ids
  if (pathname.startsWith("/viewer") && allowed.includes("/viewer")) return true;
  return false;
}

export function hasPermission(role: RoleId, permission: Permission): boolean {
  return PERSONAS[role].permissions.includes(permission);
}

export function hasActivePermission(
  users: Array<{ id: string; permissions: Permission[] }>,
  userId: string,
  fallbackRole: RoleId,
  permission: Permission,
): boolean {
  const activeUser = users.find((user) => user.id === userId);
  return activeUser
    ? activeUser.permissions.includes(permission)
    : PERSONAS[fallbackRole].permissions.includes(permission);
}

export function defaultPermissionsForRole(role: RoleId): Permission[] {
  return [...PERSONAS[role].permissions];
}
