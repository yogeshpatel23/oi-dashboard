import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  CompairData,
  compairData,
  fetchOptionChain,
  OptionChainRow,
} from "@/lib/broker";
import dbConnect from "@/lib/mongodb";
import BrokerCredential from "@/models/BrokerCredential";

function buildDemoChain(spot: number): OptionChainRow[] {
  const rows: OptionChainRow[] = [];
  for (let i = -5; i <= 5; i++) {
    const strike = spot + i * 50;
    const distance = Math.abs(i);
    const base = 900000 - distance * 90000 + Math.round(Math.random() * 40000);
    rows.push({
      strike,
      ceSymbol: "nes",
      ceOi: Math.max(base, 20000),
      ceOiChange: Math.round((Math.random() - 0.45) * 180000),
      ceLtp: Math.max(5, 220 - i * 35 + Math.random() * 10),
      ceLtpch: Math.max(5, 20 - i * 35 + Math.random() * 10),
      ceLtpchp: Math.max(5, 20 - i * 35 + Math.random() * 10),
      ceVolume: Math.max(5, 60000 - i * 35 + Math.random() * 10),
      cePoi: 0,
      peSymbol: "nse",
      peOi: Math.max(base - 60000 + distance * 20000, 20000),
      peOiChange: Math.round((Math.random() - 0.5) * 180000),
      peLtp: Math.max(5, 220 + i * 35 + Math.random() * 10),
      peLtpch: Math.max(5, 20 + i * 35 + Math.random() * 10),
      peLtpchp: Math.max(5, 20 + i * 35 + Math.random() * 10),
      peVolume: Math.max(5, 60000 + i * 35 + Math.random() * 10),
      pePoi: 0,
      peGreeks: {
        iv: 10.4,
        delta: 45,
      },
      ceGreeks: {
        iv: 10.4,
        delta: 45,
      },
    });
  }
  return rows;
}

function buildDemoCompairChart(): CompairData[] {
  const cdrows: CompairData[] = [];
  let d = new Date();
  d.setUTCHours(3);
  d.setUTCMinutes(45);
  d.setUTCSeconds(0);
  let x = Math.round(d.getTime() / 1000);
  for (let i = 0; i <= 10; i++) {
    cdrows.push({
      timestamp: x,
      res1_o: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res1_h: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res1_l: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res1_c: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res1_v: Math.max(5, 1000 - i * 35 + Math.random() * 10),
      res1_oi: Math.floor(Math.random() * (5000000 - 2000000 + i)) + 2000000,
      res1_coi: Math.floor(Math.random() * (5000000 - 2000000 + i)) + 2000000,
      res2_o: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res2_h: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res2_l: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res2_c: Math.max(5, 100 - i * 35 + Math.random() * 10),
      res2_v: Math.max(5, 1000 - i * 35 + Math.random() * 10),
      res2_oi: Math.floor(Math.random() * (5000000 - 2000000 + i)) + 2000000,
      res2_coi: Math.floor(Math.random() * (5000000 - 2000000 + i)) + 2000000,
      pe_ce: Math.floor(Math.random() * (2500000 - 1500000 + i)) + 1500000,
      pe_ce_sma: Math.floor(Math.random() * (2500000 - 1500000 + i)) + 1500000,
    });
    x = x + 60;
  }
  return cdrows;
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get("symbol") ?? "NIFTY";
  const expiry = searchParams.get("expiry") ?? "";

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
      rows: buildDemoChain(24800),
      index: "",
    });
  }

  try {
    const {
      row: rows,
      ocMeta,
      expiryData,
    } = await fetchOptionChain(session.user.id, symbol, expiry);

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
      rows: buildDemoChain(24800),
      ocMeta: null,
      expiryData: [
        { date: "01-09-2026", expiry: "1788257400", expiry_flag: "W" },
        { date: "08-09-2026", expiry: "1788862200", expiry_flag: "W" },
        { date: "15-09-2026", expiry: "1789467000", expiry_flag: "W" },
        { date: "29-09-2026", expiry: "1790676600", expiry_flag: "M" },
      ],
    });
  }
}
