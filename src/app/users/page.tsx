"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PhoneFrame } from "@/components/PhoneFrame";
import { useWorkspace } from "@/hooks/useWorkspace";
import { getMembers } from "@/lib/api";
import { UserPlus, UserRound, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

export default function UsersPage() {
  const { selectedWorkspaceId } = useWorkspace();
  const q = useQueryClient();
  const { data: members = [], isLoading } = useQuery({
    queryKey: ["members", selectedWorkspaceId],
    queryFn: () => getMembers(selectedWorkspaceId),
    enabled: Boolean(selectedWorkspaceId),
  });

  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setIsSubmitting(true);
    try {
      const r = await fetch(`/api/workspaces/${selectedWorkspaceId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const j = await r.json();
      if (!r.ok) {
        toast.error(j.error || "Failed to add user");
        return;
      }
      setName("");
      q.invalidateQueries({ queryKey: ["members"] });
      toast.success(`User "${trimmed}" added`);
    } catch {
      toast.error("Network error while adding user");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove(memberId: string, memberName: string) {
    if (!confirm(`Remove ${memberName} from workspace?`)) return;
    try {
      const r = await fetch(`/api/workspaces/${selectedWorkspaceId}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: memberId }),
      });
      const data = await r.json();
      if (!r.ok) {
        toast.error(data.error || "Could not remove member");
        return;
      }
      q.invalidateQueries({ queryKey: ["members"] });
      toast.success(`User ${memberName} removed`);
    } catch {
      toast.error("Failed to remove user");
    }
  }

  return (
    <PhoneFrame>
      <header className="flex items-center gap-2.5 border-b border-[#e7e9ee] bg-white px-4 pt-[34px] sm:pt-[40px] pb-[14px]">
        <div className="w-[38px] h-[38px] grid place-items-center bg-gradient-to-tr from-[#172033] to-[#2b3956] rounded-[12px] text-white font-bold text-[15px] shadow-sm shrink-0">
          <Users className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-[20px] font-[750] text-[#172033] leading-tight">Users</h1>
          <p className="text-[11.5px] text-[#7a8291]">Assign leads to team members</p>
        </div>
      </header>

      <main className="flex-1 space-y-3.5 overflow-y-auto p-3.5 pb-6">
        {/* Add User Form */}
        <section className="bg-white rounded-2xl border border-slate-100 p-3.5 shadow-2xs space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Add Team Member
          </label>
          <form onSubmit={handleAdd} className="flex gap-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul, Priya"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs text-[#172033] outline-none focus:border-blue-500 focus:bg-white font-medium"
            />
            <button
              disabled={isSubmitting || !name.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-[#172033] hover:bg-[#25324d] px-4 py-2.5 text-xs font-bold text-white transition active:scale-95 disabled:opacity-50 shrink-0 cursor-pointer shadow-2xs"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </form>
          <p className="text-[10.5px] text-slate-500 pt-0.5">
            Team members added here can be assigned to leads without needing separate accounts.
          </p>
        </section>

        {/* Members List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Workspace Team ({members.length})
            </span>
          </div>

          {isLoading && members.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading members...</div>
          ) : members.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-100 text-xs text-slate-500">
              No team members added yet. Type a name above to add.
            </div>
          ) : (
            members.map((m) => (
              <article
                key={m._id}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-2xs transition hover:shadow-xs"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 grid place-items-center shrink-0">
                  <UserRound className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <b className="text-sm font-[750] text-[#172033] truncate">{m.name}</b>
                    {m.role === "owner" && (
                      <span className="text-[9.5px] px-2 py-0.2 rounded-full bg-slate-100 text-slate-600 font-bold shrink-0">
                        Owner
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {m.email ? m.email : "Workspace Member"}
                  </p>
                </div>
                {m.role !== "owner" && (
                  <button
                    onClick={() => handleRemove(m._id, m.name)}
                    title={`Remove ${m.name}`}
                    className="p-2 text-slate-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </article>
            ))
          )}
        </div>
      </main>
    </PhoneFrame>
  );
}
