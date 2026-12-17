import Link from "next/link";
export const statuses = ["open", "in_progress", "resolved", "closed"];
export const priorities = ["low", "medium", "high"];
export type Ticket = {
  id: number;
  title: string;
  status: string;
  priority: string;
  description: string;
  comments: { id: number; body: string; author: string }[];
};
export function Badge({ value }: { value: string }) {
  return <span className={"badge " + value}>{value.replace("_", " ")}</span>;
}
export function Rows({ items }: { items: Ticket[] }) {
  return (
    <div className="panel">
      {items.length ? (
        items.map((t) => (
          <Link className="row" href={"/tickets/" + t.id} key={t.id}>
            <small>#{String(t.id).padStart(3, "0")}</small>
            <strong className="grow">{t.title}</strong>
            <small className="capitalize">{t.priority}</small>
            <Badge value={t.status} />
          </Link>
        ))
      ) : (
        <p>No matching tickets.</p>
      )}
    </div>
  );
}
export function Navigation({ role }: { role: string }) {
  return (
    <nav>
      <Link href="/dashboard">Dashboard</Link>
      <Link href="/tickets">Tickets</Link>
      {role === "admin" && <Link href="/admin/users">Users</Link>}
    </nav>
  );
}
