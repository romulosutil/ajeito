type Props = { user: { name: string } };

export function Greeting({ user }: Props) {
  return <h1 className="text-2xl font-semibold">Olá, {user.name}</h1>;
}
