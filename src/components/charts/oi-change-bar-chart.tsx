"use client";

import "@/lib/chart-setup";
import { Bar } from "react-chartjs-2";
import type { OptionChainRow } from "@/lib/broker";

export default function OiChangeBarChart({ rows }: { rows: OptionChainRow[] }) {
  const labels = rows.map((r) => r.strike.toString());

  const data = {
    labels,
    datasets: [
      {
        label: "CE OI Change",
        data: rows.map((r) => r.ceOiChange),
        backgroundColor: "hsl(0 72% 51% / 0.75)",
        borderRadius: 3,
        maxBarThickness: 22,
      },
      {
        label: "PE OI Change",
        data: rows.map((r) => r.peOiChange),
        backgroundColor: "hsl(158 64% 52% / 0.75)",
        borderRadius: 3,
        maxBarThickness: 22,
      },
    ],
  };

  const options = {
    indexAxis: "y" as const,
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
          label: function (context: any) {
            const value = context.raw as number;
            const inLakhs = value / 100000;
            return `${context.dataset.label}: ${inLakhs.toLocaleString("en-IN", { minimumFractionDigits: 2 })} L`;
          },
        },
      },
    },
    scales: {
      x: {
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
      y: {
        title: {
          display: true,
          text: "Strike Price",
          color: "hsl(240 5% 65%)",
        },
        ticks: { color: "hsl(240 5% 65%)" },
        grid: { color: "hsl(240 4% 16%)" },
      },
    },
  };

  return (
    <div className="h-80 w-full">
      <Bar data={data} options={options} />
    </div>
  );
}
