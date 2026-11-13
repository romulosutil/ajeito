export function Badge({ label }: { label: string }) {
  return <span className="inline-flex rounded-full bg-emerald-50 p-[13px] text-emerald-700">{label}</span>;
}
