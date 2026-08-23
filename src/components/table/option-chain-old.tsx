"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";
import { DataTableFeatures } from "../ui/data-table-features";
import { OcMeta, OptionChainRow } from "@/lib/broker";
import { cn } from "@/lib/utils";

export function formatIndianNumber(num: number): string {
  if (Math.abs(num) >= 10000000) {
    return (num / 10000000).toFixed(2) + " Cr";
  } else if (Math.abs(num) >= 100000) {
    return (num / 100000).toFixed(2) + " L";
  } else if (Math.abs(num) >= 1000) {
    return (num / 1000).toFixed(2) + " K";
  }

  return num.toFixed(2); // toString();
}

const columnHelper = createColumnHelper<DataTableFeatures, OptionChainRow>();

export const columns = columnHelper.columns([
  columnHelper.group({
    header: "CE",
    columns: columnHelper.columns([
      columnHelper.accessor("ceGreeks", {
        header: "IV/Delta",
        cell: ({ row, table }) => {
          const iv = row.original.ceGreeks.iv;
          const delta = row.original.ceGreeks.delta;
          const meta = table.options.meta as {
            spot: number;
          };
          const isOtm = meta.spot < row.original.strike;
          return (
            <div
              className={cn(
                "flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
              )}
            >
              <span className="text-lg">{iv}</span>
              <span>{delta}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("ceOiChange", {
        header: "OI Chg",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("ceOiChange"));

          // Grab computed max from meta wrapper safely
          const meta = table.options.meta as {
            maxCeCoi_1?: number;
            maxCeCoi_2?: number;
            spot: number;
          };
          const isMax = value === meta?.maxCeCoi_1 && value > 0;
          const isSMax = value === meta?.maxCeCoi_2 && value > 0;
          const isOtm = meta.spot < row.original.strike;
          const diff = meta.maxCeCoi_1
            ? isMax
              ? 100.0
              : ((value / meta?.maxCeCoi_1) * 100).toFixed(2)
            : "_";

          return (
            <div
              className={cn(
                "font-medium transition-all flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
                isMax &&
                  "bg-yellow-500/10 text-red-600 border border-red-500/20 font-bold dark:bg-red-500/80 dark:text-white",
                isSMax &&
                  "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
              )}
            >
              <span className="text-lg">{diff} %</span>
              <span>{formatIndianNumber(value)}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("ceOi", {
        // header: () => <div className="">CE OI</div>,
        header: "OI",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("ceOi"));

          // Grab computed max from meta wrapper safely
          const meta = table.options.meta as {
            maxCeOi_1?: number;
            maxCeOi_2?: number;
            spot: number;
          };
          const isMax = value === meta?.maxCeOi_1 && value > 0;
          const isSMax = value === meta?.maxCeOi_2 && value > 0;
          const isOtm = meta.spot < row.original.strike;
          const diff = meta.maxCeOi_1
            ? isMax
              ? 100.0
              : ((value / meta?.maxCeOi_1) * 100).toFixed(2)
            : "_";

          return (
            <div
              className={cn(
                "font-medium transition-all flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
                isMax &&
                  "bg-yellow-500/10 text-red-600 border border-red-500/20 font-bold dark:bg-red-500/80 dark:text-white",
                isSMax &&
                  "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
              )}
            >
              <span className="text-lg">{diff} %</span>
              <span>{formatIndianNumber(value)}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("ceVolume", {
        header: "Volume",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("ceVolume"));

          // Grab computed max from meta wrapper safely
          const meta = table.options.meta as {
            maxCeVol_1?: number;
            maxCeVol_2?: number;
            spot: number;
          };
          const isMax = value === meta?.maxCeVol_1 && value > 0;
          const isSMax = value === meta?.maxCeVol_2 && value > 0;
          const isOtm = meta.spot < row.original.strike;
          const diff = meta.maxCeVol_1
            ? isMax
              ? 100.0
              : ((value / meta?.maxCeVol_1) * 100).toFixed(2)
            : "_";
          return (
            <div
              className={cn(
                "font-medium transition-all flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
                isMax &&
                  "bg-yellow-500/10 text-red-600 border border-red-500/20 font-bold dark:bg-red-500/80 dark:text-white",
                isSMax &&
                  "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
              )}
            >
              <span className="text-lg">{diff} %</span>
              <span>{formatIndianNumber(value)}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("ceLtp", {
        header: "LTP/chg(TV)",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("ceLtp"));
          const chvalue = row.original.ceLtpch;
          const meta = table.options.meta as { spot: number };
          const isOtm = meta.spot < row.original.strike;
          const tv = isOtm ? value : value - (meta.spot - row.original.strike);
          return (
            <div
              className={cn(
                "flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
              )}
            >
              <span className="text-lg">{formatIndianNumber(value)}</span>
              <span>
                {formatIndianNumber(chvalue)}({tv.toFixed(0)})
              </span>
            </div>
          );
        },
      }),
    ]),
  }),
  columnHelper.group({
    header: "STRIKE",
    columns: columnHelper.columns([
      columnHelper.accessor("strike", {
        header: "PCR: COI/OI",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("strike"));
          const ceoi = row.original.ceOi;
          const peoi = row.original.peOi;
          const cecoi = row.original.ceOiChange;
          const pecoi = row.original.peOiChange;

          return (
            <div className="flex flex-col items-center p-2 bg-gray-800">
              <span className="text-lg">{value}</span>
              <span>
                {(pecoi / cecoi).toFixed(2)}/{(peoi / ceoi).toFixed(2)}
              </span>
            </div>
          );
        },
      }),
    ]),
  }),
  columnHelper.group({
    header: "PE",
    columns: columnHelper.columns([
      columnHelper.accessor("peLtp", {
        header: "PE LTP",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("peLtp"));
          const chvalue = row.original.peLtpch;
          const meta = table.options.meta as { spot: number };
          const isOtm = meta.spot > row.original.strike;
          const tv = isOtm ? value : value - (row.original.strike - meta.spot);
          return (
            <div
              className={cn(
                "flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
              )}
            >
              <span className="text-lg">{formatIndianNumber(value)}</span>
              <span>
                {formatIndianNumber(chvalue)}({tv.toFixed(0)})
              </span>
            </div>
          );
        },
      }),
      columnHelper.accessor("peVolume", {
        header: "CE Volume",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("peVolume"));

          // Grab computed max from meta wrapper safely
          const meta = table.options.meta as {
            maxPeVol_1?: number;
            maxPeVol_2?: number;
            spot: number;
          };
          const isMax = value === meta?.maxPeVol_1 && value > 0;
          const isSMax = value === meta?.maxPeVol_2 && value > 0;
          const isOtm = meta.spot > row.original.strike;
          const diff = meta.maxPeVol_1
            ? isMax
              ? 100.0
              : ((value / meta?.maxPeVol_1) * 100).toFixed(2)
            : "_";
          return (
            <div
              className={cn(
                "font-medium transition-all flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
                isMax &&
                  "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold dark:bg-emerald-500/20 dark:text-emerald-400",
                isSMax &&
                  "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
              )}
            >
              <span className="text-lg">{diff} %</span>
              <span>{formatIndianNumber(value)}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("peOi", {
        header: "PE OI",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("peOi"));

          // Grab computed max from meta wrapper safely
          const meta = table.options.meta as {
            maxPeOi_1?: number;
            spot: number;
            maxPeOi_2?: number;
          };
          const isMax = value === meta?.maxPeOi_1 && value > 0;
          const isSMax = value === meta?.maxPeOi_2 && value > 0;
          const isOtm = meta.spot > row.original.strike;
          const diff = meta.maxPeOi_1
            ? isMax
              ? 100.0
              : ((value / meta?.maxPeOi_1) * 100).toFixed(2)
            : "_";

          return (
            <div
              className={cn(
                "font-medium transition-all flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
                isMax &&
                  "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold dark:bg-emerald-500/20 dark:text-emerald-400",
                isSMax &&
                  "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
              )}
            >
              <span className="text-lg">{diff} %</span>
              <span>{formatIndianNumber(value)}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("peOiChange", {
        header: "PE OI Chg",
        cell: ({ row, table }) => {
          const value = parseFloat(row.getValue("peOiChange"));

          // Grab computed max from meta wrapper safely
          const meta = table.options.meta as {
            maxPeCoi_1?: number;
            maxPeCoi_2?: number;
            spot: number;
          };
          const isMax = value === meta?.maxPeCoi_1 && value > 0;
          const isSMax = value === meta?.maxPeCoi_2 && value > 0;
          const isOtm = meta.spot > row.original.strike;
          const diff = meta.maxPeCoi_1
            ? isMax
              ? 100.0
              : ((value / meta?.maxPeCoi_1) * 100).toFixed(2)
            : "_";

          return (
            <div
              className={cn(
                "font-medium transition-all flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
                isMax &&
                  "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold dark:bg-emerald-500/20 dark:text-emerald-400",
                isSMax &&
                  "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
              )}
            >
              <span className="text-lg">{diff} %</span>
              <span>{formatIndianNumber(value)}</span>
            </div>
          );
        },
      }),
      columnHelper.accessor("peGreeks", {
        header: "IV/Delta",
        cell: ({ row, table }) => {
          const iv = row.original.peGreeks.iv;
          const delta = row.original.peGreeks.delta;
          const meta = table.options.meta as { spot: number };
          const isOtm = meta.spot > row.original.strike;
          return (
            <div
              className={cn(
                "flex flex-col items-center p-2",
                isOtm && "bg-slate-900/80",
              )}
            >
              <span className="text-lg">{iv}</span>
              <span>{delta}</span>
            </div>
          );
        },
      }),
    ]),
  }),
]);

export default function OptionChainTableOld({
  data,
  meta,
  handleRowClicked,
}: {
  data: OptionChainRow[];
  meta: OcMeta;
  handleRowClicked: (r: any) => void;
}) {
  return (
    <div className="px-2">
      <DataTable
        columns={columns}
        data={data}
        meta={meta}
        handleRowClicked={handleRowClicked}
      />
    </div>
  );
}
