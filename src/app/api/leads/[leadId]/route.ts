import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { apiError, requireWorkspace } from "@/lib/auth";
import Lead from "@/models/Lead";
import LeadList from "@/models/LeadList";
import User from "@/models/User";

type FollowUpDoc = { status: string; scheduledDate: Date; createdAt: Date; completedAt?: Date; notes?: string };
type LeadDoc = {
  _id: mongoose.Types.ObjectId;
  workspace: mongoose.Types.ObjectId;
  assignedUser: mongoose.Types.ObjectId | null;
  assignmentHistory: { push(value: Record<string, unknown>): void };
  followUpHistory: FollowUpDoc[] & {
    push(value: Record<string, unknown>): void;
    id(id: string): { status: string; notes?: string; completedAt?: Date } | null;
  };
  nextFollowUp?: Date;
  leadDate: Date;
  save(): Promise<unknown>;
  populate(paths: string[]): Promise<unknown>;
  deleteOne(): Promise<unknown>;
};

async function findLeadByIdOrPhone(leadId: string): Promise<LeadDoc | null> {
  if (mongoose.isValidObjectId(leadId)) {
    const byId = await Lead.findById(leadId);
    if (byId) return byId as unknown as LeadDoc;
  }
  return await Lead.findOne({ phone: leadId }) as unknown as LeadDoc | null;
}

export async function PATCH(req: Request, ctx: { params: Promise<{ leadId: string }> }) {
  try {
    const { leadId } = await ctx.params;
    await connectDB();
    const lead = await findLeadByIdOrPhone(leadId);
    if (!lead) return Response.json({ error: "Lead not found" }, { status: 404 });

    const { user, workspace } = await requireWorkspace(String(lead.workspace));
    const data = await req.json();

    if (data.list) {
      if (mongoose.isValidObjectId(data.list) && (await LeadList.exists({ _id: data.list, workspace: workspace._id }))) {
        (lead as unknown as Record<string, unknown>).list = data.list;
      }
    }

    if (Object.hasOwn(data, "assignedUser") && String(data.assignedUser || "") !== String(lead.assignedUser || "")) {
      if (data.assignedUser && mongoose.isValidObjectId(data.assignedUser)) {
        if (await User.exists({ _id: data.assignedUser })) {
          if (!workspace.members.some((m: { user: mongoose.Types.ObjectId }) => String(m.user) === String(data.assignedUser))) {
            workspace.members.push({ user: new mongoose.Types.ObjectId(data.assignedUser), role: "member" });
            await workspace.save();
          }
        }
      }
      lead.assignmentHistory.push({
        previousUser: lead.assignedUser,
        newUser: data.assignedUser || null,
        changedBy: user._id,
        changedAt: new Date(),
      });
      lead.assignedUser = data.assignedUser || null;
    }

    for (const k of ["name", "age", "phone", "leadType", "status", "payment", "notes"] as const) {
      if (data[k] !== undefined) (lead as unknown as Record<string, unknown>)[k] = data[k];
    }
    if (data.leadDate !== undefined) lead.leadDate = new Date(data.leadDate);

    if (data.nextFollowUp !== undefined) {
      const currentDate = lead.nextFollowUp ? new Date(lead.nextFollowUp).toISOString().slice(0, 10) : "";
      if (data.nextFollowUp && data.nextFollowUp !== currentDate) {
        const pending = lead.followUpHistory
          .filter((f) => f.status === "Pending" && f.scheduledDate.toISOString().slice(0, 10) === currentDate)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
        if (pending) pending.status = "Rescheduled";
        lead.followUpHistory.push({
          scheduledDate: new Date(data.nextFollowUp),
          status: "Pending",
          notes: data.followUpNotes || "",
        });
      }
      const next = lead.followUpHistory
        .filter((f) => f.status === "Pending")
        .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime())[0];
      lead.nextFollowUp = next?.scheduledDate;
    }

    await lead.save();
    await lead.populate(["assignedUser", "list"]);
    return Response.json({ lead });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_r: Request, ctx: { params: Promise<{ leadId: string }> }) {
  try {
    const { leadId } = await ctx.params;
    await connectDB();
    const lead = await findLeadByIdOrPhone(leadId);
    if (!lead) return Response.json({ error: "Lead not found" }, { status: 404 });
    await requireWorkspace(String(lead.workspace));
    await lead.deleteOne();
    return Response.json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
