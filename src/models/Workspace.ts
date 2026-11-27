import { Schema, models, model } from "mongoose";
const WorkspaceSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  members: [{ user: { type: Schema.Types.ObjectId, ref: "User", required: true }, role: { type: String, enum: ["owner", "admin", "member"], default: "member" } }],
}, { timestamps: true });
WorkspaceSchema.index({ "members.user": 1 });
export default models.Workspace || model("Workspace", WorkspaceSchema);
