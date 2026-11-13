export function PlanCard({ title }: { title: string }) {
  return (
    <div className="rounded-xl bg-blue-500 p-6">
      <h3 className="font-semibold">{title}</h3>
    </div>
  );
}
