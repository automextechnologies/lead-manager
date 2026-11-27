import { LeadStatus } from "./types";
export interface StatusMeta { value: LeadStatus; label: string; tab: string; badgeBg: string; badgeText: string; border: string; indicator: string; group: "open" | "followup" | "closed" }
export const STATUS_LIST: LeadStatus[] = ["Interested", "Not Interested", "Callback", "Not Attended", "None"];
export const STATUS_CONFIG: Record<LeadStatus, StatusMeta> = {
  Interested: { value: "Interested", label: "Interested", tab: "interested", badgeBg: "bg-[#e9f8ef]", badgeText: "text-[#168148]", border: "border-[#c8ecd6]", indicator: "bg-[#168148]", group: "closed" },
  "Not Interested": { value: "Not Interested", label: "Not Interested", tab: "not-interested", badgeBg: "bg-[#fdecec]", badgeText: "text-[#c23b3b]", border: "border-[#f9c9c9]", indicator: "bg-[#c23b3b]", group: "closed" },
  Callback: { value: "Callback", label: "Callback", tab: "callback", badgeBg: "bg-[#fff4df]", badgeText: "text-[#b76b00]", border: "border-[#fde2b4]", indicator: "bg-[#b76b00]", group: "followup" },
  "Not Attended": { value: "Not Attended", label: "Not Attended", tab: "not-attended", badgeBg: "bg-[#f1f2f5]", badgeText: "text-[#5f6775]", border: "border-[#e2e4e8]", indicator: "bg-[#5f6775]", group: "open" },
  None: { value: "None", label: "No Status", tab: "none", badgeBg: "bg-slate-50", badgeText: "text-slate-500", border: "border-slate-200", indicator: "bg-slate-400", group: "open" },
};
export function normalizeStatus(s?: string): LeadStatus { return STATUS_LIST.find((v) => v.toLowerCase() === s?.toLowerCase()) || "Not Attended"; }
export function isFollowUpStatus(s: LeadStatus) { return s === "Callback"; }
