import { connectDB } from "@/lib/db";
import { apiError, requireWorkspace } from "@/lib/auth";
import Workspace from "@/models/Workspace";
import Lead from "@/models/Lead";
import LeadList from "@/models/LeadList";

export async function PATCH(req: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    await requireWorkspace(workspaceId);
    const { name } = await req.json();
    if (!name?.trim()) throw new Error("Workspace name is required");
    await connectDB();
    await Workspace.findByIdAndUpdate(workspaceId, { name: name.trim() });
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    await requireWorkspace(workspaceId);
    await connectDB();
    await Promise.all([
      Lead.deleteMany({ workspace: workspaceId }),
      LeadList.deleteMany({ workspace: workspaceId }),
      Workspace.findByIdAndDelete(workspaceId),
    ]);
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
