"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLeads, createLead, updateLead, deleteLead } from "@/lib/api";
import { Lead, LeadStatus } from "@/lib/types";
import { toast } from "sonner";
import { useWorkspace } from "@/hooks/useWorkspace";
export const LEADS_QUERY_KEY = ["leads"];
export function useLeads(listId?: string) { const { selectedWorkspaceId } = useWorkspace(); return useQuery({ queryKey: [...LEADS_QUERY_KEY, selectedWorkspaceId, listId || "all"], queryFn: () => getLeads(selectedWorkspaceId, listId), enabled: Boolean(selectedWorkspaceId), retry: false }); }
export function useCreateLead() { const q = useQueryClient(); const { selectedWorkspaceId } = useWorkspace(); return useMutation({ mutationFn: (lead: Partial<Lead>) => createLead(selectedWorkspaceId, lead), onSuccess: () => toast.success("Lead created"), onError: (e) => toast.error(e.message), onSettled: () => q.invalidateQueries({ queryKey: LEADS_QUERY_KEY }) }); }
export function useUpdateLead() { const q = useQueryClient(); return useMutation({ mutationFn: ({ id, updatedFields }: { id: string; updatedFields: Partial<Lead> }) => updateLead(id, updatedFields), onSuccess: () => toast.success("Lead updated"), onError: (e) => toast.error(e.message), onSettled: () => q.invalidateQueries({ queryKey: LEADS_QUERY_KEY }) }); }
export function useQuickUpdateStatus() { const q = useQueryClient(); return useMutation({ mutationFn: ({ id, newStatus }: { id: string; newStatus: LeadStatus }) => updateLead(id, { status: newStatus }), onSuccess: () => toast.success("Status updated"), onError: (e) => toast.error(e.message), onSettled: () => q.invalidateQueries({ queryKey: LEADS_QUERY_KEY }) }); }
export function useDeleteLead() { const q = useQueryClient(); return useMutation({ mutationFn: (id: string) => deleteLead(id), onSuccess: () => toast.success("Lead deleted"), onError: (e) => toast.error(e.message), onSettled: () => q.invalidateQueries({ queryKey: LEADS_QUERY_KEY }) }); }
