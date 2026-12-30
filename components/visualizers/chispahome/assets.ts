/**
 * ChispaHome art asset manifest + loader.
 *
 * `CHISPAHOME_ASSET_MANIFEST` is the ONLY place that names art files: to swap
 * an asset (for our own original art, a different file format, or another
 * spritesheet layout), edit this manifest — the renderer reads every path and
 * the guest frame geometry from here.
 *
 * Everything is optional: any asset that fails to load resolves to `null` (or
 * is omitted from `guests`) and the renderer falls back to procedural art.
 */

export interface VisualizerArt {
  /** Composite room background (SCENE_WIDTH x SCENE_HEIGHT when baked). */
  room: HTMLImageElement | null;
  /** Loaded character spritesheets; may be empty when every guest failed. */
  guests: HTMLImageElement[];
  /** Optional single-character art, unused by the current renderer. */
  star: HTMLImageElement | null;
}

export interface GuestFrameGeometry {
  /** Source frame size in pixels. */
  width: number;
  height: number;
  /** Frame grid of each spritesheet (columns x rows). */
  cols: number;
  rows: number;
}

export interface ChispaHomeAssetManifest {
  /** Same-origin directory that holds the art files. */
  basePath: string;
  /** Room background file name. */
  room: string;
  /** Guest spritesheet file names (one sheet per hash bucket). */
  guests: string[];
  /** Optional star character file name. */
  star: string;
  /** Frame geometry shared by every guest spritesheet. */
  guestFrame: GuestFrameGeometry;
}

export const CHISPAHOME_ASSET_MANIFEST: ChispaHomeAssetManifest = {
  basePath: "/visualizers/chispahome",
  room: "room.webp",
  guests: ["guest-1.webp", "guest-2.webp", "guest-3.webp", "guest-4.webp", "guest-5.webp", "guest-6.webp"],
  star: "star.webp",
  guestFrame: { width: 32, height: 32, cols: 4, rows: 2 },
};

/** Art with nothing loaded: the renderer's procedural fallback state. */
export function emptyVisualizerArt(): VisualizerArt {
  return { room: null, guests: [], star: null };
}

function assetUrl(file: string): string {
  return `${CHISPAHOME_ASSET_MANIFEST.basePath}/${file}`;
}

/** Never rejects: on error the asset resolves to `null`. */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

let cachedArt: Promise<VisualizerArt> | null = null;

/**
 * Loads every art asset once per session (module-level cache) and resolves
 * null for the ones that fail. Safe to call during SSR: without a `window`
 * it resolves empty art and does not start any request.
 */
export function loadVisualizerArt(): Promise<VisualizerArt> {
  if (typeof window === "undefined") return Promise.resolve(emptyVisualizerArt());
  if (cachedArt) return cachedArt;

  const manifest = CHISPAHOME_ASSET_MANIFEST;
  cachedArt = Promise.all([
    loadImage(assetUrl(manifest.room)),
    loadImage(assetUrl(manifest.star)),
    ...manifest.guests.map((file) => loadImage(assetUrl(file))),
  ])
    .then(([room, star, ...guests]) => ({
      room,
      star,
      guests: guests.filter((guest): guest is HTMLImageElement => guest !== null),
    }))
    .catch(() => emptyVisualizerArt());

  return cachedArt;
}
