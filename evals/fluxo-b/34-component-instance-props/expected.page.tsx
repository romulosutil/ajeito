import { ActionButton } from './action-button';

export default function Page() {
  return (
    <main>
      <ActionButton id="save" variant="outline" label="Revisar pedido" />
      <ActionButton id="cancel" variant="solid" label="Cancelar" />
    </main>
  );
}
