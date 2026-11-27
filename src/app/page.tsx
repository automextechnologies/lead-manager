"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PhoneFrame } from "@/components/PhoneFrame";
import { AppHeader } from "@/components/AppHeader";
import { Toolbar } from "@/components/Toolbar";
import { LeadCard } from "@/components/LeadCard";
import { STATUS_CONFIG, STATUS_LIST } from "@/lib/statuses";
import { LeadFormSheet } from "@/components/LeadFormSheet";
import { FilterSheet } from "@/components/FilterSheet";
import { ListManagerModal } from "@/components/ListManagerModal";
import {
  useLeads,
  useCreateLead,
  useUpdateLead,
  useDeleteLead,
} from "@/hooks/useLeads";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getLists } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Lead, LeadStatus, FilterOptions, WorkspaceList } from "@/lib/types";
import { extractDigits } from "@/lib/phone";
import {
  AlertCircle,
  Inbox,
  Clock,
  AlertTriangle,
  CalendarCheck,
  FolderPlus,
  Sliders,
  CheckCircle2,
} from "lucide-react";

function LeadsContent() {
  const searchParams = useSearchParams();
  const initialList = searchParams.get("list") || "";

  const { selectedWorkspaceId } = useWorkspace();
  const [selectedListId, setSelectedListId] = useState(initialList);
  const [listManagerOpen, setListManagerOpen] = useState(false);

  // Fetch lists for current workspace
  const { data: lists = [] as WorkspaceList[] } = useQuery({
    queryKey: ["lists", selectedWorkspaceId],
    queryFn: () => getLists(selectedWorkspaceId),
    enabled: Boolean(selectedWorkspaceId),
  });

  // Fetch leads (optionally scoped to selectedListId)
  const {
    data: leads = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useLeads(selectedListId || undefined);

  const createMutation = useCreateLead();
  const updateMutation = useUpdateLead();
  const deleteMutation = useDeleteLead();

  // Date for follow-up calculations
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date())
    );
  }, []);

  // Search, Status & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<LeadStatus | "all">("all");
  const [followUpFilter, setFollowUpFilter] = useState<"all" | "today" | "overdue">("all");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    search: "",
    status: "all",
    assigned: "all",
    hasFollowUpOnly: false,
    sortBy: "date-desc",
  });

  // Modal Sheet State
  const [formSheetOpen, setFormSheetOpen] = useState(false);
  const [leadToEdit, setLeadToEdit] = useState<Lead | null>(null);

  // Follow-up calculations
  const dueTodayLeads = useMemo(
    () =>
      today
        ? leads.filter(
            (l) =>
              l.nextFollowUp === today &&
              l.status !== "Interested" &&
              l.status !== "Not Interested"
          )
        : [],
    [leads, today]
  );

  const overdueLeads = useMemo(
    () =>
      today
        ? leads.filter(
            (l) =>
              l.nextFollowUp &&
              l.nextFollowUp < today &&
              l.status !== "Interested" &&
              l.status !== "Not Interested"
          )
        : [],
    [leads, today]
  );

  const totalCurrentFollowUps = dueTodayLeads.length + overdueLeads.length;

  // Unique assignees for filter
  const uniqueAssignees = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.assigned) set.add(l.assigned);
    });
    return Array.from(set);
  }, [leads]);

  // Filter and Sort leads
  const filteredLeads = useMemo(() => {
    return leads
      .filter((lead) => {
        // Quick Follow-up filter toggle
        if (followUpFilter === "today") {
          if (lead.nextFollowUp !== today) return false;
        } else if (followUpFilter === "overdue") {
          if (!lead.nextFollowUp || lead.nextFollowUp >= today) return false;
        }

        // Status pill filter
        if (selectedStatus !== "all" && lead.status !== selectedStatus) {
          return false;
        }

        // Filter sheet: Assignee
        if (filters.assigned !== "all" && lead.assigned !== filters.assigned) {
          return false;
        }

        // Filter sheet: Has follow up only
        if (filters.hasFollowUpOnly && !lead.nextFollowUp) {
          return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const query = searchQuery.trim().toLowerCase();
          const queryDigits = extractDigits(query);
          const nameMatch = lead.name.toLowerCase().includes(query);
          const phoneMatch =
            lead.phone.toLowerCase().includes(query) ||
            (queryDigits.length > 0 && extractDigits(lead.phone).includes(queryDigits));
          const notesMatch = (lead.notes || "").toLowerCase().includes(query);

          if (!nameMatch && !phoneMatch && !notesMatch) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === "date-desc") {
          return (b.leadDate || "").localeCompare(a.leadDate || "");
        }
        if (filters.sortBy === "date-asc") {
          return (a.leadDate || "").localeCompare(b.leadDate || "");
        }
        if (filters.sortBy === "followup-asc") {
          if (!a.nextFollowUp) return 1;
          if (!b.nextFollowUp) return -1;
          return a.nextFollowUp.localeCompare(b.nextFollowUp);
        }
        if (filters.sortBy === "name-asc") {
          return (a.name || a.phone).localeCompare(b.name || b.phone);
        }
        return 0;
      });
  }, [leads, selectedStatus, followUpFilter, today, filters, searchQuery]);

  const hasActiveFilters =
    filters.assigned !== "all" ||
    filters.hasFollowUpOnly ||
    filters.sortBy !== "date-desc";

  const handleOpenAdd = () => {
    setLeadToEdit(null);
    setFormSheetOpen(true);
  };

  const handleEdit = (lead: Lead) => {
    setLeadToEdit(lead);
    setFormSheetOpen(true);
  };

  const handleFormSubmit = async (leadData: Partial<Lead>, leadId?: string) => {
    if (leadId) {
      await updateMutation.mutateAsync({
        id: leadId,
        updatedFields: leadData,
      });
    } else {
      await createMutation.mutateAsync({
        ...leadData,
        listId: leadData.listId || selectedListId || undefined,
      });
    }
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
  };

  const activeListName = lists.find((l) => l._id === selectedListId)?.name;

  return (
    <>
      {/* 1. APP HEADER */}
      <AppHeader
        title="Leads"
        subtitle={activeListName ? `List: ${activeListName}` : `${leads.length} leads in workspace`}
        isLoading={isFetching}
        onRefresh={() => refetch()}
        onOpenAdd={handleOpenAdd}
      />

      {/* 2. LIST SELECTION & MANAGEMENT BAR */}
      <div className="bg-white border-b border-[#eceef2] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        <button
          onClick={() => setSelectedListId("")}
          className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition cursor-pointer ${
            !selectedListId
              ? "bg-[#172033] text-white shadow-2xs"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          All Lists ({lists.reduce((acc, l) => acc + (l.leadCount || 0), 0) || leads.length})
        </button>

        {lists.map((l) => {
          const isSelected = selectedListId === l._id;
          return (
            <button
              key={l._id}
              onClick={() => setSelectedListId(l._id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? "bg-[#172033] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <span>{l.name}</span>
              <span
                className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-bold ${
                  isSelected ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-700"
                }`}
              >
                {l.leadCount}
              </span>
            </button>
          );
        })}

        <button
          onClick={() => setListManagerOpen(true)}
          title="Manage Lists"
          className="shrink-0 rounded-full px-2.5 py-1.5 text-[11px] font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/80 transition flex items-center gap-1 cursor-pointer"
        >
          <Sliders className="w-3 h-3" />
          <span>Manage Lists</span>
        </button>
      </div>

      {/* 3. CURRENT FOLLOW-UPS ONLY (Focused KPI widget) */}
      <section className="bg-gradient-to-r from-amber-50/70 via-orange-50/40 to-slate-50 border-b border-[#eceef2] px-3.5 py-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-700 grid place-items-center shrink-0">
              <Clock className="w-4 h-4 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-[750] text-[#172033]">
                  Current Follow-ups
                </span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                  {totalCurrentFollowUps}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 truncate">
                {dueTodayLeads.length} due today · {overdueLeads.length} overdue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() =>
                setFollowUpFilter(followUpFilter === "today" ? "all" : "today")
              }
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition active:scale-95 cursor-pointer ${
                followUpFilter === "today"
                  ? "bg-amber-600 text-white border-amber-600 shadow-2xs"
                  : "bg-white text-amber-800 border-amber-200 hover:bg-amber-50"
              }`}
            >
              Today ({dueTodayLeads.length})
            </button>

            <button
              onClick={() =>
                setFollowUpFilter(followUpFilter === "overdue" ? "all" : "overdue")
              }
              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border transition active:scale-95 cursor-pointer ${
                followUpFilter === "overdue"
                  ? "bg-red-600 text-white border-red-600 shadow-2xs"
                  : "bg-white text-red-700 border-red-200 hover:bg-red-50"
              }`}
            >
              Overdue ({overdueLeads.length})
            </button>

            {followUpFilter !== "all" && (
              <button
                onClick={() => setFollowUpFilter("all")}
                className="p-1 text-slate-400 hover:text-slate-700 text-xs font-bold"
                title="Clear follow-up filter"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4. SEARCH & FILTER TOOLBAR */}
      <Toolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenFilter={() => setFilterSheetOpen(true)}
        hasActiveFilters={hasActiveFilters}
      />

      {/* 5. STATUS HORIZONTAL CHIPS */}
      <div className="flex gap-1.5 overflow-x-auto bg-white px-3 py-2 no-scrollbar border-b border-[#eceef2] shrink-0">
        {(["all", ...STATUS_LIST] as const).map((status) => {
          const isSelected = selectedStatus === status;
          return (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                isSelected
                  ? "bg-[#172033] text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {status === "all" ? "All Status" : STATUS_CONFIG[status].label}
            </button>
          );
        })}
      </div>

      {/* 6. MAIN LEADS LIST */}
      <main className="flex-1 overflow-y-auto px-[12px] pt-[8px] pb-6 smooth-scroll">
        {isLoading && leads.length === 0 ? (
          <div className="space-y-3 pt-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-4 bg-white border border-[#e5e7ec] rounded-[18px] animate-pulse space-y-3"
              >
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-gray-200 rounded-sm w-1/3" />
                  <div className="h-5 bg-gray-200 rounded-full w-20" />
                </div>
                <div className="h-3 bg-gray-100 rounded-sm w-1/2" />
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                  <div className="h-3 bg-gray-100 rounded-sm w-3/4" />
                  <div className="h-3 bg-gray-100 rounded-sm w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="p-6 text-center my-8 bg-red-50/70 border border-red-200 rounded-[20px] mx-2">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <h3 className="text-[14px] font-bold text-red-800">Unable to load leads</h3>
            <p className="text-[12px] text-red-600 mt-1 max-w-xs mx-auto">
              {(error instanceof Error ? error.message : null) || "Check database connection"}
            </p>
            <button
              onClick={() => refetch()}
              className="mt-3 px-4 py-1.5 bg-red-600 text-white rounded-full text-[12px] font-bold shadow-xs transition active:scale-95 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="text-center py-16 px-4">
            <Inbox className="w-10 h-10 text-[#9aa2af] mx-auto mb-2 stroke-[1.5]" />
            <p className="text-[14px] font-[650] text-[#4b5565]">No leads found</p>
            <p className="text-[11px] text-[#828c9b] mt-1">
              {searchQuery || selectedStatus !== "all" || followUpFilter !== "all" || hasActiveFilters
                ? "Try clearing active filters"
                : "Tap + in the header to add your first lead"}
            </p>
            {(searchQuery || selectedStatus !== "all" || followUpFilter !== "all" || hasActiveFilters) && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedStatus("all");
                  setFollowUpFilter("all");
                  setFilters({
                    search: "",
                    status: "all",
                    assigned: "all",
                    hasFollowUpOnly: false,
                    sortBy: "date-desc",
                  });
                }}
                className="mt-3 text-[12px] text-blue-600 font-semibold hover:underline cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div>
            {filteredLeads.map((lead) => (
              <LeadCard
                key={lead._id || lead.phone}
                lead={lead}
                onEdit={handleEdit}
              />
            ))}
          </div>
        )}
      </main>

      {/* 7. MODALS */}
      <LeadFormSheet
        isOpen={formSheetOpen}
        onClose={() => setFormSheetOpen(false)}
        leadToEdit={leadToEdit}
        onSubmit={handleFormSubmit}
        onDelete={handleDelete}
      />

      <FilterSheet
        isOpen={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        onFiltersChange={setFilters}
        assignees={uniqueAssignees}
      />

      <ListManagerModal
        isOpen={listManagerOpen}
        onClose={() => setListManagerOpen(false)}
        workspaceId={selectedWorkspaceId}
        lists={lists}
        selectedListId={selectedListId}
        onSelectList={(id) => setSelectedListId(id)}
      />
    </>
  );
}

export default function LeadsPage() {
  return (
    <PhoneFrame>
      <Suspense
        fallback={
          <div className="flex-1 min-h-[400px] grid place-items-center bg-[#f7f8fa] text-xs text-slate-400">
            Loading leads...
          </div>
        }
      >
        <LeadsContent />
      </Suspense>
    </PhoneFrame>
  );
}
