import { Lead, LeadStatus } from "./types";
type Raw = Record<string, unknown>;
const asRecord = (value: unknown): Raw => value && typeof value === "object" ? value as Raw : {};
const asDate = (value: unknown) => value ? new Date(String(value)).toISOString() : "";
export function rowToLead(value: unknown): Lead {
 const raw=asRecord(value); const assigned=asRecord(raw.assignedUser); const list=asRecord(raw.list);
 const followups=Array.isArray(raw.followUpHistory)?raw.followUpHistory.map(asRecord):[];
 return { _id:String(raw._id || ""), leadDate:raw.leadDate?asDate(raw.leadDate).slice(0,10):"", phone:String(raw.phone||""), phoneNum:String(raw.phone||""), name:String(raw.name||""), age:String(raw.age||""), assigned:typeof raw.assignedUser === "object" && raw.assignedUser ? String(assigned.name||"") : "", assignedUserId:typeof raw.assignedUser === "object" && raw.assignedUser ? String(assigned._id||"") : raw.assignedUser ? String(raw.assignedUser):"", status:String(raw.status||"None") as LeadStatus, leadType:String(raw.leadType||"Hot") as Lead["leadType"], payment:String(raw.payment||"None") as Lead["payment"], listId:String(list._id||raw.list||""), listName:typeof list.name==="string"?list.name:undefined, nextFollowUp:raw.nextFollowUp?asDate(raw.nextFollowUp).slice(0,10):undefined, followUpHistory:followups.map(f=>({ _id:String(f._id||""), scheduledDate:asDate(f.scheduledDate), createdAt:asDate(f.createdAt), completedAt:f.completedAt?asDate(f.completedAt):undefined, status:String(f.status||"Pending") as "Pending"|"Completed"|"Missed"|"Rescheduled", notes:String(f.notes||"") })), assignmentHistory:Array.isArray(raw.assignmentHistory)?raw.assignmentHistory as Lead["assignmentHistory"]:[], notes:String(raw.notes||"") };
}
