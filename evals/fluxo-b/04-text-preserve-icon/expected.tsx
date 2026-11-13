import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ClientsToolbar() {
  return (
    <div className="flex items-center justify-between">
      <h1 className="text-2xl font-semibold">Clientes</h1>
      <Button>
        <PlusIcon className="h-4 w-4" />
        Adicionar cliente
      </Button>
    </div>
  );
}
