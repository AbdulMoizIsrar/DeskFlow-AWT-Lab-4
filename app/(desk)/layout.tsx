import { me } from "../server";
import { Workspace } from "../widgets";
import { Navigation } from "../ui";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const u = await me();
  return (
    <Workspace>
      <div className="bar desk">
        <Navigation role={u.role} />
        <small>
          {u.company} / {u.name} · {u.role}
        </small>
      </div>
      {children}
    </Workspace>
  );
}
