export type LicenseStatus = 'original' | 'verified' | 'licensed' | 'pending' | 'rejected';

export interface Category {
  id: string;
  name: string;
  tagline?: string;
  order: number;
  enabled: boolean;
}

interface BaseAsset {
  id: string;
  name: string;
  category: string;
  image: string;
  thumbnail: string;
  width: number;
  height: number;
  licenseStatus: LicenseStatus;
  enabled: boolean;
}

export type BackgroundAsset = BaseAsset;

export interface CharacterAsset extends BaseAsset {
  transparent: boolean;
  defaultPosition: 'left' | 'center' | 'right';
  defaultScale: number;
}

export interface AssetLibrary {
  categories: Category[];
  backgrounds: BackgroundAsset[];
  characters: CharacterAsset[];
}

/** A decoded, re-encoded image held only in this browser tab. */
export interface LocalImage {
  key: string;
  bitmap: ImageBitmap;
  width: number;
  height: number;
}

export type AspectId = '4:5' | '3:4' | '16:9';
export type PortraitShape = 'rect' | 'rounded' | 'arch' | 'circle';
export type FrameId = 'none' | 'gold-classic' | 'marquee' | 'film-strip' | 'poster-billing';
export type EffectId = 'vignette' | 'golden-hour' | 'sparkle' | 'film-grain' | 'light-leak';

/** Every visual element placed on the canvas. Coordinates are normalised
 *  (0..1 of canvas width/height) so the layout survives aspect changes. */
export interface Layer {
  id: string;
  kind: 'portrait' | 'character';
  /** For characters: manifest id. For the portrait: the LocalImage key. */
  ref: string;
  cx: number;
  cy: number;
  /** Rendered height as a fraction of canvas height. */
  scale: number;
  rotation: number;
  flipX: boolean;
}

export interface BackgroundState {
  source: { type: 'library'; id: string } | { type: 'local'; key: string } | null;
  /** >= 1, multiplies the cover-fit scale. */
  zoom: number;
  /** Pan as a fraction of the available overflow, -1..1. */
  panX: number;
  panY: number;
}

export interface TitleState {
  title: string;
  subtitle: string;
  position: 'top' | 'bottom';
}

export interface Composition {
  aspect: AspectId;
  background: BackgroundState;
  /** Render order, first = furthest back. */
  layers: Layer[];
  portraitShape: PortraitShape;
  portraitBorder: boolean;
  frame: FrameId;
  effects: EffectId[];
  text: TitleState;
}
