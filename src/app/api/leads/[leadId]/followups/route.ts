import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { apiError, requireWorkspace } from "@/lib/auth";
import Lead from "@/models/Lead";

type FollowUpDoc = { _id: mongoose.Types.ObjectId; status: string; scheduledDate: Date; createdAt: Date; completedAt?: Date; notes?: string };
type LeadDoc = {
  workspace: mongoose.Types.ObjectId;
  followUpHistory: FollowUpDoc[] & {
    push(value: Record<string, unknown>): void;
    id(id: string): FollowUpDoc | null;
  };
  nextFollowUp?: Date;
  save(): Promise<unknown>;
};

async function findLeadByIdOrPhone(leadId: string): Promise<LeadDoc | null> {
  if (mongoose.isValidObjectId(leadId)) {
    const byId = await Lead.findById(leadId);
    if (byId) return byId as unknown as LeadDoc;
  }
  return await Lead.findOne({ phone: leadId }) as unknown as LeadDoc | null;
}

export async function POST(req: Request, ctx: { params: Promise<{ leadId: string }> }) {
  try {
    const { leadId } = await ctx.params;
    await connectDB();
    const lead = await findLeadByIdOrPhone(leadId);
    if (!lead) return Response.json({ error: "Lead not found" }, { status: 404 });
    await requireWorkspace(String(lead.workspace));

    const { action, followUpId, scheduledDate, notes } = await req.json();
    const item = lead.followUpHistory.id(followUpId);

    if (action === "reschedule") {
      if (!scheduledDate) throw new Error("Scheduled date is required");
      if (item && item.status === "Pending") item.status = "Rescheduled";
      lead.followUpHistory.push({ scheduledDate: new Date(scheduledDate), status: "Pending", notes: notes || "" });
    } else if (action === "complete" || action === "miss") {
      if (!item) return Response.json({ error: "Follow-up not found" }, { status: 404 });
      item.status = action === "complete" ? "Completed" : "Missed";
      if (action === "complete") item.completedAt = new Date();
      if (notes !== undefined) item.notes = notes;
    } else {
      throw new Error("Invalid follow-up action");
    }

    const next = lead.followUpHistory
      .filter((f) => f.status === "Pending")
      .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime())[0];
    lead.nextFollowUp = next?.scheduledDate;
    await lead.save();
    return Response.json({ lead });
  } catch (e) {
    return apiError(e);
  }
}
