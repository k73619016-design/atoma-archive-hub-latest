import type { Permission, RoleId } from "./roles";

export type DocumentStatus =
  | "quality_failed"
  | "ready_for_maker"
  | "ready_for_checker"
  | "rejected"
  | "archived"
  | "uploading"
  | "scanning";

export type ArchiveDocument = {
  id: string;
  fileName: string;
  docType: string;
  status: DocumentStatus;
  qualityScore: number | null;
  malwarePassed: boolean | null;
  pages: number;
  sizeLabel: string;
  uploadedAt: string;
  msisdn: string;
  iccid: string;
  nationalId: string;
  customerName: string;
  kycCode: string;
  firstName: string;
  lastName: string;
  makerNotes: string;
  checkerComments: string;
  version: string;
  ocrConfidence: number;
  captureSource?: "File Upload" | "TWAIN/ISIS Scanner" | "Approved Mobile Capture Device";
  ocrEngineVersion?: string;
  extractionTimestamp?: string;
};

export type SystemUser = {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  permissions: Permission[];
  active: boolean;
};

export type AuditCategory =
  | "Authentication"
  | "Document Edit"
  | "Workflow"
  | "Ingestion"
  | "Retrieval"
  | "Configuration"
  | "Access"
  | "Export"
  | "Version";

export type AuditEvent = {
  id: string;
  timestamp: string;
  userLabel: string;
  category: AuditCategory;
  targetMsisdn: string;
  details: string;
  ip: string;
};

export type UploadQueueItem = {
  id: string;
  fileName: string;
  kind: "pdf" | "image" | "pending";
  sizeLabel: string;
  pages?: number;
  qualityScore: number | null;
  malwarePassed: boolean | null;
  status: "passed" | "rejected" | "uploading" | "ready" | "draft";
  progress?: number;
  draftSavedAt?: string;
  lastActionLabel?: string;
  statusMessage?: string;
  captureSource?: "File Upload" | "TWAIN/ISIS Scanner" | "Approved Mobile Capture Device";
  rejectionReason?: string;
  qualityBreakdown?: {
    blur: string;
    glare: string;
    boundary: string;
    missingEdges: string;
    orientation: string;
    background: string;
  };
};

export type PolicyConfig = {
  watermarkTemplate: string;
  retentionYears: number;
  showUser: boolean;
  showRole: boolean;
  showIp: boolean;
  otpEnabled: boolean;
  passwordExpiryDays: number;
  lockoutThreshold: number;
  idleTimeoutMinutes: number;
};

