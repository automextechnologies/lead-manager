import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { apiError, requireWorkspace } from "@/lib/auth";
import User from "@/models/User";
import Lead from "@/models/Lead";

export async function GET(_r: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    const { workspace } = await requireWorkspace(workspaceId);
    await connectDB();
    const ids = workspace.members.map((m: { user: mongoose.Types.ObjectId }) => m.user);
    const users = await User.find({ _id: { $in: ids } }).select("name email").lean();
    return Response.json({
      members: users.map((u) => ({
        ...u,
        role: workspace.members.find((m: { user: mongoose.Types.ObjectId }) => String(m.user) === String(u._id))?.role || "member",
      })),
    });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    const { workspace } = await requireWorkspace(workspaceId);
    const { name } = await req.json();
    const trimmed = String(name || "").trim();
    if (!trimmed) throw new Error("User name is required");
    await connectDB();
    const ids = workspace.members.map((m: { user: mongoose.Types.ObjectId }) => m.user);
    if (await User.exists({ _id: { $in: ids }, name: { $regex: `^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } })) {
      return Response.json({ error: "That user is already in this workspace" }, { status: 409 });
    }
    const user = await User.create({ name: trimmed, workspaceIds: [workspace._id] });
    workspace.members.push({ user: user._id, role: "member" });
    await workspace.save();
    return Response.json({ ok: true, member: { id: user.id, _id: user.id, name: user.name, role: "member" } }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    const { workspace } = await requireWorkspace(workspaceId);
    const { userId } = await req.json();
    if (String(workspace.owner) === userId && workspace.members.length > 1) {
      // Transfer owner to next member if needed
      const nextMember = workspace.members.find((m: { user: mongoose.Types.ObjectId }) => String(m.user) !== userId);
      if (nextMember) {
        workspace.owner = nextMember.user;
        nextMember.role = "owner";
      }
    }
    if (await Lead.exists({ workspace: workspaceId, assignedUser: userId })) {
      return Response.json({ error: "Reassign this member’s leads before removing them" }, { status: 409 });
    }
    workspace.members = workspace.members.filter((m: { user: mongoose.Types.ObjectId }) => String(m.user) !== userId);
    await workspace.save();
    await User.findByIdAndUpdate(userId, { $pull: { workspaceIds: workspace._id } });
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
