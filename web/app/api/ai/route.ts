import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { generate } from "./gemini";
export const maxDuration = 55;
const error = (detail: string, status: number) =>
  Response.json({ detail }, { status });
export function GET() {
  return Response.json(
    { enabled: !!process.env.GEMINI_API_KEY },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return error("Sign in first.", 401);
  if (!process.env.GEMINI_API_KEY) return error("Gemini is not enabled.", 503);
  if (Number(req.headers.get("content-length")) > 4400000)
    return error("Use an image under 4 MB.", 413);
  try {
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        global: { headers: { Authorization: auth } },
        auth: { persistSession: false, autoRefreshToken: false },
      },
    );
    const {
      data: { user },
    } = await db.auth.getUser(auth.slice(7));
    if (!user) return error("Sign in again.", 401);
    const { data: allowed, error: failed } = await db.rpc("reserve_ai_request");
    if (failed) return error("Unable to check usage.", 503);
    if (!allowed)
      return error(
        "Daily limit reached. Turn off Gemini in Settings for local tools.",
        429,
      );
    if (req.headers.get("content-type")?.includes("application/json")) {
      const { question } = await req.json();
      if (
        typeof question !== "string" ||
        !question.trim() ||
        question.length > 1000
      )
        return error("Enter a short question.", 400);
      const { data, error: dbError } = await db
        .from("workspaces")
        .select("body")
        .eq("owner", user.id)
        .single();
      if (dbError) return error("Save your profile first.", 400);
      const { assets, tasks, logs } = data.body;
      const records = logs
        .slice(0, 50)
        .map(({ id, asset, name, date, cost, due, doc }: any) => ({
          id,
          asset,
          name,
          date,
          cost,
          due,
          doc: doc?.slice(0, 500),
        }));
      const payload = JSON.stringify({
        question,
        assets: assets.slice(0, 50),
        tasks: tasks.slice(0, 80),
        logs: records,
      });
      if (payload.length > 60000)
        return error("Too many records. Use local search.", 400);
      const result = await generate("ask", payload);
      if (!("sources" in result)) throw Error();
      return Response.json({
        ...result,
        sources: result.sources.filter((id) =>
          records.some((r: any) => r.id === id),
        ),
      });
    }
    const form = await req.formData();
    const file = form.get("file"),
      text = String(form.get("text") || "");
    let image: string | undefined;
    if (file instanceof File) {
      if (
        file.size > 4000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        return error("Use JPEG, PNG or WebP up to 4 MB.", 400);
      try {
        const processor = sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: 16000000,
        });
        if (
          !["jpeg", "png", "webp"].includes((await processor.metadata()).format)
        )
          throw Error();
        image = (
          await processor
            .rotate()
            .resize({
              width: 1600,
              height: 1600,
              fit: "inside",
              withoutEnlargement: true,
            })
            .jpeg()
            .toBuffer()
        ).toString("base64");
      } catch {
        return error("Choose a valid photo under 16 megapixels.", 400);
      }
    }
    if ((!image && !text.trim()) || text.length > 5000)
      return error("Provide an image or a shorter thought.", 400);
    const belonging = form.get("belonging") === "true";
    const result = await generate(
      belonging ? "belonging" : "extract",
      text,
      image,
    );
    return Response.json({
      mode: "Gemini",
      ...(belonging ? { fields: result } : result),
    });
  } catch (e) {
    return error(
      e instanceof Error && e.message === "429"
        ? "Gemini quota reached. Try later or turn off Gemini in Settings."
        : "Gemini could not complete this request. Try local tools in Settings.",
      503,
    );
  }
}
