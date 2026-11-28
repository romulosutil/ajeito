import { cn } from "../lib/cn";

export function Tile({ className, label }: { className?: string; label: string }) {
  return <article className={cn("border rounded-xl p-4", className)}>{label}</article>;
}
