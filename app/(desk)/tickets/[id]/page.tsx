import { api, me } from "../../../server";
import { Detail } from "../interactive";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  return (
    <Detail initial={await api("tickets/" + id)} role={(await me()).role} />
  );
}
