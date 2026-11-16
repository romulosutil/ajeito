import { cn } from "@/lib/utils";

type StatCardProps = { label: string; value: string; className?: string };

export function StatCard({ label, value, className }: StatCardProps) {
  return (
    <div className={cn("rounded-xl border bg-white p-4", className)}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
    </div>
  );
}
