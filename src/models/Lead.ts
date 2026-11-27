import { Schema, models, model } from "mongoose";
const FollowUpSchema = new Schema({ scheduledDate: { type: Date, required: true }, status: { type: String, enum: ["Pending", "Completed", "Missed", "Rescheduled"], default: "Pending" }, notes: { type: String, default: "", maxlength: 2000 }, completedAt: Date }, { timestamps: true });
const AssignmentSchema = new Schema({ previousUser: { type: Schema.Types.ObjectId, ref: "User", default: null }, newUser: { type: Schema.Types.ObjectId, ref: "User", default: null }, changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true }, changedAt: { type: Date, default: Date.now } }, { _id: false });
const LeadSchema = new Schema({
  workspace: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
  list: { type: Schema.Types.ObjectId, ref: "LeadList", required: true, index: true },
  leadDate: { type: Date, default: Date.now }, name: { type: String, default: "", trim: true, maxlength: 200 }, age: { type: String, trim: true, maxlength: 40, default: "" }, phone: { type: String, required: true, trim: true, maxlength: 40 },
  leadType: { type: String, enum: ["Hot", "Warm", "Cold"], default: "Hot", index: true },
  status: { type: String, enum: ["Interested", "Not Interested", "Callback", "Not Attended", "None"], default: "None", index: true },
  nextFollowUp: Date, followUpHistory: { type: [FollowUpSchema], default: [] },
  payment: { type: String, enum: ["Completed", "Pending", "Installment", "None"], default: "None", index: true },
  assignedUser: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true }, assignmentHistory: { type: [AssignmentSchema], default: [] }, notes: { type: String, default: "", maxlength: 5000 },
}, { timestamps: true });
LeadSchema.index({ workspace: 1, list: 1, createdAt: -1 });
LeadSchema.index({ workspace: 1, phone: 1 });
LeadSchema.index({ workspace: 1, nextFollowUp: 1 });
export default models.Lead || model("Lead", LeadSchema);
