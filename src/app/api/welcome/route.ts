import { admin, userFrom, welcomeEmail } from "@/lib/server";

export async function POST(request: Request) {
  const user = await userFrom(request);
  if (!user?.email_confirmed_at) return new Response(null, { status: 401 });
  // un seul envoi : la mise à jour ne renvoie la ligne que la première fois
  const { data } = await admin().from("profiles").update({ welcomed: true }).eq("id", user.id).eq("welcomed", false).select();
  if (data?.length) await welcomeEmail(user.email!);
  return new Response(null, { status: 204 });
}
