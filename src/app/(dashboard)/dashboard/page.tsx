"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CompairData,
  type ExpiryData,
  type OcMeta,
  type OptionChainRow,
} from "@/lib/broker";
import { AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import OptionChainTable from "@/components/table/option-chain";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Badge } from "@/components/ui/badge";
import OiChangeLineChart from "@/components/charts/oi-change-line-chart";

interface OptionChainResponse {
  source: "live" | "demo";
  note?: string;
  symbol: string;
  expiry: string;
  rows: OptionChainRow[];
  ocMeta: OcMeta;
  expiryData: ExpiryData[];
}

const symbols = [
  { label: "NIFTY-50", value: "NSE:NIFTY50-INDEX" },
  { label: "NIFTYBANK", value: "NSE:NIFTYBANK-INDEX" },
  { label: "SENSEX", value: "BSE:SENSEX-INDEX" },
];

export default function DashboardPage() {
  const [symbol, setSymbol] = useState("NSE:NIFTY50-INDEX");
  const [expiry, setExpiry] = useState("");
  const [data, setData] = useState<OptionChainResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [coidata, setCoidata] = useState<CompairData[] | null>(null);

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
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load option chain",
      );
    } finally {
      setLoading(false);
    }
  }, [symbol, expiry]);

  useEffect(() => {
    load();
    const intervalId = setInterval(load, 60000);

    return () => {
      clearInterval(intervalId);
    };
  }, [load]);

  // useEffect(() => {
  //   const checkTime = () => {
  //     const now = new Date();
  //     const currentSecond = now.getSeconds();

  //     // Chect if are in 10th second
  //     if (currentSecond === 10) {
  //       if (!hasFiredRef.current) {
  //         load();
  //         hasFiredRef.current = true;
  //       }
  //     } else {
  //       hasFiredRef.current = false;
  //     }
  //   };

  //   const intervalId = setInterval(checkTime, 100);

  //   return () => {
  //     clearInterval(intervalId);
  //   };
  // }, []);

  async function handleRowClicked(r: OptionChainRow) {
    try {
      const params = new URLSearchParams({
        ce: r.ceSymbol,
        pe: r.peSymbol,
        ce_poi: r.pePoi.toString(),
        pe_poi: r.pePoi.toString(),
      });
      const res = await fetch(`/api/compair-oi?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load option chain");

      if (json.stat !== "ok") {
        setError(json.note);
        return;
      }
      setCoidata(json.rows);
      setOpen(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load option chain",
      );
    }
  }

  const rows = data?.rows ?? [];
  const totalCeOiChange = rows.reduce((sum, r) => sum + r.ceOiChange, 0);
  const totalPeOiChange = rows.reduce((sum, r) => sum + r.peOiChange, 0);
  const pcrOiChange =
    totalCeOiChange !== 0
      ? (totalPeOiChange / totalCeOiChange).toFixed(2)
      : "-";
  const totalCeOi = rows.reduce((sum, r) => sum + r.ceOi, 0);
  const totalPeOi = rows.reduce((sum, r) => sum + r.peOi, 0);
  const pcrOi = totalCeOi !== 0 ? (totalPeOi / totalCeOi).toFixed(2) : "-";
  return (
    <div className="space-y-2">
      {data?.source === "demo" && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-600/40 bg-yellow-500/10 px-4 py-2.5 text-sm text-yellow-500">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {data.note ??
            "Showing sample data. Add broker credentials in Settings for live OI."}
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center gap-4">
        <Select
          defaultValue={symbol}
          onValueChange={(v) => {
            setExpiry("");
            setSymbol(v);
          }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Symbol" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {symbols.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <div className="flex gap-4 items-center flex-grow">
          <ToggleGroup
            onValueChange={(v) => setExpiry(v)}
            type="single"
            value={expiry}
            // value={expiry !== "" ? expiry : data?.expiryData[0].expiry}
            size="sm"
            variant="outline"
          >
            {data?.expiryData.slice(0, 4).map((d) => (
              <ToggleGroupItem
                key={d.expiry}
                value={d.expiry}
                aria-label={d.date}
              >
                {d.date} <Badge>{d.expiry_flag}</Badge>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Select defaultValue={expiry} onValueChange={(v) => setExpiry(v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="...Expiry" />
            </SelectTrigger>
            <SelectContent>
              {data?.expiryData.slice(4).map((exp) => (
                <SelectItem key={exp.expiry} value={exp.expiry}>
                  {exp.date}
                  <Badge variant="outline" className="ml-4">
                    {exp.expiry_flag}
                  </Badge>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="border rounded-md py-1 px-4">PCR-OI - {pcrOi}</span>
        <span className="border rounded-md py-1 px-4">
          PCR-OIChg - {pcrOiChange}
        </span>
      </div>
      <div>
        {data && data.source === "live" && (
          <OptionChainTable
            data={data?.rows}
            meta={data?.ocMeta}
            handleRowClicked={handleRowClicked}
          />
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        {/* <DialogTrigger>Open</DialogTrigger> */}
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Change In Oi with Time </DialogTitle>
            {/* <DialogDescription>
              This action cannot be undone. This will permanently delete your
              account and remove your data from our servers.
            </DialogDescription> */}
            {coidata && <OiChangeLineChart rows={coidata} />}
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