export const SEED_DOCUMENTS: ArchiveDocument[] = [
  {
    id: "DOC-1001",
    fileName: "SIM_Registration_Bundle.pdf",
    docType: "National ID",
    status: "ready_for_maker",
    qualityScore: 92,
    malwarePassed: true,
    pages: 4,
    sizeLabel: "3.2 MB",
    uploadedAt: "2026-08-13 15:24:00 UTC",
    msisdn: "0790 114 552",
    iccid: "8993701234567890123",
    nationalId: "1402556789012",
    customerName: "Farhad Ahmadi",
    kycCode: "KYC-882441",
    firstName: "Farhad",
    lastName: "Ahmadi",
    makerNotes: "",
    checkerComments: "",
    version: "v1.0",
    ocrConfidence: 98,
  },
  {
    id: "DOC-1002",
    fileName: "passport_scan_zohra.pdf",
    docType: "Passport",
    status: "ready_for_checker",
    qualityScore: 88,
    malwarePassed: true,
    pages: 2,
    sizeLabel: "1.8 MB",
    uploadedAt: "2026-08-12 11:10:22 UTC",
    msisdn: "0788 220 341",
    iccid: "8993701234567890456",
    nationalId: "2199887766554",
    customerName: "Zohra Nazari",
    kycCode: "KYC-771203",
    firstName: "Zohra",
    lastName: "Nazari",
    makerNotes: "Passport MRZ verified",
    checkerComments: "",
    version: "v1.1",
    ocrConfidence: 95,
  },
  {
    id: "DOC-1003",
    fileName: "corporate_kyc_kabul.pdf",
    docType: "Corporate KYC",
    status: "archived",
    qualityScore: 96,
    malwarePassed: true,
    pages: 6,
    sizeLabel: "5.1 MB",
    uploadedAt: "2026-08-11 09:44:18 UTC",
    msisdn: "0700 981 776",
    iccid: "8993701234567890789",
    nationalId: "3001122334455",
    customerName: "Kabul Trading Ltd.",
    kycCode: "KYC-551908",
    firstName: "Kabul",
    lastName: "Trading Ltd.",
    makerNotes: "Board resolution attached",
    checkerComments: "Approved — complete package",
    version: "v2.0",
    ocrConfidence: 91,
  },
  {
    id: "DOC-1004",
    fileName: "driving_licence_sami.jpg",
    docType: "Driving Licence",
    status: "rejected",
    qualityScore: 78,
    malwarePassed: true,
    pages: 1,
    sizeLabel: "0.9 MB",
    uploadedAt: "2026-08-11 16:02:41 UTC",
    msisdn: "0729 445 019",
    iccid: "8993701234567890321",
    nationalId: "1401122334455",
    customerName: "Sami Ullah Khan",
    kycCode: "KYC-440112",
    firstName: "Sami Ullah",
    lastName: "Khan",
    makerNotes: "Licence expiry unclear",
    checkerComments: "Reject: expiry date illegible — please re-enter",
    version: "v1.0",
    ocrConfidence: 72,
  },
  {
    id: "DOC-1005",
    fileName: "national_id_marwa.pdf",
    docType: "National ID",
    status: "archived",
    qualityScore: 94,
    malwarePassed: true,
    pages: 2,
    sizeLabel: "2.1 MB",
    uploadedAt: "2026-08-10 14:18:00 UTC",
    msisdn: "0781 663 208",
    iccid: "8993701234567890654",
    nationalId: "1409988776655",
    customerName: "Marwa Sadat",
    kycCode: "KYC-330887",
    firstName: "Marwa",
    lastName: "Sadat",
    makerNotes: "",
    checkerComments: "Approved",
    version: "v1.0",
    ocrConfidence: 97,
  },
];

export const SEED_USERS: SystemUser[] = [
  {
    id: "U-30021",
    name: "N. Karimi",
    email: "n.karimi@atoma.com.af",
    role: "admin",
    permissions: ["view", "edit", "print", "export", "email", "unwatermarked"],
    active: true,
  },
  {
    id: "U-10110",
    name: "S. Haidari",
    email: "s.haidari@atoma.com.af",
    role: "operator",
    permissions: ["view", "edit"],
    active: true,
  },
  {
    id: "U-10482",
    name: "A. Rahimi",
    email: "a.rahimi@atoma.com.af",
    role: "maker",
    permissions: ["view", "edit"],
    active: true,
  },
  {
    id: "U-20117",
    name: "M. Yusufzai",
    email: "m.yusufzai@atoma.com.af",
    role: "checker",
    permissions: ["view", "edit", "print"],
    active: true,
  },
  {
    id: "U-40105",
    name: "L. Noori",
    email: "l.noori@atoma.com.af",
    role: "retrieval",
    permissions: ["view"],
    active: true,
  },
  {
    id: "U-50033",
    name: "F. Qaderi",
    email: "f.qaderi@atoma.com.af",
    role: "auditor",
    permissions: ["view", "export", "print"],
    active: true,
  },
];

