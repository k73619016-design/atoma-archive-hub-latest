import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { PERSONAS, ROLE_IDS, type RoleId } from "@/lib/roles";

const STORAGE_KEY = "atoma-demo-role";

function readStoredRole(): RoleId {
  if (typeof window === "undefined") return "admin";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && ROLE_IDS.includes(stored as RoleId)) return stored as RoleId;
  } catch {
    /* ignore */
  }
  return "admin";
}

const RoleContext = createContext<{
  role: RoleId;
  setRole: (role: RoleId) => void;
  persona: (typeof PERSONAS)[RoleId];
  ready: boolean;
} | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleId>("admin");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setRoleState(readStoredRole());
    setReady(true);
  }, []);

  const setRole = useCallback((next: RoleId) => {
    setRoleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({
      role,
      setRole,
      persona: PERSONAS[role],
      ready,
    }),
    [role, setRole, ready],
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used within RoleProvider");
  return ctx;
}
