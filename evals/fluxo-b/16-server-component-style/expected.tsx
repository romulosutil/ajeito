import Link from "next/link";

export async function ServerCard({ id }: { id: string }) {
  const invoice = await getInvoice(id);
  return (
    <div className="rounded-lg border bg-slate-50 p-4">
      <h3 className="font-medium">{invoice.customer}</h3>
      <Link href={`/faturas/${id}`} className="text-sm text-blue-600">
        Ver detalhes
      </Link>
    </div>
  );
}

async function getInvoice(id: string) {
  return { customer: `Cliente ${id}` };
}
