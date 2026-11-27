"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { PhoneFrame } from "@/components/PhoneFrame";
import { useLeads } from "@/hooks/useLeads";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getLists } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Users, ListChecks, ArrowRight, LayoutDashboard } from "lucide-react";

export default function DashboardPage() {
  const { data: leads = [] } = useLeads();
  const { selectedWorkspaceId } = useWorkspace();
  const { data: lists = [] } = useQuery({
    queryKey: ["lists", selectedWorkspaceId],
    queryFn: () => getLists(selectedWorkspaceId),
    enabled: !!selectedWorkspaceId,
  });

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

  const due = today ? leads.filter((l) => l.nextFollowUp === today) : [];
  const overdue = today ? leads.filter((l) => l.nextFollowUp && l.nextFollowUp < today) : [];
  const completed = leads.reduce((n, l) => n + (l.followUpHistory?.filter((f) => f.status === "Completed").length || 0), 0);
  const missed = leads.reduce((n, l) => n + (l.followUpHistory?.filter((f) => f.status === "Missed").length || 0), 0);
  const assigned = Array.from(new Map(leads.filter((l) => l.assignedUserId).map((l) => [l.assignedUserId, l.assigned])).entries());

  const tile = (label: string, count: number, color: string) => (
    <div key={label} className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-[800] ${color}`}>{count}</p>
    </div>
  );

  return (
    <PhoneFrame>
      <header className="flex items-center gap-2.5 border-b border-[#e7e9ee] bg-white px-4 pt-[34px] sm:pt-[40px] pb-[14px]">
        <div className="w-[38px] h-[38px] grid place-items-center bg-gradient-to-tr from-[#172033] to-[#2b3956] rounded-[12px] text-white font-bold text-[15px] shadow-sm shrink-0">
          <LayoutDashboard className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-[20px] font-[750] text-[#172033] leading-tight">Dashboard</h1>
          <p className="text-[11.5px] text-[#7a8291]">Workspace overview and metrics</p>
        </div>
      </header>

      <main className="flex-1 space-y-3.5 overflow-y-auto p-3.5 pb-6">
        {/* Key Metrics */}
        <section className="grid grid-cols-2 gap-2.5">
          {tile("Total Leads", leads.length, "text-slate-900")}
          {tile("Today's Follow-ups", due.length, "text-amber-600")}
          {tile("Overdue Follow-ups", overdue.length, "text-red-600")}
          {tile("Completed", completed, "text-emerald-600")}
          {tile("Lists", lists.length, "text-indigo-600")}
          {tile("Missed", missed, "text-rose-600")}
        </section>

        {/* Lead Temperature */}
        <section className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
          <h2 className="mb-2 text-xs font-bold text-slate-700 uppercase tracking-wider">Lead Temperature</h2>
          <div className="grid grid-cols-3 gap-2">
            {(["Hot", "Warm", "Cold"] as const).map((t) =>
              tile(t, leads.filter((l) => l.leadType === t).length, t === "Hot" ? "text-red-600" : t === "Warm" ? "text-amber-600" : "text-sky-600")
            )}
          </div>
        </section>

        {/* Status Distribution */}
        <section className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
          <h2 className="mb-2 text-xs font-bold text-slate-700 uppercase tracking-wider">Status Distribution</h2>
          <div className="grid grid-cols-2 gap-2">
            {(["Interested", "Callback", "Not Attended", "Not Interested", "None"] as const).map((s) =>
              tile(s, leads.filter((l) => l.status === s).length, "text-slate-800")
            )}
          </div>
        </section>

        {/* Team Assignments */}
        <section className="space-y-2 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs">
          <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Team Member Leads</h2>
          {assigned.length ? (
            assigned.map(([id, name]) => (
              <div key={id} className="flex justify-between items-center rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <span className="font-semibold text-slate-700">{name}</span>
                <b className="px-2 py-0.5 rounded-full bg-white text-slate-900 border border-slate-200">
                  {leads.filter((l) => l.assignedUserId === id).length} leads
                </b>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400 py-1">No assigned leads yet.</p>
          )}
        </section>

        {/* Quick Links */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Quick href="/" icon={<ListChecks />} label="Go to Leads" />
          <Quick href="/users" icon={<Users />} label="Manage Users" />
        </div>
      </main>
    </PhoneFrame>
  );
}

function Quick({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-xl bg-[#172033] hover:bg-[#25324d] px-3.5 py-3 text-[12px] font-semibold text-white shadow-2xs transition active:scale-95"
    >
      <span className="flex items-center gap-2 [&>svg]:h-4 [&>svg]:w-4">
        {icon}
        {label}
      </span>
      <ArrowRight className="h-3.5 w-3.5 opacity-80" />
    </Link>
  );
}
