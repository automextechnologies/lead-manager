/* eslint-disable react-hooks/set-state-in-effect */
"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createWorkspace, getWorkspaces } from "@/lib/api";

export function useWorkspace() {
  const qc = useQueryClient();
  const { data: workspaces = [], isLoading } = useQuery({
    queryKey: ["workspaces"],
    queryFn: getWorkspaces,
    retry: false,
  });

  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eldroplus_workspace") || "";
    }
    return "";
  });

  useEffect(() => {
    if (!workspaces.length) return;
    const saved = localStorage.getItem("eldroplus_workspace");
    const match = workspaces.find((w) => w._id === saved);
    const next = match ? match._id : workspaces[0]?._id;
    if (next && next !== selectedWorkspaceId) {
      setSelectedWorkspaceId(next);
      localStorage.setItem("eldroplus_workspace", next);
    }
  }, [workspaces, selectedWorkspaceId]);

  const selectWorkspace = (id: string) => {
    setSelectedWorkspaceId(id);
    localStorage.setItem("eldroplus_workspace", id);
    qc.invalidateQueries();
  };

  const addWorkspace = async (name: string) => {
    await createWorkspace(name);
    await qc.invalidateQueries({ queryKey: ["workspaces"] });
  };

  return { workspaces, selectedWorkspaceId, selectWorkspace, addWorkspace, isLoading };
}
