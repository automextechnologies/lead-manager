"use client";

import React, { useState, useEffect } from "react";
import { Lead, LeadStatus, LeadType } from "@/lib/types";
import { STATUS_CONFIG, STATUS_LIST } from "@/lib/statuses";
import { formatPhoneDisplay, getTelUrl, getWhatsAppUrl } from "@/lib/phone";
import { format, parseISO, isValid, addDays } from "date-fns";
import { useUpdateLead } from "@/hooks/useLeads";
import {
  Phone as PhoneIcon,
  MessageCircle,
  Calendar,
  CheckCircle,
  Clock,
  Pencil,
  ChevronDown,
  Tag,
  Flame,
} from "lucide-react";
import { toast } from "sonner";

interface LeadCardProps {
  lead: Lead;
  onEdit: (lead: Lead) => void;
  onStatusClick?: (lead: Lead) => void;
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return "None";
  try {
    const parsed = parseISO(dateStr.trim());
    return isValid(parsed) ? format(parsed, "MMM d, yyyy") : dateStr;
  } catch {
    return dateStr;
  }
}

export function LeadCard({ lead, onEdit }: LeadCardProps) {
  const updateMutation = useUpdateLead();
  const [today, setToday] = useState("");
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteText, setNoteText] = useState(lead.notes || "");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState("");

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

  const leadId = lead._id || lead.phone;
  const statusMeta = STATUS_CONFIG[lead.status] || STATUS_CONFIG.None;
  const phone = formatPhoneDisplay(lead.phone);
  const tel = getTelUrl(lead.phone);
  const whatsApp = getWhatsAppUrl(lead.phone);
  const overdue = Boolean(lead.nextFollowUp && today && lead.nextFollowUp < today);
  const dueToday = Boolean(lead.nextFollowUp && today && lead.nextFollowUp === today);

  // Quick Status change
  function handleStatusSelect(newStatus: LeadStatus) {
    setShowStatusPicker(false);
    if (newStatus === lead.status) return;
    updateMutation.mutate({
      id: leadId,
      updatedFields: { status: newStatus },
    });
  }

  // Quick Lead Type cycle: Hot -> Warm -> Cold -> Hot
  function handleCycleLeadType() {
    const order: LeadType[] = ["Hot", "Warm", "Cold"];
    const currentIndex = order.indexOf(lead.leadType);
    const nextType = order[(currentIndex + 1) % order.length];
    updateMutation.mutate({
      id: leadId,
      updatedFields: { leadType: nextType },
    });
  }

  // Quick Follow-up: Reschedule to tomorrow
  function handleFollowUpTomorrow() {
    const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
    updateMutation.mutate({
      id: leadId,
      updatedFields: { nextFollowUp: tomorrow, status: lead.status === "None" ? "Callback" : lead.status },
    });
  }

  // Quick Follow-up: Mark Completed / Clear
  function handleClearFollowUp() {
    updateMutation.mutate({
      id: leadId,
      updatedFields: { nextFollowUp: "" },
    });
  }

  // Quick Follow-up: Custom date
  function handleSaveCustomDate() {
    if (!customDate) return;
    setShowDatePicker(false);
    updateMutation.mutate({
      id: leadId,
      updatedFields: { nextFollowUp: customDate, status: lead.status === "None" ? "Callback" : lead.status },
    });
  }

  // Quick Note save
  function handleSaveNote() {
    setIsEditingNote(false);
    if (noteText.trim() === (lead.notes || "").trim()) return;
    updateMutation.mutate({
      id: leadId,
      updatedFields: { notes: noteText.trim() },
    });
  }

  return (
    <article className="mb-2.5 rounded-2xl border border-[#e5e7ec] bg-white p-3.5 shadow-[0_2px_10px_rgba(20,30,50,0.04)] transition hover:shadow-md relative">
      {/* 1. TOP HEADER: Name, Phone, and Status Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[15.5px] font-[750] text-[#172033]">
              {lead.name?.trim() || "Unnamed Lead"}
            </h2>
            <button
              onClick={() => onEdit(lead)}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-0.5"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit</span>
            </button>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-slate-600 font-medium">
            <a href={tel} className="font-bold text-blue-700 hover:underline">
              {phone}
            </a>
            {lead.age && <span className="text-slate-400">· {lead.age} yrs</span>}
            {lead.listName && (
              <span className="text-[10.5px] px-2 py-0.2 rounded-md bg-slate-100 text-slate-600 font-semibold">
                {lead.listName}
              </span>
            )}
          </div>
        </div>

        {/* Status Badge with quick-toggle dropdown */}
        <div className="relative shrink-0">
          <button
            onClick={() => setShowStatusPicker(!showStatusPicker)}
            title="Click to quickly change status"
            className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-2xs transition active:scale-95 cursor-pointer ${statusMeta.badgeBg} ${statusMeta.badgeText} ${statusMeta.border}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.indicator}`} />
            <span>{statusMeta.label}</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>

      {/* Quick Status Dropdown Row if toggled */}
      {showStatusPicker && (
        <div className="mt-2.5 p-2 bg-[#f8fafc] rounded-xl border border-slate-200 animate-slide-up">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Quick Status Update:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_LIST.map((s) => {
              const meta = STATUS_CONFIG[s];
              const isSelected = lead.status === s;
              return (
                <button
                  key={s}
                  onClick={() => handleStatusSelect(s)}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition active:scale-95 cursor-pointer ${
                    isSelected
                      ? `${meta.badgeBg} ${meta.badgeText} border-current ring-1 ring-current`
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. TAGS: LeadType, Payment, Assigned User */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          onClick={handleCycleLeadType}
          title="Click to toggle Hot/Warm/Cold"
          className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border transition active:scale-90 cursor-pointer ${
            lead.leadType === "Hot"
              ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
              : lead.leadType === "Warm"
              ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
              : "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
          }`}
        >
          <Flame className="w-3 h-3" />
          <span>{lead.leadType}</span>
        </button>

        {lead.payment && lead.payment !== "None" && (
          <span className="rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
            Payment: {lead.payment}
          </span>
        )}

        {lead.assigned && (
          <span className="text-[10px] text-slate-500 font-medium ml-auto">
            Assigned: <b>{lead.assigned}</b>
          </span>
        )}
      </div>

      {/* 3. QUICK FOLLOW-UP BAR */}
      <div className="mt-2 rounded-xl bg-[#f8fafc] border border-slate-100 p-2 text-xs">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <Clock className={`w-3.5 h-3.5 ${overdue ? "text-red-500" : dueToday ? "text-amber-500" : "text-slate-400"}`} />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Follow-up:
            </span>
            <span
              className={`text-[11px] font-bold truncate ${
                overdue
                  ? "text-red-600 font-extrabold"
                  : dueToday
                  ? "text-amber-600 font-extrabold"
                  : lead.nextFollowUp
                  ? "text-slate-700"
                  : "text-slate-400"
              }`}
            >
              {lead.nextFollowUp ? formatDate(lead.nextFollowUp) : "None scheduled"}
              {overdue ? " (Overdue)" : dueToday ? " (Today)" : ""}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {lead.nextFollowUp ? (
              <>
                <button
                  onClick={handleClearFollowUp}
                  title="Mark follow-up completed"
                  className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold border border-emerald-200 flex items-center gap-0.5"
                >
                  <CheckCircle className="w-3 h-3" />
                  <span>Done</span>
                </button>
                <button
                  onClick={handleFollowUpTomorrow}
                  title="Postpone to tomorrow"
                  className="px-1.5 py-0.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 text-[10px] font-semibold"
                >
                  +1d
                </button>
              </>
            ) : (
              <button
                onClick={handleFollowUpTomorrow}
                className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-bold border border-blue-200"
              >
                + Tomorrow
              </button>
            )}
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="p-1 rounded-lg text-slate-500 hover:bg-slate-200"
              title="Pick follow-up date"
            >
              <Calendar className="w-3 h-3" />
            </button>
          </div>
        </div>

        {showDatePicker && (
          <div className="mt-2 pt-2 border-t border-slate-200 flex items-center gap-2">
            <input
              type="date"
              value={customDate || lead.nextFollowUp || ""}
              onChange={(e) => setCustomDate(e.target.value)}
              className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs flex-1"
            />
            <button
              onClick={handleSaveCustomDate}
              className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-xs font-semibold"
            >
              Save
            </button>
            <button
              onClick={() => setShowDatePicker(false)}
              className="p-1 text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* 4. NOTES PREVIEW & QUICK EDIT */}
      <div className="mt-2">
        {isEditingNote ? (
          <div className="space-y-1.5">
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add notes..."
              rows={2}
              className="w-full p-2 bg-[#f8fafc] border border-blue-300 rounded-xl text-xs outline-none focus:bg-white resize-none"
              autoFocus
            />
            <div className="flex justify-end gap-1.5">
              <button
                onClick={() => setIsEditingNote(false)}
                className="px-2.5 py-1 text-[11px] text-slate-500 rounded-lg hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveNote}
                className="px-3 py-1 text-[11px] font-bold bg-[#172033] text-white rounded-lg"
              >
                Save Note
              </button>
            </div>
          </div>
        ) : (
          <div
            onClick={() => {
              setNoteText(lead.notes || "");
              setIsEditingNote(true);
            }}
            title="Click to edit note"
            className="group flex items-start justify-between p-2 rounded-xl bg-slate-50/70 hover:bg-slate-100/70 border border-transparent hover:border-slate-200 cursor-pointer transition text-left"
          >
            <p className="text-[11px] text-slate-600 line-clamp-2 italic">
              {lead.notes?.trim() ? `"${lead.notes}"` : <span className="text-slate-400 not-italic">+ Add a quick note...</span>}
            </p>
            <Pencil className="w-3 h-3 text-slate-300 group-hover:text-slate-600 shrink-0 ml-1.5 mt-0.5 transition" />
          </div>
        )}
      </div>

      {/* 5. ACTION BUTTONS: Call & WhatsApp */}
      <div className="mt-2.5 flex gap-2">
        <a
          href={tel}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white border border-[#d6dae1] hover:bg-slate-50 active:scale-98 text-[12px] font-bold text-[#172033] shadow-2xs transition"
        >
          <PhoneIcon className="w-3.5 h-3.5 text-blue-600 fill-blue-600" />
          <span>Call</span>
        </a>

        <a
          href={whatsApp}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] active:scale-98 text-[12px] font-bold text-white shadow-2xs transition"
        >
          <MessageCircle className="w-3.5 h-3.5 fill-white" />
          <span>WhatsApp</span>
        </a>
      </div>
    </article>
  );
}
