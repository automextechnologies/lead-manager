"use client";

import React, { useState } from "react";
import { WorkspaceList } from "@/lib/types";
import { createList } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { X, Plus, Pencil, Trash2, ListChecks, Check } from "lucide-react";
import { toast } from "sonner";

interface ListManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceId: string;
  lists: WorkspaceList[];
  selectedListId?: string;
  onSelectList: (listId: string) => void;
}

export function ListManagerModal({
  isOpen,
  onClose,
  workspaceId,
  lists,
  selectedListId,
  onSelectList,
}: ListManagerModalProps) {
  const qc = useQueryClient();
  const [newListName, setNewListName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  if (!isOpen) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const name = newListName.trim();
    if (!name) return;
    setIsCreating(true);
    try {
      await createList(workspaceId, name);
      setNewListName("");
      await qc.invalidateQueries({ queryKey: ["lists", workspaceId] });
      toast.success(`List "${name}" created`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create list");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleRename(listId: string) {
    const name = editName.trim();
    if (!name) {
      setEditingId(null);
      return;
    }
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Rename failed");
      setEditingId(null);
      await qc.invalidateQueries({ queryKey: ["lists", workspaceId] });
      toast.success("List renamed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Rename failed");
    }
  }

  async function handleDelete(list: WorkspaceList) {
    if (!confirm(`Delete list "${list.name}" and all of its leads?`)) return;
    try {
      const res = await fetch(`/api/lists/${list._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      if (selectedListId === list._id) {
        onSelectList("");
      }
      await qc.invalidateQueries({ queryKey: ["lists", workspaceId] });
      await qc.invalidateQueries({ queryKey: ["leads"] });
      toast.success("List deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-sm bg-white rounded-t-[26px] sm:rounded-[26px] p-5 shadow-2xl z-10 animate-slide-up flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#edf0f4] shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 grid place-items-center">
              <ListChecks className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[16px] font-[750] text-[#172033]">Manage Lists</h3>
              <p className="text-[11px] text-[#7d8593]">Create and organize lead lists</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#9aa2af] hover:text-[#172033] rounded-full hover:bg-[#f5f6f8] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Create list form */}
        <form onSubmit={handleCreate} className="pt-3 pb-2 shrink-0">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#7a8291] mb-1.5">
            Create New List
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="e.g. Campaign Nov, Walk-ins"
              className="flex-1 px-3 py-2 text-xs bg-[#f8fafc] border border-[#e2e8f0] rounded-xl outline-none focus:border-blue-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={isCreating || !newListName.trim()}
              className="px-3.5 py-2 bg-[#172033] hover:bg-[#25324d] text-white rounded-xl text-xs font-semibold flex items-center gap-1 disabled:opacity-50 transition active:scale-95 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Lists display */}
        <div className="flex-1 overflow-y-auto py-2 space-y-2">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#7a8291]">
            Existing Lists ({lists.length})
          </label>

          {/* All leads option */}
          <div
            onClick={() => {
              onSelectList("");
              onClose();
            }}
            className={`flex items-center justify-between p-3 rounded-xl border transition cursor-pointer ${
              !selectedListId
                ? "bg-blue-50/70 border-blue-200 text-blue-900 font-semibold"
                : "bg-[#f8fafc] border-[#edf0f4] hover:bg-slate-100/70 text-slate-700"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold">All Leads (View Everything)</span>
            </div>
            {!selectedListId && <Check className="w-4 h-4 text-blue-600" />}
          </div>

          {lists.map((l) => {
            const isSelected = selectedListId === l._id;
            const isEditing = editingId === l._id;

            return (
              <div
                key={l._id}
                className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
                  isSelected
                    ? "bg-blue-50/70 border-blue-200 text-blue-900"
                    : "bg-[#f8fafc] border-[#edf0f4] text-slate-700"
                }`}
              >
                {isEditing ? (
                  <div className="flex-1 flex gap-1.5 items-center mr-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs border rounded-lg bg-white"
                      autoFocus
                    />
                    <button
                      onClick={() => handleRename(l._id)}
                      className="p-1.5 bg-blue-600 text-white rounded-lg text-xs"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1.5 bg-slate-200 rounded-lg text-xs"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      onSelectList(l._id);
                      onClose();
                    }}
                    className="flex-1 flex items-center gap-2 cursor-pointer min-w-0"
                  >
                    <span className="text-xs font-semibold truncate">{l.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-600 font-bold shrink-0">
                      {l.leadCount}
                    </span>
                    {isSelected && <span className="text-[10px] font-bold text-blue-600 shrink-0">Active</span>}
                  </div>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  {!isEditing && (
                    <button
                      onClick={() => {
                        setEditingId(l._id);
                        setEditName(l.name);
                      }}
                      title="Rename"
                      className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(l)}
                    title="Delete list"
                    className="p-1.5 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-[#edf0f4] shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2 bg-[#f1f3f6] hover:bg-[#e7e9ee] text-[#4f5868] text-[12px] font-[650] rounded-[11px] transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
