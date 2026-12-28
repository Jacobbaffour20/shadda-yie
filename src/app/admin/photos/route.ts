import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { uploadsDir } from "@/db/location";
import { isAdmin } from "@/lib/admin";

const MAX_BYTES = 10 * 1024 * 1024;

const problem = (message: string, status: number) => Response.json({ message }, { status });

export const POST = async (request: Request) => {
  if (!(await isAdmin())) return problem("Log in again to add photos.", 401);
  // A little over the limit, to leave room for the rest of the form.
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_BYTES + 10_000) {
    return problem("That photo is over 10 MB.", 413);
  }

  const file = await request
    .formData()
    .then((form) => form.get("photo"))
    .catch(() => null);
  if (!(file instanceof File)) return problem("Choose a photo.", 400);

  let photo: Buffer;
  try {
    const input = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format } = await input.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new Error("Unsupported format");
    // Matches the other photos, and drops hidden details such as where it was taken.
    photo = await input
      .rotate()
      .resize(800, 1200, { fit: "contain", background: "#f8f8f8" })
      .flatten({ background: "#f8f8f8" })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    return problem("That file can't be used. Choose a JPG, PNG or WebP photo.", 400);
  }

  const name = `${randomUUID()}.webp`;
  await mkdir(uploadsDir, { recursive: true });
  await writeFile(path.join(uploadsDir, name), photo);
  return Response.json({ image: `/uploads/${name}` });
};
