import { connectDB } from "@/lib/db";
import { apiError, getUser } from "@/lib/auth";
import Workspace from "@/models/Workspace";
import LeadList from "@/models/LeadList";

export async function GET() {
  try {
    await connectDB();
    const user = await getUser();
    let items = await Workspace.find().lean();
    if (items.length === 0) {
      const ws = await Workspace.create({
        name: "Main Workspace",
        owner: user._id,
        members: [{ user: user._id, role: "owner" }],
      });
      await LeadList.create({ name: "General", workspace: ws._id });
      items = [ws];
    }
    return Response.json({ workspaces: items });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUser();
    const { name } = await req.json();
    if (!name?.trim()) throw new Error("Workspace name is required");
    await connectDB();
    const ws = await Workspace.create({
      name: name.trim(),
      owner: user._id,
      members: [{ user: user._id, role: "owner" }],
    });
    await LeadList.create({ name: "General", workspace: ws._id });
    return Response.json({ workspace: ws }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
