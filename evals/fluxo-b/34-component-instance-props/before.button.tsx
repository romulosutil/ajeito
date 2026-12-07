type Props = { id: string; variant?: 'solid' | 'outline'; label: string };

export function ActionButton({ id, variant = 'solid', label }: Props) {
  return (
    <button id={id} data-variant={variant}>
      <span data-ajeito-slot="label">{label}</span>
    </button>
  );
}
