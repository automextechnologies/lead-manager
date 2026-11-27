"use client";

import React, { useState, useMemo, useEffect } from "react";
import { PhoneFrame } from "@/components/PhoneFrame";
import { AppHeader } from "@/components/AppHeader";
import { LeadCard } from "@/components/LeadCard";
import { LeadFormSheet } from "@/components/LeadFormSheet";
import { QuickStatusMenu } from "@/components/QuickStatusMenu";

import {
  useLeads,
  useCreateLead,
  useUpdateLead,
  useQuickUpdateStatus,
  useDeleteLead,
} from "@/hooks/useLeads";
import { Lead } from "@/lib/types";
import { isFollowUpStatus } from "@/lib/statuses";
import { Clock, AlertTriangle, CalendarCheck, Calendar } from "lucide-react";
import { markFollowUp } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export default function FollowUpsPage() {
  const { data: leads = [], isLoading, refetch, isFetching } = useLeads();

  const createMutation = useCreateLead();
  const updateMutation = useUpdateLead();
  const quickStatusMutation = useQuickUpdateStatus();
  const deleteMutation = useDeleteLead();


  const [formSheetOpen, setFormSheetOpen] = useState(false);
  const [leadToEdit, setLeadToEdit] = useState<Lead | null>(null);
  const [quickStatusLead, setQuickStatusLead] = useState<Lead | null>(null);
  const [activeTab, setActiveTab] = useState<"overdue" | "today" | "upcoming" | "all">("today");
  const [assignedFilter, setAssignedFilter] = useState("all");
  const queryClient = useQueryClient();
  const [todayStr, setTodayStr] = useState("");
  useEffect(() => {
    setTodayStr(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
  }, []);

  // Partition follow-ups
  const categorized = useMemo(() => {
    const overdue: Lead[] = [];
    const today: Lead[] = [];
    const upcoming: Lead[] = [];
    const unscheduled: Lead[] = [];

    if (!todayStr) {
      return { overdue, today, upcoming, unscheduled };
    }

    leads.forEach((l) => {
      // Exclude closed leads
      if (l.status === "Interested" || l.status === "Not Interested") return;

      const hasDate = Boolean(l.nextFollowUp && l.nextFollowUp.trim().length > 0);

      if (hasDate) {
        if (l.nextFollowUp! < todayStr) {
          overdue.push(l);
        } else if (l.nextFollowUp! === todayStr) {
          today.push(l);
        } else {
          upcoming.push(l);
        }
      } else if (isFollowUpStatus(l.status)) {
        unscheduled.push(l);
      }
    });

    // Sort by followup date
    overdue.sort((a, b) => (a.nextFollowUp || "").localeCompare(b.nextFollowUp || ""));
    upcoming.sort((a, b) => (a.nextFollowUp || "").localeCompare(b.nextFollowUp || ""));

    return { overdue, today, upcoming, unscheduled };
  }, [leads, todayStr]);

  const displayedLeads = useMemo(() => {
    if (activeTab === "overdue") return categorized.overdue;
    if (activeTab === "today") return categorized.today;
    if (activeTab === "upcoming") return categorized.upcoming;
    return [
      ...categorized.overdue,
      ...categorized.today,
      ...categorized.upcoming,
      ...categorized.unscheduled,
    ];
  }, [categorized, activeTab]);
  const filteredLeads = displayedLeads.filter((l) => assignedFilter === "all" || l.assignedUserId === assignedFilter);
  async function updateFollowUp(lead: Lead, action: "complete" | "miss" | "reschedule") {
    const current = lead.followUpHistory?.filter((f) => f.status === "Pending").sort((a,b) => a.scheduledDate.localeCompare(b.scheduledDate))[0];
    if (!current || !lead._id) return;
    let scheduledDate: string | undefined;
    if (action === "reschedule") { const enteredDate = prompt("New follow-up date (YYYY-MM-DD)"); if (!enteredDate) return; scheduledDate = enteredDate; }
    try { await markFollowUp(lead._id, action, current._id, scheduledDate); await queryClient.invalidateQueries({ queryKey: ["leads"] }); toast.success(action === "complete" ? "Follow-up completed" : action === "miss" ? "Follow-up marked missed" : "Follow-up rescheduled"); } catch (e) { toast.error(e instanceof Error ? e.message : "Update failed"); }
  }

  return (
    <PhoneFrame>
      <AppHeader
        title="Today's Follow-ups"
        subtitle="Scheduled for today in Asia/Kolkata"
        leads={leads}
        isLoading={isFetching}
        onRefresh={() => refetch()}
        onOpenAdd={() => {
          setLeadToEdit(null);
          setFormSheetOpen(true);
        }}

        showSummary={false}
      />

      {/* FILTER TABS */}
      <div className="px-3 pt-3 pb-2 bg-[#f7f8fa] flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-3 py-1.5 rounded-full text-[11px] font-[650] transition cursor-pointer ${
            activeTab === "all"
              ? "bg-[#172033] text-white shadow-xs"
              : "bg-white text-[#636c7c] border border-[#e1e4e9]"
          }`}
        >
          All ({categorized.overdue.length + categorized.today.length + categorized.upcoming.length + categorized.unscheduled.length})
        </button>

        {categorized.overdue.length > 0 && (
          <button
            onClick={() => setActiveTab("overdue")}
            className={`px-3 py-1.5 rounded-full text-[11px] font-[650] transition flex items-center gap-1 cursor-pointer ${
              activeTab === "overdue"
                ? "bg-red-600 text-white shadow-xs"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            Overdue ({categorized.overdue.length})
          </button>
        )}

        <button
          onClick={() => setActiveTab("today")}
          className={`px-3 py-1.5 rounded-full text-[11px] font-[650] transition flex items-center gap-1 cursor-pointer ${
            activeTab === "today"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          <Clock className="w-3 h-3" />
          Today ({categorized.today.length})
        </button>

        <button
          onClick={() => setActiveTab("upcoming")}
          className={`px-3 py-1.5 rounded-full text-[11px] font-[650] transition flex items-center gap-1 cursor-pointer ${
            activeTab === "upcoming"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-blue-50 text-blue-800 border border-blue-200"
          }`}
        >
          <Calendar className="w-3 h-3" />
          Upcoming ({categorized.upcoming.length})
        </button>
      </div>

      <div className="flex items-center gap-2 border-b bg-white px-3 py-2"><span className="text-xs text-slate-500">Assigned user</span><select value={assignedFilter} onChange={(e)=>setAssignedFilter(e.target.value)} className="rounded-lg border bg-white px-2 py-1.5 text-xs"><option value="all">Everyone</option>{Array.from(new Map(leads.filter(l=>l.assignedUserId).map(l=>[l.assignedUserId,l.assigned])).entries()).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></div>
      {/* LIST */}
      <main className="flex-1 overflow-y-auto px-[12px] pt-[7px] pb-6 pb-safe smooth-scroll">
        {isLoading && leads.length === 0 ? (
          <div className="p-4 text-center text-[#7d8593] text-xs">Loading follow-ups...</div>
        ) : filteredLeads.length === 0 ? (
          <div className="text-center py-16 px-4">
            <CalendarCheck className="w-12 h-12 text-[#9aa2af] mx-auto mb-2 stroke-[1.5]" />
            <p className="text-[14px] font-[650] text-[#4b5565]">No pending follow-ups</p>
            <p className="text-[11px] text-[#828c9b] mt-1">
              All leads are up to date! Great job.
            </p>
          </div>
        ) : (
          filteredLeads.map((lead) => (
            <div key={lead._id || lead.phone} className="mb-2 rounded-2xl">
            <LeadCard
              lead={lead}
              onEdit={(l) => {
                setLeadToEdit(l);
                setFormSheetOpen(true);
              }}
              onStatusClick={(l) => setQuickStatusLead(l)}
            />
            {lead.nextFollowUp && <div className="-mt-1 flex justify-end gap-2 rounded-b-xl bg-white px-3 pb-3"><button onClick={()=>updateFollowUp(lead,"complete")} className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">Complete</button><button onClick={()=>updateFollowUp(lead,"miss")} className="rounded-lg bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700">Missed</button><button onClick={()=>updateFollowUp(lead,"reschedule")} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700">Reschedule</button></div>}
            </div>
          ))
        )}
      </main>



      <LeadFormSheet
        isOpen={formSheetOpen}
        onClose={() => setFormSheetOpen(false)}
        leadToEdit={leadToEdit}
        onSubmit={async (data, orig) => {
          if (orig) {
            await updateMutation.mutateAsync({ id: orig, updatedFields: data });
          } else {
            await createMutation.mutateAsync(data);
          }
        }}
        onDelete={async (phone) => {
          await deleteMutation.mutateAsync(phone);
        }}
      />

      <QuickStatusMenu
        isOpen={Boolean(quickStatusLead)}
        lead={quickStatusLead}
        onClose={() => setQuickStatusLead(null)}
        onSelectStatus={(lead, newStatus) => {
          quickStatusMutation.mutate({ id: lead._id || "", newStatus });
        }}
      />
    </PhoneFrame>
  );
}
