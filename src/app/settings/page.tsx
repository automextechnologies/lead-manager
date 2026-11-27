"use client";
import React, { useState } from "react";
import { PhoneFrame } from "@/components/PhoneFrame";
import { useLeads } from "@/hooks/useLeads";
import { useQueryClient } from "@tanstack/react-query";
import { LEADS_QUERY_KEY } from "@/hooks/useLeads";
import { toast } from "sonner";
import { Activity, Trash2, Download, Database, Settings } from "lucide-react";

export default function SettingsPage() {
  const { data: leads = [], refetch } = useLeads();
  const queryClient = useQueryClient();
  const [isTesting, setIsTesting] = useState(false);
  const [dbStatus, setDbStatus] = useState<string | null>(null);

  const testConnection = async () => {
    setIsTesting(true);
    setDbStatus(null);
    const start = performance.now();
    try {
      const result = await refetch();
      const elapsed = Math.round(performance.now() - start);
      if (result.isSuccess) {
        setDbStatus(`Connected · ${result.data?.length ?? leads.length} workspace leads · ${elapsed}ms`);
        toast.success("MongoDB connection is available");
      } else {
        setDbStatus("Database connection failed");
      }
    } catch (e) {
      setDbStatus(e instanceof Error ? e.message : "Database connection failed");
    } finally {
      setIsTesting(false);
    }
  };

  const clearCache = () => {
    queryClient.invalidateQueries({ queryKey: LEADS_QUERY_KEY });
    queryClient.resetQueries({ queryKey: LEADS_QUERY_KEY });
    toast.success("Workspace cache cleared");
    refetch();
  };

  return (
    <PhoneFrame>
      <header className="flex items-center gap-2.5 border-b border-[#e7e9ee] bg-white px-4 pt-[34px] sm:pt-[40px] pb-[14px]">
        <div className="w-[38px] h-[38px] grid place-items-center bg-gradient-to-tr from-[#172033] to-[#2b3956] rounded-[12px] text-white font-bold text-[15px] shadow-sm shrink-0">
          <Settings className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-[20px] font-[750] text-[#172033] leading-tight">Settings</h1>
          <p className="text-[11.5px] text-[#7a8291]">Workspace and app information</p>
        </div>
      </header>

      <main className="flex-1 space-y-4 overflow-y-auto p-4 pb-6">
        <section className="space-y-3 rounded-2xl border bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-[#172033]">MongoDB connection</h2>
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
              Server-side
            </span>
          </div>
          <p className="text-xs text-slate-500">
            The application connects through its server using the private MONGODB_URI environment variable.
          </p>
          {dbStatus && (
            <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 font-medium">
              {dbStatus}
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={testConnection}
              disabled={isTesting}
              className="flex-1 rounded-xl bg-[#172033] hover:bg-[#25324d] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-50 transition active:scale-95"
            >
              {isTesting ? "Checking…" : "Test Connection"}
            </button>
            <button
              onClick={clearCache}
              className="flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition active:scale-95"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Cache
            </button>
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-[#172033]">Workspace breakdown</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              ["Total leads", leads.length],
              ["Hot", leads.filter((l) => l.leadType === "Hot").length],
              ["Warm", leads.filter((l) => l.leadType === "Warm").length],
              ["Cold", leads.filter((l) => l.leadType === "Cold").length],
              ["Interested", leads.filter((l) => l.status === "Interested").length],
              ["Callback", leads.filter((l) => l.status === "Callback").length],
              ["Payments completed", leads.filter((l) => l.payment === "Completed").length],
              ["Installments", leads.filter((l) => l.payment === "Installment").length],
            ].map(([label, count]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-2">
                <span className="text-slate-500">{label}:</span> <b>{count}</b>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2 rounded-2xl bg-gradient-to-br from-[#172033] to-[#252f44] p-4 text-white shadow-sm">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold">Install Mobile App (PWA)</h2>
          </div>
          <p className="text-xs text-white/80">
            Use your browser&apos;s Add to Home Screen option to install Eldroplus Leads on mobile.
          </p>
        </section>
      </main>
    </PhoneFrame>
  );
}
