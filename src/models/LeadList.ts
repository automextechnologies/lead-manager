import { Schema, models, model } from "mongoose";
const LeadListSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  workspace: { type: Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
}, { timestamps: true });
LeadListSchema.index({ workspace: 1, name: 1 }, { unique: true });
export default models.LeadList || model("LeadList", LeadListSchema);
