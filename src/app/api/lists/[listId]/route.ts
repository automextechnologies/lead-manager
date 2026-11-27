import { apiError, requireWorkspace } from "@/lib/auth";
import LeadList from "@/models/LeadList";
import Lead from "@/models/Lead";
import { connectDB } from "@/lib/db";

export async function PATCH(req: Request, ctx: { params: Promise<{ listId: string }> }) {
  try {
    const { listId } = await ctx.params;
    await connectDB();
    const list = await LeadList.findById(listId);
    if (!list) return Response.json({ error: "List not found" }, { status: 404 });
    await requireWorkspace(String(list.workspace));
    const { name } = await req.json();
    if (!name?.trim()) throw new Error("List name is required");
    list.name = name.trim();
    await list.save();
    return Response.json({ list });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_r: Request, ctx: { params: Promise<{ listId: string }> }) {
  try {
    const { listId } = await ctx.params;
    await connectDB();
    const list = await LeadList.findById(listId);
    if (!list) return Response.json({ error: "List not found" }, { status: 404 });
    await requireWorkspace(String(list.workspace));
    await Lead.deleteMany({ list: listId });
    await list.deleteOne();
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
