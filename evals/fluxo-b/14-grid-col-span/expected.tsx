export function Dashboard() {
  return (
    <div className="grid grid-cols-3 gap-6">
      <section className="col-span-2 rounded-xl border p-6">Receita</section>
      <section className="rounded-xl border p-6">Despesas</section>
      <section className="rounded-xl border p-6">Saldo</section>
    </div>
  );
}
