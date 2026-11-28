import { Chip } from "../ui/chip";

const messages = [{ id: "new", status: "Novo" }, { id: "queued", status: "Na fila" }];

export function Inbox() {
  return (
    <ul>
      {messages.map((message) => (
        <li key={message.id}>
          <Chip tone="info" size="sm" labelStyle={{ paddingInline: 12, letterSpacing: "0.02em" }}>{message.status}</Chip>
        </li>
      ))}
    </ul>
  );
}
