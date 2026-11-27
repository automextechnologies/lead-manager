"use client";

import React from "react";
import { Plus, RotateCw } from "lucide-react";
import { Lead } from "@/lib/types";

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  leads?: Lead[];
  isLoading?: boolean;
  onRefresh?: () => void;
  onOpenAdd: () => void;
  onOpenSidebar?: () => void;
  showSummary?: boolean;
}

export function AppHeader({
  title = "Leads",
  subtitle = "Manage and follow up with your leads",
  isLoading = false,
  onRefresh,
  onOpenAdd,
}: AppHeaderProps) {
  return (
    <header className="bg-white px-[16px] pt-[34px] sm:pt-[40px] pb-[14px] border-b border-[#e7e9ee] shrink-0 select-none">
      <div className="flex items-center justify-between gap-3">
        {/* LEFT: Logo mark & Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-[38px] h-[38px] grid place-items-center bg-gradient-to-tr from-[#172033] to-[#2b3956] rounded-[12px] text-white font-bold text-[15px] shadow-sm shrink-0">
            E
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[20px] sm:text-[22px] font-[750] tracking-[-0.5px] text-[#172033] leading-tight truncate">
                {title}
              </h1>
              {onRefresh && (
                <button
                  onClick={onRefresh}
                  disabled={isLoading}
                  title="Refresh leads"
                  className="text-[#9aa2af] hover:text-[#172033] p-1 rounded-full transition active:scale-95 disabled:opacity-50 shrink-0"
                >
                  <RotateCw
                    className={`w-3.5 h-3.5 ${
                      isLoading ? "animate-spin text-blue-600" : ""
                    }`}
                  />
                </button>
              )}
            </div>
            <div className="text-[11.5px] text-[#7a8291] mt-[1px] font-normal truncate">
              {subtitle}
            </div>
          </div>
        </div>

        {/* RIGHT: Add Button */}
        <button
          onClick={onOpenAdd}
          aria-label="Add new lead"
          className="h-[38px] px-3.5 flex items-center gap-1.5 bg-[#172033] hover:bg-[#25324d] active:scale-95 rounded-[12px] text-[13px] font-semibold text-white shadow-2xs transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Lead</span>
        </button>
      </div>
    </header>
  );
}
