"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import OiChangeBarChart from "@/components/charts/oi-change-bar-chart";
import OiChangeLineChart from "@/components/charts/oi-change-line-chart";
import type { CompairData, OptionChainRow } from "@/lib/broker";
import { AlertTriangle } from "lucide-react";
import { format } from "date-fns";

interface OptionChainResponse {
  source: "live" | "demo";
  note?: string;
  symbol: string;
  expiry: string;
  rows: OptionChainRow[];
  cdrows: CompairData[];
  index: any;
}

interface Singnal {
  side: "CE" | "PE";
  timestamp: number;
  text: string;
  spot: number;
}

export default function DashboardPage() {
  const [symbol, setSymbol] = useState("NSE:NIFTY50-INDEX");
  const [expiry, setExpiry] = useState("");
  const [data, setData] = useState<OptionChainResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signal, setSignal] = useState<Singnal[]>([]);

  const hasFiredRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        symbol,
        ...(expiry ? { expiry } : {}),
      });
      const res = await fetch(`/api/option-chain?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load option chain");

      setData(json);
      if (json.source === "demo") return;
      const lc: CompairData = json.cdrows[json.cdrows.length - 2];
      const pc: CompairData = json.cdrows[json.cdrows.length - 3];
      if (lc.pe_ce_sma === null || pc.pe_ce_sma === null) return;

      // CE Setup
      if (
        lc.res2_o < lc.res2_c &&
        lc.res2_v > pc.res2_v &&
        lc.pe_ce_sma > pc.pe_ce_sma
      ) {
        setSignal((prev) => [
          {
            side: "CE",
            timestamp: lc.timestamp * 1000,
            text: "",
            spot: json.index.ltp,
          },
          ...prev,
        ]);
      }

      // PE Setup
      if (
        lc.res1_o < lc.res1_c &&
        lc.res1_v > pc.res1_v &&
        lc.pe_ce_sma < pc.pe_ce_sma
      ) {
        setSignal((prev) => [
          {
            side: "PE",
            timestamp: lc.timestamp * 1000,
            text: "",
            spot: json.index.ltp,
          },
          ...prev,
        ]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load option chain",
      );
    } finally {
      setLoading(false);
    }
  }, [symbol, expiry]);

  // useEffect(() => {
  //   load();
  // }, [load]);

  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      const currentSecond = now.getSeconds();

      // Chect if are in 10th second
      if (currentSecond === 10) {
        if (!hasFiredRef.current) {
          load();
          hasFiredRef.current = true;
        }
      } else {
        hasFiredRef.current = false;
      }
    };

    const intervalId = setInterval(checkTime, 100);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  const rows = data?.rows ?? [];
  const totalCeOiChange = rows.reduce((sum, r) => sum + r.ceOiChange, 0);
  const totalPeOiChange = rows.reduce((sum, r) => sum + r.peOiChange, 0);
  const pcrOiChange =
    totalCeOiChange !== 0
      ? (totalPeOiChange / totalCeOiChange).toFixed(2)
      : "-";

  return (
    <div className="space-y-6">
      {data?.source === "demo" && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-600/40 bg-yellow-500/10 px-4 py-2.5 text-sm text-yellow-500">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {data.note ??
            "Showing sample data. Add broker credentials in Settings for live OI."}
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Net CE OI Change"
          value={totalCeOiChange}
          accent="ce"
        />
        <SummaryCard
          label="Net PE OI Change"
          value={totalPeOiChange}
          accent="pe"
        />
        <SummaryCard
          label="PE/CE OI-Change Ratio"
          value={pcrOiChange}
          isRatio
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="sm:col-span-2">
          <CardHeader>
            <CardTitle>CE vs PE OI Change Trend</CardTitle>
            <CardDescription>
              Line comparison across strikes to spot writing/unwinding zones
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data?.cdrows && data.cdrows.length > 0 ? (
              <OiChangeLineChart rows={data.cdrows} />
            ) : (
              <ChartSkeleton loading={loading} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change in OI by Strike</CardTitle>
            <CardDescription>
              Bar comparison of CE vs PE open-interest change per strike
            </CardDescription>
          </CardHeader>
          <CardContent>
            {rows.length > 0 ? (
              <OiChangeBarChart rows={rows} />
            ) : (
              <ChartSkeleton loading={loading} />
            )}
          </CardContent>
        </Card>
      </div>

      {signal.length > 0 &&
        signal.map((s, i) => (
          <div
            key={s.timestamp}
            className={`flex items-center gap-2 rounded-md border px-4 py-2.5 text-sm ${i === 0 ? "border-yellow-600/40 bg-yellow-500/10 text-yellow-500" : s.side === "PE" ? "border-red-600/40 bg-red-500/10 text-red-500" : "border-green-600/40 bg-green-500/10 text-green-500"} `}
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {`Buy ${s.side} - at high of - ${new Date(s.timestamp).toLocaleTimeString()} - :: Spot Price - ${s.spot}`}
          </div>
        ))}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  accent,
  isRatio,
}: {
  label: string;
  value: number | string;
  accent?: "ce" | "pe";
  isRatio?: boolean;
}) {
  const numeric = typeof value === "number";
  const colorClass =
    accent === "ce"
      ? "text-ce"
      : accent === "pe"
        ? "text-pe"
        : "text-foreground";
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className={`mt-1 text-2xl font-semibold tabular-nums ${colorClass}`}>
          {numeric
            ? Math.round(value as number).toLocaleString("en-IN")
            : value}
          {isRatio ? "" : ""}
        </p>
      </CardContent>
    </Card>
  );
}

function ChartSkeleton({ loading }: { loading: boolean }) {
  return (
    <div className="flex h-80 w-full items-center justify-center text-sm text-muted-foreground">
      {loading ? "Loading option chain..." : "No data available"}
    </div>
  );
}
