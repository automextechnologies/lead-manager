"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Layers, Users } from "lucide-react";

export function BottomNav() {
  const pathname = usePathname();

  const isLeadsActive = pathname === "/" || pathname === "/lists" || pathname === "/closed" || pathname === "/follow-ups";
  const isDashboardActive = pathname === "/dashboard";
  const isUsersActive = pathname === "/users";

  const navItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
      isActive: isDashboardActive,
    },
    {
      href: "/",
      label: "Leads",
      icon: Layers,
      isActive: isLeadsActive,
    },
    {
      href: "/users",
      label: "Users",
      icon: Users,
      isActive: isUsersActive,
    },
  ];

  return (
    <nav className="w-full shrink-0 bg-white/95 backdrop-blur-md border-t border-[#e2e5eb] pb-[env(safe-area-inset-bottom,0px)] z-40 select-none shadow-[0_-2px_10px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-around h-[60px] px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center h-full py-1 transition-all duration-200 cursor-pointer active:scale-95 ${
                item.isActive
                  ? "text-[#172033] font-bold"
                  : "text-[#8a93a2] hover:text-[#4b5565] font-medium"
              }`}
            >
              <div className="relative flex flex-col items-center">
                <div
                  className={`p-1 rounded-xl transition-colors duration-200 ${
                    item.isActive ? "bg-[#172033]/8 text-[#172033]" : "text-[#8a93a2]"
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                </div>
                <span
                  className={`text-[11px] mt-0.5 tracking-tight transition-all ${
                    item.isActive ? "font-bold text-[#172033]" : "text-[#8a93a2]"
                  }`}
                >
                  {item.label}
                </span>
                {item.isActive && (
                  <span className="w-1 h-1 rounded-full bg-[#172033] mt-0.5" />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
