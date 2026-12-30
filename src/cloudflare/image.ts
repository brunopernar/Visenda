import { env } from "cloudflare:workers";
import type { ImageProcessor, ImageSize } from "../lib/image";

/** Obrada slika na Cloudflareu (Cloudflare Images). Zamjenjuje src/lib/image.ts u izdanju za Workers. */
type ImageInfo = { format: string; width?: number; height?: number };
type ImagesBinding = {
  info(stream: ReadableStream<Uint8Array>): Promise<ImageInfo>;
  input(stream: ReadableStream<Uint8Array>): {
    transform(o: { width: number; height: number; fit: "scale-down" }): {
      output(o: { format: "image/webp"; quality: number }): Promise<{ response(): Response }>;
    };
  };
};

const images = () => (env as unknown as { IMAGES?: ImagesBinding }).IMAGES;
const stream = (bytes: Uint8Array) => new Response(new Uint8Array(bytes)).body!;

async function sizeOf(binding: ImagesBinding, bytes: Uint8Array): Promise<ImageSize | null> {
  try {
    const { width, height } = await binding.info(stream(bytes));
    return width && height ? { width, height } : null;
  } catch {
    return null;
  }
}

export async function imageProcessor(): Promise<ImageProcessor | null> {
  const binding = images();
  if (!binding) return null;
  return {
    size: (buf) => sizeOf(binding, buf),
    async toWebp(buf, max) {
      const result = await binding
        .input(stream(buf))
        .transform({ ...max, fit: "scale-down" })
        .output({ format: "image/webp", quality: 80 });
      const bytes = Buffer.from(await result.response().arrayBuffer());
      const size = await sizeOf(binding, bytes);
      if (!size) throw new Error("Obrađena slika nije čitljiva.");
      return { contentType: "image/webp", bytes, ...size };
    },
  };
}
