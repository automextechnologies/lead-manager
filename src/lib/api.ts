import { Lead, ApiResponse, Workspace, WorkspaceList, WorkspaceMember } from "./types";
import { rowToLead } from "./mappers";
async function request<T>(url: string, init?: RequestInit): Promise<T> { const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers }, cache: "no-store" }); const body = await res.json() as T & { error?: string }; if (!res.ok) throw new Error(body.error || "Request failed"); return body; }
export async function getWorkspaces(): Promise<Workspace[]> { return (await request<{ workspaces: Workspace[] }>("/api/workspaces")).workspaces; }
export async function createWorkspace(name: string) { return request("/api/workspaces", { method: "POST", body: JSON.stringify({ name }) }); }
export async function getLists(workspaceId: string): Promise<WorkspaceList[]> { return (await request<{ lists: WorkspaceList[] }>(`/api/workspaces/${workspaceId}/lists`)).lists; }
export async function createList(workspaceId: string, name: string) { return request(`/api/workspaces/${workspaceId}/lists`, { method: "POST", body: JSON.stringify({ name }) }); }
export async function getMembers(workspaceId: string) { return (await request<{ members: WorkspaceMember[] }> (`/api/workspaces/${workspaceId}/members`)).members; }
export async function addMember(workspaceId: string, email: string) { return request(`/api/workspaces/${workspaceId}/members`, { method: "POST", body: JSON.stringify({ email }) }); }
export async function getLeads(workspaceId: string, listId?: string): Promise<Lead[]> { const url = new URL(`/api/workspaces/${workspaceId}/leads`, location.origin); if (listId) url.searchParams.set("list", listId); const { leads } = await request<{ leads: unknown[] }>(url.toString()); return leads.map(rowToLead); }
export async function createLead(workspaceId: string, lead: Partial<Lead>): Promise<ApiResponse> { return request(`/api/workspaces/${workspaceId}/leads`, { method: "POST", body: JSON.stringify({ ...lead, list: lead.listId, assignedUser: lead.assignedUserId }) }); }
export async function updateLead(id: string, fields: Partial<Lead>): Promise<ApiResponse> { return request(`/api/leads/${id}`, { method: "PATCH", body: JSON.stringify({ ...fields, list: fields.listId, assignedUser: fields.assignedUserId }) }); }
export async function deleteLead(id: string): Promise<ApiResponse> { return request(`/api/leads/${id}`, { method: "DELETE" }); }
export async function markFollowUp(id: string, action: "complete" | "miss" | "reschedule", followUpId: string, scheduledDate?: string, notes?: string) { return request(`/api/leads/${id}/followups`, { method: "POST", body: JSON.stringify({ action, followUpId, scheduledDate, notes }) }); }
