import { api } from "../../server";
import { Rows, statuses, Badge } from "../../ui";
import Link from "next/link";
export default async function Dashboard() {
  const [stats, list] = await Promise.all([api("stats"), api("tickets")]);
  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statuses.map((s) => (
          <div key={s} className="panel">
            <Badge value={s} />
            <h2 className="mt-4 text-3xl">{stats[s]}</h2>
          </div>
        ))}
      </div>
      <div className="bar mt-7 mb-3">
        <h2>Recent tickets</h2>
        <Link href="/tickets">All tickets →</Link>
      </div>
      <Rows items={list.items} />
    </>
  );
}
