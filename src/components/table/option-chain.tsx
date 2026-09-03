import { OcMeta, OptionChainRow } from "@/lib/broker";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import React, { Fragment, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import OiChangeLineChart from "../charts/oi-change-line-chart";
import { ChevronsDown, ChevronsUp, MinusIcon, XIcon } from "lucide-react";
import Clock from "../clock";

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

function findmax(
  m1: number | null,
  m2: number | null,
  v: number,
): [boolean, boolean, string] {
  const ism1 = m1 === v && v > 0;
  const ism2 = m2 === v && v > 0;
  const diff = m1 ? (ism1 ? "100" : ((v / m1) * 100).toFixed(2)) : "-";
  return [ism1, ism2, diff];
}

export default function OptionChainTableOld({
  data,
  meta,
}: {
  data: OptionChainRow[];
  meta: OcMeta;
}) {
  const [open, setOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<OptionChainRow>();
  const [chartOf, setChartOf] = useState("");

  const historyRef = useRef<OptionChainRow[][]>([]);
  const historSymbol = useRef("");

  function openChart(row: OptionChainRow, cf: string) {
    setSelectedRow(row);
    setChartOf(cf);
    setOpen(true);
  }

  useEffect(() => {
    if (historSymbol.current !== meta.symbol) {
      console.log("new Symbol histroy resets");
      historSymbol.current = meta.symbol;
      historyRef.current = [];
    }

    const updatedHistory = [...historyRef.current, data];

    if (updatedHistory.length > 3) {
      updatedHistory.shift();
    }

    historyRef.current = updatedHistory;
    return () => {};
  }, [data]);
  const history = historyRef.current;

  const lastData: OptionChainRow[] | undefined = history[history.length - 1];
  const secondData: OptionChainRow[] | undefined = history[history.length - 2];
  const thirdData: OptionChainRow[] | undefined = history[history.length - 3];
  // console.log(lastData);
  // console.log(secondData);
  // console.log(thirdData);
  return (
    <div className="overflow-hidden rounded-md border">
      <Table className="text-xs md:text-sm">
        <TableHeader>
          <TableRow className="*:border-r last:*:border-r-0 ">
            <TableHead
              colSpan={5}
              className="text-center h-9 bg-red-500/80 text-white"
            >
              CE
            </TableHead>
            <TableHead className="text-center h-9">
              <Clock />
            </TableHead>
            <TableHead
              colSpan={5}
              className="text-center h-9 bg-green-800/80 text-white"
            >
              PE
            </TableHead>
          </TableRow>
          <TableRow className="*:border-r last:*:border-r-0 *:text-center *:h-8">
            <TableHead className=" bg-red-500/80 text-white">
              IV/Delta
            </TableHead>
            <TableHead className="bg-red-500/80 text-white">Chg OI</TableHead>
            <TableHead className="bg-red-500/80 text-white">OI</TableHead>
            <TableHead className="bg-red-500/80 text-white">Volume</TableHead>
            <TableHead className="bg-red-500/80 text-white">LTP</TableHead>
            <TableHead>PCR: COI/OI</TableHead>
            <TableHead className="bg-green-800/80 text-white">LTP</TableHead>
            <TableHead className="bg-green-800/80 text-white">Volume</TableHead>
            <TableHead className="bg-green-800/80 text-white">OI</TableHead>
            <TableHead className="bg-green-800/80 text-white">Chg OI</TableHead>
            <TableHead className="bg-green-800/80 text-white">
              IV/Delta
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row, index) => {
            const otmCe = row.strike > meta.spot;
            const otmPe = row.strike < meta.spot;
            const isCenter = Math.floor(data.length / 2) === index;

            const [cmxoi, cmxoi2, coid] = findmax(
              meta.maxCeOi_1,
              meta.maxCeOi_2,
              row.ceOi,
            );
            const [cmxcoi, cmxcoi2, ccoid] = findmax(
              meta.maxCeCoi_1,
              meta.maxCeCoi_2,
              row.ceOiChange,
            );
            const [cmxvol, cmxvol2, cvold] = findmax(
              meta.maxCeVol_1,
              meta.maxCeVol_2,
              row.ceVolume,
            );
            const [pmxoi, pmxoi2, poid] = findmax(
              meta.maxPeOi_1,
              meta.maxPeOi_2,
              row.peOi,
            );
            const [pmxcoi, pmxcoi2, pcoid] = findmax(
              meta.maxPeCoi_1,
              meta.maxPeCoi_2,
              row.peOiChange,
            );
            const [pmxvol, pmxvol2, pvold] = findmax(
              meta.maxPeVol_1,
              meta.maxPeVol_2,
              row.peVolume,
            );

            const lrow = lastData?.find((e) => e.strike === row.strike);
            const srow = secondData?.find((e) => e.strike === row.strike);
            const trow = thirdData?.find((e) => e.strike === row.strike);
            return (
              <Fragment key={row.strike}>
                {isCenter && meta.spot >= row.strike && (
                  <TableRow>
                    <TableCell
                      className="p-1 text-sm md:text-lg text-center"
                      colSpan={11}
                    >
                      <span>
                        F(ch) : {meta.fp} ({meta.fpch})
                      </span>
                      <span
                        className={cn(
                          "ml-2 px-2 bg-red-800 rounded-lg",
                          meta.spch >= 0 && "bg-teal-800",
                        )}
                      >
                        {meta.symbol}(ch) : {meta.spot} ({meta.spch.toFixed(2)})
                      </span>
                    </TableCell>
                  </TableRow>
                )}
                <TableRow>
                  <TableCell className={cn("p-2", otmCe && "bg-slate-900/80")}>
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">
                        {row.ceGreeks.iv}
                      </span>
                      <span>{row.ceGreeks.delta}</span>
                    </div>
                  </TableCell>
                  <TableCell
                    onClick={() => {
                      openChart(row, "COI");
                    }}
                    title="Open COI Chart"
                    className={cn(
                      "p-2 relative cursor-pointer",
                      otmCe && "bg-slate-900/80",
                      cmxcoi &&
                        "bg-yellow-500/10 text-red-600 border border-red-500/20 font-bold dark:bg-red-500/80 dark:text-white",
                      cmxcoi2 &&
                        "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{ccoid} %</span>
                      <span>{formatIndianNumber(row.ceOiChange)}</span>
                    </div>
                    <ThreeMinChange
                      opt="CE"
                      row={row}
                      last={lrow}
                      slast={srow}
                      tlast={trow}
                    />
                  </TableCell>
                  <TableCell
                    onClick={() => {
                      openChart(row, "OI");
                    }}
                    title="Open OI Chart"
                    className={cn(
                      "p-2 cursor-pointer",
                      otmCe && "bg-slate-900/80",
                      cmxoi &&
                        "bg-yellow-500/10 text-red-600 border border-red-500/20 font-bold dark:bg-red-500/80 dark:text-white",
                      cmxoi2 &&
                        "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{coid} %</span>
                      <span>{formatIndianNumber(row.ceOi)}</span>
                    </div>
                  </TableCell>
                  <TableCell
                    className={cn(
                      "p-2",
                      otmCe && "bg-slate-900/80",
                      cmxvol &&
                        "bg-yellow-500/10 text-red-600 border border-red-500/20 font-bold dark:bg-red-500/80 dark:text-white",
                      cmxvol2 &&
                        "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{cvold} %</span>
                      <span>{formatIndianNumber(row.ceVolume)}</span>
                    </div>
                  </TableCell>
                  <TableCell className={cn("p-2", otmCe && "bg-slate-900/80")}>
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">
                        {row.ceLtp.toFixed(2)}
                      </span>
                      <span
                        className={cn(
                          "text-red-500",
                          row.ceLtpch >= 0 && "text-teal-500",
                        )}
                      >
                        {row.ceLtpch.toFixed(2)}(
                        {(otmCe
                          ? row.ceLtp
                          : row.ceLtp - (meta.spot - row.strike)
                        ).toFixed(0)}
                        )
                      </span>
                    </div>
                  </TableCell>
                  <TableCell
                    className="p-2 bg-gray-800/80 cursor-pointer"
                    title="Open Price VWAP Chart"
                    onClick={() => {
                      openChart(row, "VWAP");
                    }}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{row.strike}</span>
                      <span>
                        {(row.peOiChange / row.ceOiChange).toFixed(2)}/
                        {(row.peOi / row.ceOi).toFixed(2)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className={cn("p-2", otmPe && "bg-slate-900/80")}>
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">
                        {row.peLtp.toFixed(2)}
                      </span>
                      <span
                        className={cn(
                          "text-red-500",
                          row.peLtpch >= 0 && "text-teal-500",
                        )}
                      >
                        {row.peLtpch.toFixed(2)}(
                        {(otmPe
                          ? row.peLtp
                          : row.peLtp - (row.strike - meta.spot)
                        ).toFixed(0)}
                        )
                      </span>
                    </div>
                  </TableCell>

                  <TableCell
                    className={cn(
                      "p-2",
                      otmPe && "bg-slate-900/80",
                      pmxvol &&
                        "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold dark:bg-emerald-500/20 dark:text-emerald-400",
                      pmxvol2 &&
                        "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{pvold} %</span>
                      <span>{formatIndianNumber(row.peVolume)}</span>
                    </div>
                  </TableCell>
                  <TableCell
                    onClick={() => {
                      openChart(row, "OI");
                    }}
                    title="Open OI Chart"
                    className={cn(
                      "p-2 cursor-pointer",
                      otmPe && "bg-slate-900/80",
                      pmxoi &&
                        "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold dark:bg-emerald-500/20 dark:text-emerald-400",
                      pmxoi2 &&
                        "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{poid} %</span>
                      <span>{formatIndianNumber(row.peOi)}</span>
                    </div>
                  </TableCell>
                  <TableCell
                    onClick={() => {
                      openChart(row, "COI");
                    }}
                    title="Open COI Chart"
                    className={cn(
                      "p-2 relative cursor-pointer",
                      otmPe && "bg-slate-900/80",
                      pmxcoi &&
                        "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 font-bold dark:bg-emerald-500/20 dark:text-emerald-400",
                      pmxcoi2 &&
                        "bg-yellow-300/10 text-yellow-400 border border-yellow-300/20 font-bold dark:bg-yellow-400/50 dark:text-white",
                    )}
                  >
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">{pcoid} %</span>
                      <span>{formatIndianNumber(row.peOiChange)}</span>
                    </div>
                    <ThreeMinChange
                      opt="PE"
                      row={row}
                      last={lrow}
                      slast={srow}
                      tlast={trow}
                    />
                  </TableCell>
                  <TableCell className={cn("p-2", otmPe && "bg-slate-900/80")}>
                    <div className="flex flex-col items-center">
                      <span className="text-sm md:text-lg">
                        {row.peGreeks.iv}
                      </span>
                      <span>{row.peGreeks.delta}</span>
                    </div>
                  </TableCell>
                </TableRow>
                {isCenter && meta.spot < row.strike && (
                  <TableRow>
                    <TableCell
                      className="p-1 text-sm md:text-lg text-center"
                      colSpan={11}
                    >
                      <span>
                        F(ch) : {meta.fp} ({meta.fpch})
                      </span>
                      <span
                        className={cn(
                          "ml-2 px-2 bg-red-800 rounded-lg",
                          meta.spch >= 0 && "bg-teal-800",
                        )}
                      >
                        {meta.symbol}(ch) : {meta.spot} ({meta.spch.toFixed(2)})
                      </span>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
        </TableBody>
      </Table>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Chart of {chartOf} </DialogTitle>
          </DialogHeader>
          <OiChangeLineChart ocrow={selectedRow!} chartof={chartOf} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ThreeMinChange({
  opt,
  row,
  last,
  slast,
  tlast,
}: {
  opt: string;
  row: OptionChainRow;
  last: OptionChainRow | undefined;
  slast: OptionChainRow | undefined;
  tlast: OptionChainRow | undefined;
}) {
  const ccoi = opt === "CE" ? row.ceOiChange : row.peOiChange;
  const lcoi = opt === "CE" ? last?.ceOiChange : last?.peOiChange;
  const scoi = opt === "CE" ? slast?.ceOiChange : slast?.peOiChange;
  const tcoi = opt === "CE" ? tlast?.ceOiChange : tlast?.peOiChange;
  return (
    <div className="absolute bottom-0 right-0 pr-2">
      {lcoi ? (
        ccoi > lcoi ? (
          <ChevronsUp className="size-4 border border-green-500 rounded" />
        ) : ccoi < lcoi ? (
          <ChevronsDown className="size-4 border border-red-500 rounded" />
        ) : (
          <MinusIcon className="size-4 border border-yellow-500/50 rounded" />
        )
      ) : (
        <XIcon className="size-4" />
      )}
      {scoi && lcoi ? (
        lcoi > scoi ? (
          <ChevronsUp className="size-4 border border-green-500 rounded" />
        ) : lcoi < scoi ? (
          <ChevronsDown className="size-4 border border-red-500 rounded" />
        ) : (
          <MinusIcon className="size-4 border border-yellow-500/50 rounded" />
        )
      ) : (
        <XIcon className="size-4" />
      )}
      {tcoi && scoi ? (
        scoi > tcoi ? (
          <ChevronsUp className="size-4 border border-green-500 rounded" />
        ) : scoi < tcoi ? (
          <ChevronsDown className="size-4 border border-red-500 rounded" />
        ) : (
          <MinusIcon className="size-4 border border-yellow-500/50 rounded" />
        )
      ) : (
        <XIcon className="size-4" />
      )}
      {/* <ChevronsUp className="size-4 border border-green-500 rounded" />
      <MinusIcon className="size-4" />
      <XIcon className="size-4" />
      <ChevronsDown className="size-4" /> */}
    </div>
  );
}
