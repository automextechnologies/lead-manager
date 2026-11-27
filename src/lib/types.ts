export type LeadStatus = "Interested" | "Not Interested" | "Callback" | "Not Attended" | "None";
export type LeadType = "Hot" | "Warm" | "Cold";
export type PaymentStatus = "Completed" | "Pending" | "Installment" | "None";
export interface FollowUp { _id: string; scheduledDate: string; status: "Pending" | "Completed" | "Missed" | "Rescheduled"; notes: string; completedAt?: string; createdAt: string }
export interface AssignmentEvent { previousUser: { name: string } | null; newUser: { name: string } | null; changedBy: { name: string }; changedAt: string }
export interface Lead { _id?: string; leadDate: string; phoneNum?: string; phone: string; name: string; age?: string; assigned: string; assignedUserId?: string; status: LeadStatus; leadType: LeadType; payment: PaymentStatus; listId: string; listName?: string; nextFollowUp?: string; followUpHistory?: FollowUp[]; assignmentHistory?: AssignmentEvent[]; notes?: string }
export interface ApiResponse<T = unknown> { status?: "success" | "error"; message?: string; error?: string; count?: number; data?: T; table?: string }
export type SortOption = "date-desc" | "date-asc" | "followup-asc" | "name-asc";
export interface FilterOptions { search: string; status: LeadStatus | "all"; assigned: string | "all"; hasFollowUpOnly: boolean; sortBy: SortOption }
export interface Workspace { _id: string; name: string; owner: string }
export interface WorkspaceList { _id: string; name: string; leadCount: number }
export interface WorkspaceMember { _id: string; name: string; email?: string; role: string }
