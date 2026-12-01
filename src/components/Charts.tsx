"use client";

import React, { useState } from "react";
import { formatCurrency } from "@/lib/format";
import type { CurrencyCode } from "@/lib/types";

export interface TrendPoint {
  label: string;
  amount: number;
}

export interface CategoryBarPoint {
  name: string;
  amount: number;
}

export function SpendingTrendChart({
  data,
  currency,
}: {
  data: TrendPoint[];
  currency: CurrencyCode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 220;
  const padLeft = 58;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => d.amount), 100);
  const yMax = Math.ceil((maxVal * 1.15) / 100) * 100;
  const gridSteps = 4;

  const points = data.map((d, idx) => {
    const x =
      data.length > 1
        ? padLeft + (idx / (data.length - 1)) * chartW
        : padLeft + chartW / 2;
    const y = padTop + chartH - (d.amount / yMax) * chartH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padTop + chartH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : "";

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[220px] overflow-visible"
        role="img"
        aria-label="Spending trend chart"
      >
        <defs>
          <linearGradient id="monoAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal #1A1A1A gridlines */}
        {Array.from({ length: gridSteps + 1 }).map((_, idx) => {
          const val = (yMax / gridSteps) * (gridSteps - idx);
          const y = padTop + (idx / gridSteps) * chartH;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#1A1A1A"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                fill="#A1A1AA"
                fontSize="10"
                className="font-mono-num"
              >
                {formatCurrency(val, currency, true)}
              </text>
            </g>
          );
        })}

        {/* Vertical gradient area fill */}
        {areaPath && <path d={areaPath} fill="url(#monoAreaGrad)" />}

        {/* Pure White stroke */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Active hover guideline */}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padTop}
            x2={activePoint.x}
            y2={padTop + chartH}
            stroke="#262626"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}

        {/* Data points & X labels */}
        {points.map((p, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g key={p.label}>
              <text
                x={p.x}
                y={height - 8}
                textAnchor="middle"
                fill={isHovered ? "#FFFFFF" : "#A1A1AA"}
                fontSize="10"
                className="font-mono-num"
              >
                {p.label}
              </text>
              <circle
                cx={p.x}
                cy={p.y}
                r={isHovered ? 4.5 : 2.5}
                fill={isHovered ? "#FFFFFF" : "#000000"}
                stroke="#FFFFFF"
                strokeWidth="1.75"
              />
              {/* Wide invisible hover column */}
              <rect
                x={p.x - chartW / Math.max(points.length * 2, 2)}
                y={padTop}
                width={chartW / Math.max(points.length, 1)}
                height={chartH + 20}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-2 right-2 px-2.5 py-1.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs"
        >
          <div className="text-[10px] text-[#A1A1AA] font-mono-num">
            {activePoint.label}
          </div>
          <div className="font-semibold text-white font-mono-num">
            {formatCurrency(activePoint.amount, currency)}
          </div>
        </div>
      )}
    </div>
  );
}

export function CategoryBarChart({
  data,
  currency,
}: {
  data: CategoryBarPoint[];
  currency: CurrencyCode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 520;
  const height = 220;
  const padLeft = 56;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const items = data.slice(0, 5);
  const maxVal = Math.max(...items.map((d) => d.amount), 100);
  const yMax = Math.ceil((maxVal * 1.15) / 100) * 100;
  const gridSteps = 4;

  const slotW = items.length > 0 ? chartW / items.length : chartW;
  const barW = Math.min(44, slotW * 0.52);

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[220px] overflow-visible"
        role="img"
        aria-label="Category breakdown bar chart"
      >
        <defs>
          <linearGradient id="monoBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {Array.from({ length: gridSteps + 1 }).map((_, idx) => {
          const val = (yMax / gridSteps) * (gridSteps - idx);
          const y = padTop + (idx / gridSteps) * chartH;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#1A1A1A"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                fill="#A1A1AA"
                fontSize="10"
                className="font-mono-num"
              >
                {formatCurrency(val, currency, true)}
              </text>
            </g>
          );
        })}

        {items.map((d, idx) => {
          const barH = Math.max(4, (d.amount / yMax) * chartH);
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const y = padTop + chartH - barH;
          const isHovered = hoveredIdx === idx;
          const shortName =
            d.name.length > 11 ? `${d.name.slice(0, 10)}…` : d.name;

          return (
            <g
              key={d.name}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={3}
                fill={isHovered ? "#FFFFFF" : "url(#monoBarGrad)"}
                stroke="#FFFFFF"
                strokeWidth={isHovered ? 1.5 : 0.75}
              />
              <text
                x={x + barW / 2}
                y={height - 12}
                textAnchor="middle"
                fill={isHovered ? "#FFFFFF" : "#A1A1AA"}
                fontSize="10"
              >
                {shortName}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && items[hoveredIdx] && (
        <div className="pointer-events-none absolute top-2 right-2 px-2.5 py-1.5 bg-[#000000] border border-[#262626] rounded-[6px] text-xs">
          <div className="text-[10px] text-[#A1A1AA]">
            {items[hoveredIdx].name}
          </div>
          <div className="font-semibold text-white font-mono-num">
            {formatCurrency(items[hoveredIdx].amount, currency)}
          </div>
        </div>
      )}
    </div>
  );
}
