/**
 * Obrada slika na Node poslužitelju (sharp). Na Cloudflareu ovu datoteku pri slaganju zamjenjuje
 * src/cloudflare/image.ts, jer se sharp (izvorni modul) ondje ne može učitati.
 */
export type ImageSize = { width: number; height: number };
export type ProcessedImage = ImageSize & { contentType: string; bytes: Buffer };
export type ImageProcessor = {
  /** Dimenzije slike ili null ako je oštećena ili nepodržana. */
  size(buf: Buffer): Promise<ImageSize | null>;
  /** Uspravljena slika unutar zadanih dimenzija (bez povećavanja), kao WebP. */
  toWebp(buf: Buffer, max: ImageSize): Promise<ProcessedImage>;
};

let loaded: Promise<ImageProcessor | null> | null = null;

/** Null ako se sharp na ovom poslužitelju ne može učitati. */
export function imageProcessor(): Promise<ImageProcessor | null> {
  loaded ??= import("sharp")
    .then(({ default: sharp }): ImageProcessor => ({
      async size(buf) {
        try {
          const { width, height } = await sharp(buf).metadata();
          return width && height ? { width, height } : null;
        } catch {
          return null;
        }
      },
      async toWebp(buf, max) {
        const { data, info } = await sharp(buf)
          .rotate()
          .resize({ ...max, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer({ resolveWithObject: true });
        return { contentType: "image/webp", bytes: data, width: info.width, height: info.height };
      },
    }))
    .catch((e) => {
      console.error("sharp nije dostupan, plakati se spremaju neobrađeni:", e);
      return null;
    });
  return loaded;
}
