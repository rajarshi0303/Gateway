import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCostUsd(value: number | null): string {
  if (value == null) return "—";
  if (value === 0) return "$0.00";
  if (value < 0.001) return `$${value.toFixed(6)}`;
  if (value < 0.01) return `$${parseFloat(value.toFixed(4))}`;
  return `$${value.toFixed(2)}`;
}
