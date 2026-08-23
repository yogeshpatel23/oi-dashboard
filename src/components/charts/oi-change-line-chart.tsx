"use client";

import "@/lib/chart-setup";
import { Line } from "react-chartjs-2";
import "chartjs-adapter-date-fns";
import { ChartData, ChartOptions } from "chart.js";
import { CompairData, OptionChainRow } from "@/lib/broker";
import { AlertTriangle, Hourglass } from "lucide-react";
import { memo, useCallback, useEffect, useState } from "react";

const options: ChartOptions<"line"> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index" as const, intersect: false },
  plugins: {
    legend: {
      position: "top" as const,
      labels: { color: "hsl(0 0% 85%)", usePointStyle: true, boxHeight: 8 },
    },
    tooltip: {
      backgroundColor: "hsl(240 6% 12%)",
      borderColor: "hsl(240 4% 22%)",
      borderWidth: 1,
      titleColor: "hsl(0 0% 95%)",
      bodyColor: "hsl(0 0% 80%)",
      padding: 10,
    },
  },
  scales: {
    x: {
      type: "time" as const,
      time: {
        unit: "hour",
        displayFormats: {
          hour: "HH:mm",
          minute: "HH:mm",
        },
        tooltipFormat: "MMM d, HH:mm",
      },
      title: {
        display: true,
        text: "Time",
        color: "hsl(240 5% 65%)",
      },
      ticks: { color: "hsl(240 5% 65%)" },
      grid: { color: "hsl(240 4% 16%)" },
    },
    y: {
      title: {
        display: true,
        text: "Price",
        color: "hsl(240 5% 65%)",
      },
      ticks: {
        color: "hsl(240 5% 65%)",
      },
      grid: { color: "hsl(240 4% 16%)" },
    },
  },
};

