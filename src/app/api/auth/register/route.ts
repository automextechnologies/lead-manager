import { getUser } from "@/lib/auth";

export async function POST() {
  const user = await getUser();
  return Response.json({ ok: true, user });
}
