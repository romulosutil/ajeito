import { cn } from "@/lib/utils";

const plans = [
  { id: "basico", name: "Básico", price: "R$ 29" },
  { id: "pro", name: "Pro", price: "R$ 79" },
  { id: "time", name: "Time", price: "R$ 199" },
];

export function PlansGrid() {
  return (
    <div className="grid grid-cols-3 gap-6">
      {plans.map((plan, index) => (
        <article key={plan.id} className={cn("rounded-xl border p-6", index === 1 && "bg-blue-50")}>
          <h3 className="font-semibold">{plan.name}</h3>
          <p className="text-3xl font-bold">{plan.price}</p>
        </article>
      ))}
    </div>
  );
}
