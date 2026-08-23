import { authOptions } from "@/lib/auth";
import { compairData, fetchHistoricalData } from "@/lib/broker";
import { decrypt } from "@/lib/encryption";
import dbConnect from "@/lib/mongodb";
import BrokerCredential from "@/models/BrokerCredential";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { format } from "date-fns";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const cesymbol = searchParams.get("ce") ?? "";
  const ce_poi = parseInt(searchParams.get("ce_poi") ?? "0");
  const pesymbol = searchParams.get("pe") ?? "";
  const pe_poi = parseInt(searchParams.get("pe_poi") ?? "0");
  await dbConnect();
  const userCred = await BrokerCredential.findOne({
    userId: session.user.id,
  });

  if (!userCred) {
    throw new Error(
      "Add your broker API credentials in Settings to see live OI.",
    );
  }

  try {
    const rows = await compairData(
      session.user.id,
      decrypt(userCred.apiKeyEnc),
      cesymbol,
      ce_poi,
      pesymbol,
      pe_poi,
      "1",
      "2026-08-21", //format(new Date(), "yyyy-MM-dd"),
      "2026-08-21", //format(new Date(), "yyyy-MM-dd"),
    );
    // console.log(rows);
    return NextResponse.json({ stat: "ok", note: "", rows });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch option chain";
    // Fall back to demo data so the dashboard never breaks, but surface the real error.
    return NextResponse.json({
      stat: "not_ok",
      note: message,
    });
  }
}
