type Invoice = { id: string; title: string; overdue: boolean; amount: number };

export function Billing({ invoices }: { invoices: Invoice[] }) {
  const overdue = invoices.filter((invoice) => invoice.overdue);
  const visible = [...overdue].sort((a, b) => b.amount - a.amount);

  return (
    <section className="grid grid-cols-2 gap-4">
      {visible.map((invoice) => (
        <article key={invoice.id} className={`rounded-lg p-4 ${invoice.id === "inv-42" ? "bg-amber-100" : "bg-white"}`}>
          <h2>{invoice.title}</h2>
          <p>{invoice.amount}</p>
        </article>
      ))}
    </section>
  );
}
