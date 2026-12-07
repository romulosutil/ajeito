import { ActionButton } from './action-button';

export default function Page() {
  return (
    <main>
      <ActionButton id="save" variant="solid" label="Salvar" />
      <ActionButton id="cancel" variant="solid" label="Cancelar" />
    </main>
  );
}
