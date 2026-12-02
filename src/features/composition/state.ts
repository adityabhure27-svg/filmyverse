import type { AspectId, BackgroundState, CharacterAsset, Composition, EffectId, FrameId, Layer, PortraitShape, TitleState } from '../../types';
import { SCALE_MAX, SCALE_MIN, clamp } from './geometry';

export const PORTRAIT_ID = 'portrait';
const HISTORY_LIMIT = 40;

export function initialComposition(): Composition {
  return {
    aspect: '4:5',
    background: { source: null, zoom: 1, panX: 0, panY: 0 },
    layers: [],
    portraitShape: 'arch',
    portraitBorder: true,
    frame: 'gold-classic',
    effects: ['vignette'],
    text: { title: '', subtitle: '', position: 'bottom' },
  };
}

export interface EditorState {
  present: Composition;
  past: Composition[];
}

export type Action =
  | { type: 'reset' }
  | { type: 'setPortrait'; key: string }
  | { type: 'syncCharacters'; selected: CharacterAsset[] }
  | { type: 'setBackground'; source: BackgroundState['source'] }
  | { type: 'bgTransform'; patch: Partial<Omit<BackgroundState, 'source'>>; transient?: boolean }
  | { type: 'updateLayer'; id: string; patch: Partial<Omit<Layer, 'id' | 'kind' | 'ref'>>; transient?: boolean }
  | { type: 'removeLayer'; id: string }
  | { type: 'reorder'; id: string; dir: 'forward' | 'backward' }
  | { type: 'setAspect'; aspect: AspectId }
  | { type: 'setShape'; shape: PortraitShape }
  | { type: 'setBorder'; border: boolean }
  | { type: 'setFrame'; frame: FrameId }
  | { type: 'toggleEffect'; effect: EffectId }
  | { type: 'setText'; patch: Partial<TitleState> }
  | { type: 'resetLayout' }
  | { type: 'beginGesture' }
  | { type: 'undo' };

const POS_X = { left: 0.2, center: 0.5, right: 0.8 } as const;

export function defaultCharacterLayer(asset: CharacterAsset, index: number, existing: Layer[]): Layer {
  const scale = clamp(0.6 * asset.defaultScale, SCALE_MIN, SCALE_MAX);
  let cx: number = POS_X[asset.defaultPosition];
  // Nudge so characters sharing a default spot do not stack exactly.
  const crowd = existing.filter((l) => l.kind === 'character' && Math.abs(l.cx - cx) < 0.08).length;
  cx = clamp(cx + (cx < 0.5 ? 1 : -1) * crowd * 0.12, 0.1, 0.9);
  return {
    id: `char-${asset.id}`,
    kind: 'character',
    ref: asset.id,
    cx,
    cy: 1 - scale / 2 - 0.03 - (index % 2) * 0.01,
    scale,
    rotation: 0,
    flipX: false,
  };
}

export function defaultPortraitLayer(key: string): Layer {
  return { id: PORTRAIT_ID, kind: 'portrait', ref: key, cx: 0.5, cy: 0.5, scale: 0.6, rotation: 0, flipX: false };
}

