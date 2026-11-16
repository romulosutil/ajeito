import { Card } from "@/components/ui/card";

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <Card className="rounded-lg">
        <h2 className="text-lg font-semibold">Plano Pro</h2>
        <p className="text-sm text-slate-600">R$ 49/mês</p>
      </Card>
    </main>
  );
}