const OiChangeLineChart = ({
  ocrow,
  chartof,
}: {
  ocrow: OptionChainRow;
  chartof: string;
}) => {
  const [data, setData] = useState<ChartData<"line">>({
    labels: [],
    datasets: [],
  });

  if (chartof === "COI") {
    options.plugins!.tooltip!.callbacks = {
      label: function (context) {
        const value = context.raw as number;
        const inLakhs = value / 100000;
        return `${context.dataset.label}: ${inLakhs.toLocaleString("en-IN", { minimumFractionDigits: 2 })} L`;
      },
    };
    options.scales!.y!.title!.text = "Change In Open Interest";
    options.scales!.y!.ticks! = {
      callback: (v: any) => {
        return v / 100000 + "L";
      },
      color: "hsl(240 5% 65%)",
    };

    options.scales!.y1 = {
      position: "right" as const,
      title: {
        display: true,
        text: "PE-CE SMA",
        color: "hsl(240 5% 65%)",
      },
      ticks: {
        callback: function (value: any) {
          return value / 100000 + "L";
        },
        color: "hsl(240 5% 65%)",
      },
      grid: { drawOnChartArea: false, color: "hsl(240 4% 16%)" },
    };
  }
  if (chartof === "OI") {
    options.plugins!.tooltip!.callbacks = {
      label: function (context) {
        const value = context.raw as number;
        const inLakhs = value / 100000;
        return `${context.dataset.label}: ${inLakhs.toLocaleString("en-IN", { minimumFractionDigits: 2 })} L`;
      },
    };
    options.scales!.y!.title!.text = "Open Interest";
    options.scales!.y!.ticks! = {
      callback: (v: any) => {
        return v / 100000 + "L";
      },
      color: "hsl(240 5% 65%)",
    };
    delete options.scales!.y1;
  }
  if (chartof === "VWAP") {
    options.scales!.y!.title!.text = "Price";
    delete options.scales!.y1;
  }

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        ce: ocrow.ceSymbol,
        pe: ocrow.peSymbol,
        ce_poi: ocrow.cePoi.toString(),
        pe_poi: ocrow.pePoi.toString(),
      });
      const res = await fetch(`/api/compair-oi?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to load option chain");

      if (json.stat !== "ok") {
        setError(json.note);
        return;
      }
      const rows: CompairData[] = json.rows;

      const labels = rows.map((r) => new Date(r.timestamp * 1000));
      const datasets = [];
      if (chartof === "COI") {
        datasets.push(
          {
            label: "CE OI Change",
            data: rows.map((r) => r.res1_coi ?? 0),
            borderColor: "hsl(0 72% 25%)",
            backgroundColor: "hsl(158 64% 52% / 0.15)",
            pointBackgroundColor: "hsl(0 72% 51%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
          },
          {
            label: "PE OI Change",
            data: rows.map((r) => r.res2_coi ?? 0),
            borderColor: "hsl(158 64% 25%)",
            backgroundColor: "hsl(0 72% 51% / 0.15)",
            pointBackgroundColor: "hsl(158 64% 52%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
          },
          {
            label: "PE-CE SMA",
            data: rows.map((r) => r.pe_ce_sma ?? 0),
            borderColor: "hsl(240 5% 65%)",
            segment: {
              borderColor: (ctx: any) => {
                if (ctx.p0 && ctx.p1 && ctx.p0.parsed.y && ctx.p1.parsed.y) {
                  const prevVal = ctx.p0.parsed.y;
                  const currentVal = ctx.p1.parsed.y;

                  return currentVal >= prevVal
                    ? `hsl(158 64% 52%)`
                    : "hsl(0 72% 51%)";
                }
                return undefined;
              },
            },
            backgroundColor: "hsl(240 5% 65% / 0.15)",
            pointBackgroundColor: "hsl(240 5% 65%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
            yAxisID: "y1",
          },
        );
      }

      if (chartof === "OI") {
        datasets.push(
          {
            label: "CE OI",
            data: rows.map((r) => r.res1_oi ?? 0),
            borderColor: "hsl(0 72% 25%)",
            backgroundColor: "hsl(158 64% 52% / 0.15)",
            pointBackgroundColor: "hsl(0 72% 51%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
            // fill: true,
          },
          {
            label: "PE OI",
            data: rows.map((r) => r.res2_oi ?? 0),
            borderColor: "hsl(158 64% 25%)",
            backgroundColor: "hsl(0 72% 51% / 0.15)",
            pointBackgroundColor: "hsl(158 64% 52%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
            // fill: true,
          },
        );
      }

      if (chartof === "VWAP") {
        datasets.push(
          {
            label: "Vwap",
            data: rows.map((r) => r.res1_vwap + r.res2_vwap),
            borderColor: "hsl(0 72% 25%)",
            backgroundColor: "hsl(158 64% 52% / 0.15)",
            pointBackgroundColor: "hsl(0 72% 51%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
          },
          {
            label: "Price",
            data: rows.map((r) => r.res2_c + r.res1_c),
            borderColor: "hsl(158 64% 25%)",
            backgroundColor: "hsl(0 72% 51% / 0.15)",
            pointBackgroundColor: "hsl(158 64% 52%)",
            pointRadius: 0,
            pointHoverRadius: 4,
            tension: 0.3,
          },
        );
      }
      setData({ labels, datasets });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load option chain",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => {
      clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-yellow-600/40 bg-yellow-500/10 px-4 py-2.5 text-sm text-yellow-500">
        <Hourglass className="h-4 w-4 shrink-0 animate-pause-rotate" />
        Loading Data
      </div>
    );
  }
  if (data?.datasets.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-yellow-600/40 bg-yellow-500/10 px-4 py-2.5 text-sm text-yellow-500">
        <AlertTriangle className="h-4 w-4 shrink-0 " />
        Data not available...
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-yellow-600/40 bg-yellow-500/10 px-4 py-2.5 text-sm text-yellow-500">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        {error}
      </div>
    );
  }

  return (
    <div className="h-96 w-full">
      <Line data={data} options={options} />
    </div>
  );
};

export default memo(OiChangeLineChart);
