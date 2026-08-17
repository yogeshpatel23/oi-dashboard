import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateDailyToken } from "@/lib/broker";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const { code } = await req.json();
  console.log(code); // check for code in
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await generateDailyToken(session.user.id, code);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate token";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
