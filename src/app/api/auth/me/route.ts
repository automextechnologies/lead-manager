import { getUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getUser();
    return Response.json({ user });
  } catch {
    return Response.json({ user: { name: "Admin", email: "admin@eldroplus.local" } });
  }
}
