import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Workspace from "@/models/Workspace";
import LeadList from "@/models/LeadList";
import mongoose, { type Types } from "mongoose";

export type AuthUser = { _id: Types.ObjectId; name: string; email: string };
export type WorkspaceAccess = {
  _id: Types.ObjectId;
  name: string;
  owner: Types.ObjectId;
  members: { user: Types.ObjectId; role: string }[];
  save(): Promise<unknown>;
};

const COOKIE = "eldroplus_session";
function secret() {
  return process.env.AUTH_SECRET || "eldroplus-default-secret-key-32chars";
}

export async function setSession(userId: string) {
  const payload = `${userId}.${Date.now() + 14 * 24 * 60 * 60 * 1000}`;
  const token = `${payload}.${createHmac("sha256", secret()).update(payload).digest("hex")}`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getOrCreateDefaultUser(): Promise<AuthUser> {
  await connectDB();
  let user = await User.findOne({ name: "Admin" });
  if (!user) {
    user = await User.create({
      name: "Admin",
      email: "admin@eldroplus.local",
    });
  }
  return {
    _id: user._id,
    name: user.name,
    email: user.email || "admin@eldroplus.local",
  };
}

export async function getUser(): Promise<AuthUser> {
  try {
    const token = (await cookies()).get(COOKIE)?.value;
    if (token) {
      const [userId, expires, signature] = token.split(".");
      const payload = `${userId}.${expires}`;
      const expected = createHmac("sha256", secret()).update(payload).digest();
      const actual = Buffer.from(signature, "hex");
      if (actual.length === expected.length && timingSafeEqual(actual, expected) && Number(expires) >= Date.now()) {
        await connectDB();
        const found = await User.findById(userId).select("name email workspaceIds").lean() as unknown as AuthUser | null;
        if (found) return found;
      }
    }
  } catch {}

  return await getOrCreateDefaultUser();
}

export async function requireWorkspace(workspaceId?: string): Promise<{ user: AuthUser; workspace: WorkspaceAccess }> {
  await connectDB();
  const user = await getUser();

  let workspace: WorkspaceAccess | null = null;
  if (workspaceId && mongoose.isValidObjectId(workspaceId)) {
    workspace = await Workspace.findById(workspaceId) as unknown as WorkspaceAccess | null;
  }

  if (!workspace) {
    workspace = await Workspace.findOne() as unknown as WorkspaceAccess | null;
  }

  if (!workspace) {
    workspace = await Workspace.create({
      name: "Main Workspace",
      owner: user._id,
      members: [{ user: user._id, role: "owner" }],
    }) as unknown as WorkspaceAccess;

    await LeadList.create({ name: "General", workspace: workspace._id });
  }

  // Ensure default user is represented as owner/member in the workspace
  if (!workspace.members.some((m) => String(m.user) === String(user._id))) {
    workspace.members.push({ user: user._id, role: "owner" });
    await workspace.save();
  }

  return { user, workspace };
}

export function apiError(error: unknown) {
  const message = error instanceof Error ? error.message : "Unexpected server error";
  const status =
    message === "UNAUTHORIZED"
      ? 401
      : message === "FORBIDDEN"
      ? 403
      : message.includes("required") || message.includes("Invalid") || message.includes("belong")
      ? 400
      : error && typeof error === "object" && "name" in error && ["ValidationError", "CastError", "MongoServerError"].includes(String((error as { name?: string }).name))
      ? 400
      : 500;
  return Response.json({ error: status === 500 ? "Server error" : message }, { status });
}
