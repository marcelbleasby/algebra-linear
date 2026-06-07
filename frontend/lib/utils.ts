import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PALETTE = [
  "#2563eb",
  "#dc2626",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#db2777",
  "#0891b2",
  "#65a30d",
];

export function colorForClass(c: string, classes: string[]): string {
  const idx = classes.indexOf(c);
  if (idx < 0) return "#64748b";
  return PALETTE[idx % PALETTE.length];
}
