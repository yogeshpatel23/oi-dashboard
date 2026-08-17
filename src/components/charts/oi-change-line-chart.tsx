"use client";

import "@/lib/chart-setup";
import { Line } from "react-chartjs-2";
import "chartjs-adapter-date-fns";
import { ChartData, ChartOptions } from "chart.js";
import { CompairData } from "@/lib/broker";
import { AlertTriangle } from "lucide-react";

export default function OiChangeLineChart({ rows }: { rows: CompairData[] }) {
  const labels = rows.map((r) => new Date(r.timestamp * 1000));

  const data: ChartData<"line"> = {
    labels,
    datasets: [
      {
        label: "CE OI Change",
        data: rows.map((r) => r.res1_coi ?? 0),
        borderColor: "hsl(0 72% 25%)",
        backgroundColor: "hsl(158 64% 52% / 0.15)",
        pointBackgroundColor: "hsl(0 72% 51%)",
        pointRadius: 0,
        pointHoverRadius: 4,
        tension: 0.3,
        // fill: true,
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
        // fill: true,
      },
      {
        label: "PE-CE SMA",
        data: rows.map((r) => r.pe_ce_sma ?? 0),
        borderColor: "hsl(240 5% 65%)",
        segment: {
          borderColor: (ctx) => {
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
    ],
  };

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
        callbacks: {
          label: function (context) {
            const value = context.raw as number;
            const inLakhs = value / 100000;
            return `${context.dataset.label}: ${inLakhs.toLocaleString("en-IN", { minimumFractionDigits: 2 })} L`;
          },
        },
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
          text: "Change in OI",
          color: "hsl(240 5% 65%)",
        },
        ticks: {
          callback: function (value: any) {
            return value / 100000 + "L";
          },
          color: "hsl(240 5% 65%)",
        },
        grid: { color: "hsl(240 4% 16%)" },
      },
      y1: {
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
      },
    },
  };

  if (rows.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-yellow-600/40 bg-yellow-500/10 px-4 py-2.5 text-sm text-yellow-500">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        Data not available...
      </div>
    );
  }

  return (
    <div className="h-96 w-full">
      <Line data={data} options={options} />
    </div>
  );
}
