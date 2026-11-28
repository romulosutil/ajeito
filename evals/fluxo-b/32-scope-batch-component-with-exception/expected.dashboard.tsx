import { Tile } from "../ui/tile";

const metrics = [
  { id: "orders", label: "Pedidos" },
  { id: "returns", label: "Devoluções" },
  { id: "sales", label: "Vendas" },
];

export function Dashboard() {
  return (
    <main className="grid grid-cols-3 gap-4">
      {metrics.map((metric) => (
        <Tile key={metric.id} label={metric.label} className={metric.id === "returns" ? "rounded-3xl" : undefined} />
      ))}
    </main>
  );
}