function compose(c: Composition, a: Action): Composition {
  switch (a.type) {
    case 'reset':
      return initialComposition();
    case 'setPortrait': {
      const existing = c.layers.find((l) => l.id === PORTRAIT_ID);
      if (existing) {
        return { ...c, layers: c.layers.map((l) => (l.id === PORTRAIT_ID ? { ...l, ref: a.key } : l)) };
      }
      // New portrait goes behind any characters already placed.
      return { ...c, layers: [defaultPortraitLayer(a.key), ...c.layers] };
    }
    case 'syncCharacters': {
      const keep = new Set(a.selected.map((s) => s.id));
      let layers = c.layers.filter((l) => l.kind !== 'character' || keep.has(l.ref));
      a.selected.forEach((asset, i) => {
        if (!layers.some((l) => l.kind === 'character' && l.ref === asset.id)) {
          layers = [...layers, defaultCharacterLayer(asset, i, layers)];
        }
      });
      return { ...c, layers };
    }
    case 'setBackground':
      return { ...c, background: { source: a.source, zoom: 1, panX: 0, panY: 0 } };
    case 'bgTransform': {
      const b = { ...c.background, ...a.patch };
      return { ...c, background: { ...b, zoom: clamp(b.zoom, 1, 4), panX: clamp(b.panX, -1, 1), panY: clamp(b.panY, -1, 1) } };
    }
    case 'updateLayer':
      return {
        ...c,
        layers: c.layers.map((l) => {
          if (l.id !== a.id) return l;
          const n = { ...l, ...a.patch };
          return {
            ...n,
            cx: clamp(n.cx, -0.2, 1.2),
            cy: clamp(n.cy, -0.2, 1.2),
            scale: clamp(n.scale, SCALE_MIN, SCALE_MAX),
            rotation: ((((n.rotation + 180) % 360) + 360) % 360) - 180,
          };
        }),
      };
    case 'removeLayer':
      return { ...c, layers: c.layers.filter((l) => l.id !== a.id) };
    case 'reorder': {
      const i = c.layers.findIndex((l) => l.id === a.id);
      const j = a.dir === 'forward' ? i + 1 : i - 1;
      if (i < 0 || j < 0 || j >= c.layers.length) return c;
      const layers = [...c.layers];
      [layers[i], layers[j]] = [layers[j]!, layers[i]!];
      return { ...c, layers };
    }
    case 'setAspect':
      return { ...c, aspect: a.aspect };
    case 'setShape':
      return { ...c, portraitShape: a.shape };
    case 'setBorder':
      return { ...c, portraitBorder: a.border };
    case 'setFrame':
      return { ...c, frame: a.frame };
    case 'toggleEffect':
      return { ...c, effects: c.effects.includes(a.effect) ? c.effects.filter((e) => e !== a.effect) : [...c.effects, a.effect] };
    case 'setText':
      return { ...c, text: { ...c.text, ...a.patch } };
    case 'resetLayout': {
      const portrait = c.layers.find((l) => l.kind === 'portrait');
      const chars: Layer[] = [];
      c.layers
        .filter((l) => l.kind === 'character')
        .forEach((l, i) => {
          const fresh = {
            ...l,
            ...defaultCharacterLayer({ id: l.ref, defaultPosition: l.cx < 0.4 ? 'left' : l.cx > 0.6 ? 'right' : 'center', defaultScale: 1 } as CharacterAsset, i, chars),
            id: l.id,
          };
          chars.push(fresh);
        });
      return {
        ...c,
        background: { ...c.background, zoom: 1, panX: 0, panY: 0 },
        layers: [...(portrait ? [defaultPortraitLayer(portrait.ref)] : []), ...chars],
      };
    }
    default:
      return c;
  }
}

/** Actions that should not create their own undo step. */
function isTransient(a: Action): boolean {
  if (a.type === 'beginGesture' || a.type === 'undo') return true;
  if ((a.type === 'updateLayer' || a.type === 'bgTransform') && a.transient) return true;
  return a.type === 'setText';
}

export function editorReducer(s: EditorState, a: Action): EditorState {
  if (a.type === 'undo') {
    const prev = s.past[s.past.length - 1];
    return prev ? { present: prev, past: s.past.slice(0, -1) } : s;
  }
  if (a.type === 'beginGesture') {
    return { ...s, past: [...s.past, s.present].slice(-HISTORY_LIMIT) };
  }
  if (a.type === 'reset') return { present: initialComposition(), past: [] };
  const next = compose(s.present, a);
  if (next === s.present) return s;
  return isTransient(a) ? { ...s, present: next } : { present: next, past: [...s.past, s.present].slice(-HISTORY_LIMIT) };
}

export function initialEditorState(): EditorState {
  return { present: initialComposition(), past: [] };
}
