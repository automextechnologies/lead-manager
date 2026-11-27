import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { apiError, requireWorkspace } from "@/lib/auth";
import Lead from "@/models/Lead";
import LeadList from "@/models/LeadList";
import User from "@/models/User";

const enums = {
  leadType: ["Hot", "Warm", "Cold"],
  status: ["Interested", "Not Interested", "Callback", "Not Attended", "None"],
  payment: ["Completed", "Pending", "Installment", "None"],
} as const;

export async function GET(req: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    await requireWorkspace(workspaceId);
    await connectDB();
    const url = new URL(req.url);
    const list = url.searchParams.get("list");
    const assignedUser = url.searchParams.get("assignedUser");
    const query: Record<string, unknown> = { workspace: workspaceId };
    if (list && mongoose.isValidObjectId(list)) query.list = list;
    if (assignedUser && mongoose.isValidObjectId(assignedUser)) query.assignedUser = assignedUser;

    const leads = await Lead.find(query)
      .populate("assignedUser", "name email")
      .populate("list", "name")
      .populate("assignmentHistory.previousUser", "name")
      .populate("assignmentHistory.newUser", "name")
      .populate("assignmentHistory.changedBy", "name")
      .sort({ createdAt: -1 })
      .lean();

    return Response.json({ leads });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: Request, ctx: { params: Promise<{ workspaceId: string }> }) {
  try {
    const { workspaceId } = await ctx.params;
    const { user, workspace } = await requireWorkspace(workspaceId);
    await connectDB();
    const data = await req.json();

    // Ensure valid list exists
    let listId = String(data.list || "");
    if (!mongoose.isValidObjectId(listId) || !(await LeadList.exists({ _id: listId, workspace: workspace._id }))) {
      let fallbackList = await LeadList.findOne({ workspace: workspace._id });
      if (!fallbackList) {
        fallbackList = await LeadList.create({ name: "General", workspace: workspace._id });
      }
      listId = String(fallbackList._id);
    }

    for (const [key, allowed] of Object.entries(enums)) {
      if (data[key] && !(allowed as readonly string[]).includes(String(data[key]))) {
        throw new Error(`Invalid ${key}`);
      }
    }

    let assignedUser: string | null = null;
    if (data.assignedUser && mongoose.isValidObjectId(data.assignedUser)) {
      if (await User.exists({ _id: data.assignedUser })) {
        const assignedUserId = String(data.assignedUser);
        assignedUser = assignedUserId;
        if (!workspace.members.some((m: { user: mongoose.Types.ObjectId }) => String(m.user) === assignedUserId)) {
          workspace.members.push({ user: new mongoose.Types.ObjectId(assignedUserId), role: "member" });
          await workspace.save();
        }
      }
    }

    const phoneTrimmed = String(data.phone || "").trim();
    if (!phoneTrimmed) throw new Error("Phone number is required");

    const followUpHistory = data.nextFollowUp
      ? [{ scheduledDate: new Date(data.nextFollowUp), status: "Pending", notes: data.followUpNotes || "" }]
      : [];

    const lead = await Lead.create({
      workspace: workspace._id,
      list: listId,
      leadDate: data.leadDate ? new Date(data.leadDate) : new Date(),
      name: data.name ? String(data.name).trim() : "",
      age: data.age || "",
      phone: phoneTrimmed,
      leadType: data.leadType || "Hot",
      status: data.status || "None",
      payment: data.payment || "None",
      assignedUser,
      nextFollowUp: data.nextFollowUp ? new Date(data.nextFollowUp) : undefined,
      followUpHistory,
      notes: data.notes || "",
      assignmentHistory: assignedUser ? [{ previousUser: null, newUser: assignedUser, changedBy: user._id }] : [],
    });

    return Response.json({ lead }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
