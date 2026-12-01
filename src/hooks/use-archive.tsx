import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  SEED_AUDIT,
  SEED_DOCUMENTS,
  SEED_POLICIES,
  SEED_UPLOAD_QUEUE,
  SEED_USERS,
  nowUtcLabel,
  type ArchiveDocument,
  type AuditEvent,
  type PolicyConfig,
  type SystemUser,
  type UploadQueueItem,
} from "@/lib/mock-data";

const STORAGE_KEY = "atoma-demo-archive";

type PersistedArchive = {
  documents: ArchiveDocument[];
  auditEvents: AuditEvent[];
  uploadQueue: UploadQueueItem[];
  users: SystemUser[];
  policies: PolicyConfig;
};

function readPersistedArchive(): PersistedArchive | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedArchive;
    if (
      !Array.isArray(parsed.documents) ||
      !Array.isArray(parsed.auditEvents) ||
      !Array.isArray(parsed.uploadQueue) ||
      !Array.isArray(parsed.users) ||
      !parsed.policies
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

type ArchiveContextValue = {
  documents: ArchiveDocument[];
  users: SystemUser[];
  auditEvents: AuditEvent[];
  uploadQueue: UploadQueueItem[];
  policies: PolicyConfig;
  setPolicies: (p: PolicyConfig) => void;
  updateDocument: (id: string, patch: Partial<ArchiveDocument>) => void;
  addUser: (user: Omit<SystemUser, "id">) => void;
  updateUser: (id: string, patch: Partial<SystemUser>) => void;
  addAudit: (event: Omit<AuditEvent, "id" | "timestamp"> & { timestamp?: string }) => void;
  rescanUploadItem: (id: string) => void;
  saveUploadDraft: (id: string, actor: { userId: string; roleLabel: string }) => boolean;
  resumeUploadDraft: (id: string, actor: { userId: string; roleLabel: string }) => boolean;
  removeUploadItem: (id: string) => void;
  addUploadItems: (items: UploadQueueItem[]) => void;
  submitUploadQueueToMaker: (actor: { userId: string; roleLabel: string }) => number;
  submitToChecker: (
    docId: string,
    fields: Partial<ArchiveDocument>,
    actor: { userId: string; roleLabel: string },
  ) => void;
  approveDocument: (docId: string, actor: { userId: string; roleLabel: string }) => void;
  rejectDocument: (
    docId: string,
    comments: string,
    actor: { userId: string; roleLabel: string },
  ) => void;
  logAccess: (
    action: string,
    msisdn: string,
    actor: { userId: string; roleLabel: string },
    category?: AuditEvent["category"],
  ) => void;
  getDocument: (id: string) => ArchiveDocument | undefined;
  makerQueue: ArchiveDocument[];
  checkerQueue: ArchiveDocument[];
  archivedDocs: ArchiveDocument[];
};

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

let auditSeq = 100;
let docSeq = 2000;
let userSeq = 90000;

export function ArchiveProvider({ children }: { children: ReactNode }) {
  const [documents, setDocuments] = useState<ArchiveDocument[]>(SEED_DOCUMENTS);
  const [users, setUsers] = useState<SystemUser[]>(SEED_USERS);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(SEED_AUDIT);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>(SEED_UPLOAD_QUEUE);
  const [policies, setPolicies] = useState<PolicyConfig>(SEED_POLICIES);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readPersistedArchive();
    if (stored) {
      setDocuments(stored.documents);
      setAuditEvents(stored.auditEvents);
      setUploadQueue(stored.uploadQueue);
      setUsers(stored.users);
      setPolicies(stored.policies);
      const maxAudit = stored.auditEvents.reduce((max, e) => {
        const n = Number(e.id.replace(/\D/g, ""));
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, auditSeq);
      auditSeq = Math.max(auditSeq, maxAudit);
      const maxDoc = stored.documents.reduce((max, d) => {
        const n = Number(d.id.replace(/\D/g, ""));
        return Number.isFinite(n) ? Math.max(max, n) : max;
      }, docSeq);
      docSeq = Math.max(docSeq, maxDoc);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedArchive = { documents, auditEvents, uploadQueue, users, policies };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota / private mode */
    }
  }, [hydrated, documents, auditEvents, uploadQueue, users, policies]);

  const addAudit = useCallback(
    (event: Omit<AuditEvent, "id" | "timestamp"> & { timestamp?: string }) => {
      auditSeq += 1;
      const entry: AuditEvent = {
        id: `AUD-${auditSeq}`,
        timestamp: event.timestamp ?? nowUtcLabel(),
        userLabel: event.userLabel,
        category: event.category,
        targetMsisdn: event.targetMsisdn,
        details: event.details,
        ip: event.ip,
      };
      setAuditEvents((prev) => [entry, ...prev]);
    },
    [],
  );

  const updateDocument = useCallback((id: string, patch: Partial<ArchiveDocument>) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }, []);

  const addUser = useCallback((user: Omit<SystemUser, "id">) => {
    userSeq += 1;
    setUsers((prev) => [...prev, { ...user, id: `U-${userSeq}` }]);
  }, []);

  const updateUser = useCallback((id: string, patch: Partial<SystemUser>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }, []);

  const rescanUploadItem = useCallback((id: string) => {
    setUploadQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const { progress: _progress, ...rest } = item;
        return {
          ...rest,
          status: "passed" as const,
          qualityScore: 91,
          malwarePassed: true,
          kind: item.kind === "pending" ? ("image" as const) : item.kind,
          statusMessage: "Malware & quality OK after rescan",
          lastActionLabel: "Rescanned",
        };
      }),
    );
  }, []);

  const saveUploadDraft = useCallback(
    (id: string, actor: { userId: string; roleLabel: string }) => {
      let savedFile: string | null = null;
      let savedAt = nowUtcLabel();
      setUploadQueue((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.status !== "uploading" && item.status !== "ready") return item;
          savedFile = item.fileName;
          savedAt = nowUtcLabel();
          const next: UploadQueueItem = {
            ...item,
            status: "draft",
            draftSavedAt: savedAt,
            lastActionLabel: "Draft saved",
            statusMessage: "Draft saved · resume to finish upload and checks",
          };
          return next;
        }),
      );
      if (!savedFile) return false;
      addAudit({
        userLabel: `${actor.userId} / ${actor.roleLabel}`,
        category: "Ingestion",
        targetMsisdn: "—",
        details: `Draft saved for ${savedFile} (${id}) at ${savedAt}`,
        ip: "10.44.12.40",
      });
      return true;
    },
    [addAudit],
  );

  const resumeUploadDraft = useCallback(
    (id: string, actor: { userId: string; roleLabel: string }) => {
      let resumedFile: string | null = null;
      setUploadQueue((prev) =>
        prev.map((item) => {
          if (item.id !== id || item.status !== "draft") return item;
          resumedFile = item.fileName;
          const { progress: _progress, ...rest } = item;
          const next: UploadQueueItem = {
            ...rest,
            status: "passed",
            kind: item.kind === "pending" ? "image" : item.kind,
            qualityScore: item.qualityScore ?? 88,
            malwarePassed: true,
            pages: item.pages ?? 1,
            lastActionLabel: "Draft resumed",
            statusMessage: "Upload resumed · malware & quality OK",
          };
          if (item.draftSavedAt) next.draftSavedAt = item.draftSavedAt;
          return next;
        }),
      );
      if (!resumedFile) return false;
      addAudit({
        userLabel: `${actor.userId} / ${actor.roleLabel}`,
        category: "Ingestion",
        targetMsisdn: "—",
        details: `Draft resumed for ${resumedFile} (${id}) — checks completed`,
        ip: "10.44.12.40",
      });
      return true;
    },
    [addAudit],
  );

  const removeUploadItem = useCallback((id: string) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addUploadItems = useCallback((items: UploadQueueItem[]) => {
    setUploadQueue((prev) => [...items, ...prev]);
  }, []);

  const submitUploadQueueToMaker = useCallback(
    (actor: { userId: string; roleLabel: string }) => {
      const ready = uploadQueue.filter((q) => q.status === "passed");
      if (ready.length === 0) return 0;

      const newDocs: ArchiveDocument[] = ready.map((q) => {
        docSeq += 1;
        return {
          id: `DOC-${docSeq}`,
          fileName: q.fileName,
          docType: "National ID",
          status: "ready_for_maker" as const,
          qualityScore: q.qualityScore ?? 90,
          malwarePassed: true,
          pages: q.pages ?? 1,
          sizeLabel: q.sizeLabel,
          uploadedAt: nowUtcLabel(),
          msisdn: "",
          iccid: "",
          nationalId: "",
          customerName: "",
          kycCode: "",
          firstName: "",
          lastName: "",
          makerNotes: "",
          checkerComments: "",
          version: "v1.0",
          ocrConfidence: 85,
        };
      });

      setDocuments((prev) => [...newDocs, ...prev]);
      setUploadQueue((prev) => prev.filter((q) => q.status !== "passed"));

      for (const doc of newDocs) {
        addAudit({
          userLabel: `${actor.userId} / ${actor.roleLabel}`,
          category: "Ingestion",
          targetMsisdn: "—",
          details: `Submitted ${doc.fileName} to Maker queue (${doc.id})`,
          ip: "10.44.12.40",
        });
      }
      return newDocs.length;
    },
    [uploadQueue, addAudit],
  );

  const submitToChecker = useCallback(
    (
      docId: string,
      fields: Partial<ArchiveDocument>,
      actor: { userId: string; roleLabel: string },
    ) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? {
                ...d,
                ...fields,
                status: "ready_for_checker",
                customerName:
                  fields.customerName ||
                  [fields.firstName ?? d.firstName, fields.lastName ?? d.lastName]
                    .filter(Boolean)
                    .join(" ") ||
                  d.customerName,
              }
            : d,
        ),
      );
      const msisdn = (fields.msisdn ?? "").replace(/\s/g, "") || "—";
      addAudit({
        userLabel: `${actor.userId} / ${actor.roleLabel}`,
        category: "Workflow",
        targetMsisdn: msisdn,
        details: `Maker Submitted KYC for Approval (${docId})`,
        ip: "10.44.12.87",
      });
    },
    [addAudit],
  );

  const approveDocument = useCallback(
    (docId: string, actor: { userId: string; roleLabel: string }) => {
      let msisdn = "—";
      setDocuments((prev) =>
        prev.map((d) => {
          if (d.id !== docId) return d;
          msisdn = d.msisdn.replace(/\s/g, "") || "—";
          return {
            ...d,
            status: "archived",
            version: bumpVersion(d.version),
            checkerComments: d.checkerComments || "Approved for archive",
          };
        }),
      );
      addAudit({
        userLabel: `${actor.userId} / ${actor.roleLabel}`,
        category: "Workflow",
        targetMsisdn: msisdn,
        details: `Checker Approved KYC Record (${docId})`,
        ip: "10.44.19.03",
      });
      addAudit({
        userLabel: "System",
        category: "Version",
        targetMsisdn: msisdn,
        details: `Document ${docId} archived with hash and watermark policy applied`,
        ip: "127.0.0.1",
      });
    },
    [addAudit],
  );

  const rejectDocument = useCallback(
    (docId: string, comments: string, actor: { userId: string; roleLabel: string }) => {
      let msisdn = "—";
      setDocuments((prev) =>
        prev.map((d) => {
          if (d.id !== docId) return d;
          msisdn = d.msisdn.replace(/\s/g, "") || "—";
          return {
            ...d,
            status: "rejected",
            checkerComments: comments,
          };
        }),
      );
      addAudit({
        userLabel: `${actor.userId} / ${actor.roleLabel}`,
        category: "Workflow",
        targetMsisdn: msisdn,
        details: `Checker Rejected KYC (${docId}): ${comments}`,
        ip: "10.44.19.03",
      });
    },
    [addAudit],
  );

  const logAccess = useCallback(
    (
      action: string,
      msisdn: string,
      actor: { userId: string; roleLabel: string },
      category: AuditEvent["category"] = "Access",
    ) => {
      addAudit({
        userLabel: `${actor.userId} / ${actor.roleLabel}`,
        category,
        targetMsisdn: msisdn.replace(/\s/g, "") || "—",
        details: action,
        ip: "10.44.22.14",
      });
    },
    [addAudit],
  );

  const getDocument = useCallback((id: string) => documents.find((d) => d.id === id), [documents]);

  const makerQueue = useMemo(
    () => documents.filter((d) => d.status === "ready_for_maker" || d.status === "rejected"),
    [documents],
  );

  const checkerQueue = useMemo(
    () => documents.filter((d) => d.status === "ready_for_checker"),
    [documents],
  );

  const archivedDocs = useMemo(() => documents.filter((d) => d.status === "archived"), [documents]);

  const value = useMemo(
    () => ({
      documents,
      users,
      auditEvents,
      uploadQueue,
      policies,
      setPolicies,
      updateDocument,
      addUser,
      updateUser,
      addAudit,
      rescanUploadItem,
      saveUploadDraft,
      resumeUploadDraft,
      removeUploadItem,
      addUploadItems,
      submitUploadQueueToMaker,
      submitToChecker,
      approveDocument,
      rejectDocument,
      logAccess,
      getDocument,
      makerQueue,
      checkerQueue,
      archivedDocs,
    }),
    [
      documents,
      users,
      auditEvents,
      uploadQueue,
      policies,
      updateDocument,
      addUser,
      updateUser,
      addAudit,
      rescanUploadItem,
      saveUploadDraft,
      resumeUploadDraft,
      removeUploadItem,
      addUploadItems,
      submitUploadQueueToMaker,
      submitToChecker,
      approveDocument,
      rejectDocument,
      logAccess,
      getDocument,
      makerQueue,
      checkerQueue,
      archivedDocs,
    ],
  );

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}

export function useArchive() {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error("useArchive must be used within ArchiveProvider");
  return ctx;
}

function bumpVersion(v: string): string {
  const m = /^v(\d+)\.(\d+)$/.exec(v);
  if (!m) return "v1.1";
  return `v${m[1]}.${Number(m[2]) + 1}`;
}
