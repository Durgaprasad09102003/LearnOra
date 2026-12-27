import { redirect } from "next/navigation";
import { enrollment } from "../../../lib/access";
import Workshop from "../../workshop";

import { Project } from "../../projects";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { workshops, projects } = await enrollment();
  if (![...projects, ...workshops].some((p) => p.id === id))
    redirect("/courses");
  return workshops.some((p) => p.id === id) ? (
    <Workshop id={id} />
  ) : (
    <Project id={id} />
  );
}