export const SEED_AUDIT: AuditEvent[] = [
  {
    id: "AUD-1",
    timestamp: "2026-08-12 14:32:01 UTC",
    userLabel: "U-10482 / Maker",
    category: "Authentication",
    targetMsisdn: "—",
    details: "Successful Login via OTP",
    ip: "10.44.12.87",
  },
  {
    id: "AUD-2",
    timestamp: "2026-08-12 14:35:19 UTC",
    userLabel: "U-10482 / Maker",
    category: "Document Edit",
    targetMsisdn: "0790114552",
    details: "Document Cropped and Saved as v1.2",
    ip: "10.44.12.87",
  },
  {
    id: "AUD-3",
    timestamp: "2026-08-12 14:36:44 UTC",
    userLabel: "U-10482 / Maker",
    category: "Workflow",
    targetMsisdn: "0790114552",
    details: "Maker Submitted KYC for Approval",
    ip: "10.44.12.87",
  },
  {
    id: "AUD-4",
    timestamp: "2026-08-12 14:41:07 UTC",
    userLabel: "U-20117 / Checker",
    category: "Workflow",
    targetMsisdn: "0790114552",
    details: "Checker Approved KYC Record",
    ip: "10.44.19.03",
  },
  {
    id: "AUD-5",
    timestamp: "2026-08-12 14:44:52 UTC",
    userLabel: "SVC-API / System",
    category: "Ingestion",
    targetMsisdn: "0788220341",
    details: "API Ingestion Failed — Timeout (Retry 2/3)",
    ip: "172.16.4.11",
  },
  {
    id: "AUD-6",
    timestamp: "2026-08-12 14:48:26 UTC",
    userLabel: "U-20117 / Checker",
    category: "Export",
    targetMsisdn: "0700981776",
    details: "Document Exported to PDF",
    ip: "10.44.19.03",
  },
  {
    id: "AUD-7",
    timestamp: "2026-08-12 14:52:10 UTC",
    userLabel: "U-30021 / Admin",
    category: "Configuration",
    targetMsisdn: "—",
    details: "Form Template 'SIM Registration' Updated",
    ip: "10.44.7.55",
  },
  {
    id: "AUD-8",
    timestamp: "2026-08-12 14:59:38 UTC",
    userLabel: "U-10482 / Maker",
    category: "Authentication",
    targetMsisdn: "—",
    details: "Session Terminated by Idle Timeout",
    ip: "10.44.12.87",
  },
  {
    id: "AUD-9",
    timestamp: "2026-08-11 10:12:00 UTC",
    userLabel: "U-40105 / Retrieval",
    category: "Access",
    targetMsisdn: "0700981776",
    details: "Viewed watermarked document DOC-1003",
    ip: "10.44.22.14",
  },
  {
    id: "AUD-10",
    timestamp: "2026-08-11 10:14:22 UTC",
    userLabel: "U-40105 / Retrieval",
    category: "Export",
    targetMsisdn: "0700981776",
    details: "Print attempt blocked — insufficient permission",
    ip: "10.44.22.14",
  },
  {
    id: "AUD-11",
    timestamp: "2026-08-10 16:40:11 UTC",
    userLabel: "System",
    category: "Version",
    targetMsisdn: "0781663208",
    details: "Version history: DOC-1005 v1.0 archived",
    ip: "127.0.0.1",
  },
];

export const SEED_UPLOAD_QUEUE: UploadQueueItem[] = [
  {
    id: "UQ-1",
    fileName: "SIM_Registration_Bundle.pdf",
    kind: "pdf",
    sizeLabel: "3.2 MB",
    pages: 4,
    qualityScore: 92,
    malwarePassed: true,
    status: "passed",
  },
  {
    id: "UQ-2",
    fileName: "national_id_front.jpg",
    kind: "image",
    sizeLabel: "1.1 MB",
    pages: 1,
    qualityScore: 34,
    malwarePassed: true,
    status: "rejected",
    rejectionReason: "Image quality: blur and missing edges",
    qualityBreakdown: {
      blur: "Poor - rescan",
      glare: "Clear",
      boundary: "Detected",
      missingEdges: "Top-right edge missing",
      orientation: "Rotated by 1.8°",
      background: "Normalized",
    },
  },
  {
    id: "UQ-4",
    fileName: "office_desk_photo.jpg",
    kind: "image",
    sizeLabel: "1.6 MB",
    pages: 1,
    qualityScore: 18,
    malwarePassed: true,
    status: "rejected",
    rejectionReason: "Rejected by AI: Non-document detected (desk/wall photo)",
    qualityBreakdown: {
      blur: "Poor",
      glare: "Moderate",
      boundary: "No document boundary",
      missingEdges: "Not applicable",
      orientation: "No valid document",
      background: "Desk/wall",
    },
  },
  {
    id: "UQ-3",
    fileName: "corporate_kyc_annex.png",
    kind: "pending",
    sizeLabel: "2.4 MB",
    qualityScore: null,
    malwarePassed: null,
    status: "uploading",
    progress: 62,
  },
];

export const SEED_POLICIES: PolicyConfig = {
  watermarkTemplate: "{user} · {role} · {ip}",
  retentionYears: 10,
  showUser: true,
  showRole: true,
  showIp: true,
  otpEnabled: true,
  passwordExpiryDays: 90,
  lockoutThreshold: 3,
  idleTimeoutMinutes: 15,
};

export function nowUtcLabel(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`;
}
