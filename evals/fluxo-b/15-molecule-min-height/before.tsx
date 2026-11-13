type StatCardProps = { label: string; value: string };

export function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-xl border p-4">
      <span className="text-sm text-slate-500">{label}</span>
      <strong className="text-2xl">{value}</strong>
    </div>
  );
}
