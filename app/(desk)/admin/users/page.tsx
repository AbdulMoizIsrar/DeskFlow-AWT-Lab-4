import { forbidden } from "next/navigation";
import { api, me } from "../../../server";
import { Roles } from "../../tickets/interactive";
export default async function Users() {
  const user = await me();
  if (user.role !== "admin") forbidden();
  return (
    <>
      <h1>Workspace users</h1>
      <Roles users={await api("users")} self={user.id} />
    </>
  );
}
