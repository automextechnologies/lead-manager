import { Schema, models, model } from "mongoose";
const UserSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, sparse: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, select: false },
  workspaceIds: [{ type: Schema.Types.ObjectId, ref: "Workspace" }],
}, { timestamps: true });
export default models.User || model("User", UserSchema);
