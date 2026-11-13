export function Hero() {
  return (
    <section className="flex flex-col items-start gap-6 py-24">
      <h1 className="text-5xl font-bold tracking-tight">Organize seu caixa</h1>
      <a
        href="/cadastro"
        className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700 transition-colors focus-visible:ring-2"
      >
        Começar agora
      </a>
    </section>
  );
}
