import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadsDir } from "@/db/location";

type Context = { params: Promise<{ name: string }> };

/** Serves photos added in the admin area, which are kept outside the project. */
export const GET = async (_request: Request, { params }: Context) => {
  const { name } = await params;
  // Only names this site makes, so the address can't reach any other file.
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) return new Response(null, { status: 404 });

  try {
    return new Response(new Uint8Array(await readFile(path.join(uploadsDir, name))), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
};
