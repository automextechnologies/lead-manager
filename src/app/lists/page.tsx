"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PhoneFrame } from "@/components/PhoneFrame";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getLists } from "@/lib/api";
import { Plus, Pencil, Trash2, ListChecks } from "lucide-react";
import { toast } from "sonner";

export default function ListsPage() {
  const { selectedWorkspaceId } = useWorkspace();
  const qc = useQueryClient();
  const { data: lists = [], isLoading } = useQuery({
    queryKey: ["lists", selectedWorkspaceId],
    queryFn: () => getLists(selectedWorkspaceId),
    enabled: Boolean(selectedWorkspaceId),
  });

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const create = useMutation({
    mutationFn: () =>
      fetch(`/api/workspaces/${selectedWorkspaceId}/lists`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      }).then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        return j;
      }),
    onSuccess: () => {
      setName("");
      setOpen(false);
      qc.invalidateQueries({ queryKey: ["lists"] });
      toast.success("List created");
    },
    onError: (e) => toast.error(e.message),
  });

  async function edit(id: string, old: string) {
    const next = prompt("Rename list", old);
    if (!next?.trim()) return;
    const r = await fetch(`/api/lists/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    });
    if (!r.ok) {
      toast.error("Could not rename list");
      return;
    }
    qc.invalidateQueries({ queryKey: ["lists"] });
    toast.success("List renamed");
  }

  async function remove(id: string) {
    if (!confirm("Delete this list and all of its leads?")) return;
    const r = await fetch(`/api/lists/${id}`, { method: "DELETE" });
    if (!r.ok) {
      toast.error("Could not delete list");
      return;
    }
    qc.invalidateQueries({ queryKey: ["lists"] });
    qc.invalidateQueries({ queryKey: ["leads"] });
    toast.success("List deleted");
  }

  return (
    <PhoneFrame>
      <header className="flex items-center gap-2.5 border-b border-[#e7e9ee] bg-white px-4 pt-[34px] sm:pt-[40px] pb-[14px]">
        <div className="w-[38px] h-[38px] grid place-items-center bg-gradient-to-tr from-[#172033] to-[#2b3956] rounded-[12px] text-white font-bold text-[15px] shadow-sm shrink-0">
          <ListChecks className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-[20px] font-[750] text-[#172033] leading-tight">Lists</h1>
          <p className="text-[11.5px] text-[#7a8291]">Organize leads in this workspace</p>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1.5 rounded-xl bg-[#172033] hover:bg-[#25324d] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition active:scale-95 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New list</span>
        </button>
      </header>

      <main className="flex-1 space-y-3 overflow-y-auto p-4 pb-6">
        {open && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate();
            }}
            className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="List name"
              required
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2 text-xs text-[#172033] outline-none focus:border-blue-500 focus:bg-white font-medium"
            />
            <button
              disabled={create.isPending || !name.trim()}
              className="rounded-xl bg-[#172033] hover:bg-[#25324d] px-4 py-2 text-xs font-bold text-white disabled:opacity-50 transition active:scale-95 shrink-0"
            >
              Save
            </button>
          </form>
        )}

        {isLoading && lists.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading lists...</div>
        ) : lists.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">No lists yet. Create your first list above.</p>
        ) : (
          lists.map((l) => (
            <article
              key={l._id}
              className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs transition hover:shadow-xs"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 grid place-items-center shrink-0">
                <ListChecks className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <b className="text-sm font-[750] text-[#172033] truncate block">{l.name}</b>
                <p className="text-[11px] text-slate-500">{l.leadCount} leads</p>
              </div>
              <button
                onClick={() => edit(l._id, l.name)}
                aria-label="Rename"
                className="p-2 text-slate-400 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => remove(l._id)}
                aria-label="Delete"
                className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </article>
          ))
        )}
      </main>
    </PhoneFrame>
  );
}
