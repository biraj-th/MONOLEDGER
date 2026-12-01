"use client";

import React from "react";

export type DotVariant = "green" | "red" | "yellow" | "white";

export function StatusDot({
  variant,
  className = "",
}: {
  variant: DotVariant;
  className?: string;
}) {
  const color =
    variant === "green"
      ? "bg-[#22C55E]"
      : variant === "red"
        ? "bg-[#EF4444]"
        : variant === "yellow"
          ? "bg-[#EAB308]"
          : "bg-white";

  return (
    <span
      className={`inline-block w-[6px] h-[6px] rounded-full shrink-0 ${color} ${className}`}
      aria-hidden="true"
    />
  );
}

export function statusToDot(status: string): DotVariant {
  if (status === "Approved" || status === "Active" || status === "Passed") {
    return "green";
  }
  if (status === "Rejected" || status === "Over-budget" || status === "Flagged") {
    return "red";
  }
  return "yellow";
}
