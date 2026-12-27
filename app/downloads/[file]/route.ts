import { readFile } from "node:fs/promises";
import { enrollment } from "../../../lib/access";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const { workshops } = await enrollment();
  if (
    !workshops.some(
      (p) => file === p.id + "-starter.zip" || file === p.id + "-solution.zip",
    )
  )
    return new Response(null, {
      status: 403,
      headers: { "Cache-Control": "private, no-store" },
    });
  const zip = await readFile(".learnora-downloads/" + file);
  return new Response(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="' + file + '"',
      "Cache-Control": "private, no-store",
    },
  });
}
