import { StatCard } from "@/components/stat-card";

export default function DashboardPage() {
  return (
    <main className="grid grid-cols-3 gap-6 p-8">
      <StatCard label="Receita" value="R$ 12.400" className="p-6" />
      <StatCard label="Pedidos" value="318" className="p-6" />
      <StatCard label="Clientes" value="1.204" className="p-6" />
    </main>
  );
}
