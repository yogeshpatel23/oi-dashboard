import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { fetchOptionChain } from "@/lib/broker";
import dbConnect from "@/lib/mongodb";
import BrokerCredential from "@/models/BrokerCredential";
import { data, meta } from "@/lib/dummy-data";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get("symbol") ?? "NIFTY";
  const expiry = searchParams.get("expiry") ?? "";
  const strickCount = searchParams.get("strickCount") ?? "";

  await dbConnect();
  const hasCredentials = await BrokerCredential.findOne({
    userId: session.user.id,
  });

  if (!hasCredentials) {
    return NextResponse.json({
      source: "demo",
      note: "Showing sample data. Add your broker API credentials in Settings to see live OI.",
      symbol,
      expiry,
      rows: data,
      ocMeta: meta,
      expiryData: [
        { date: "01-09-2026", expiry: "1788257400", expiry_flag: "W" },
        { date: "08-09-2026", expiry: "1788862200", expiry_flag: "W" },
        { date: "15-09-2026", expiry: "1789467000", expiry_flag: "W" },
        { date: "29-09-2026", expiry: "1790676600", expiry_flag: "M" },
      ],
    });
  }

  try {
    const {
      row: rows,
      ocMeta,
      expiryData,
    } = await fetchOptionChain(session.user.id, symbol, expiry, strickCount);

    return NextResponse.json({
      source: "live",
      symbol,
      expiry,
      rows,
      ocMeta,
      expiryData,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch option chain";
    // Fall back to demo data so the dashboard never breaks, but surface the real error.
    return NextResponse.json({
      source: "demo",
      note: message,
      symbol,
      expiry,
      rows: data,
      ocMeta: meta,
      expiryData: [
        { date: "01-09-2026", expiry: "1788257400", expiry_flag: "W" },
        { date: "08-09-2026", expiry: "1788862200", expiry_flag: "W" },
        { date: "15-09-2026", expiry: "1789467000", expiry_flag: "W" },
        { date: "29-09-2026", expiry: "1790676600", expiry_flag: "M" },
      ],
    });
  }
}
