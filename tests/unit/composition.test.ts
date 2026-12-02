import { describe, expect, it } from 'vitest';
import { coverRect, hitTest } from '../../src/features/composition/geometry';
import { PORTRAIT_ID, editorReducer, initialEditorState } from '../../src/features/composition/state';
import { cropToSource } from '../../src/components/CropView';
import { exportFilename } from '../../src/services/export/exportImage';
import { parseManifest } from '../../src/services/assets/manifest';
import type { CharacterAsset } from '../../src/types';

const char = (id: string, pos: CharacterAsset['defaultPosition'] = 'left'): CharacterAsset => ({
  id,
  name: id,
  category: 'action',
  image: `/assets/characters/${id}.webp`,
  thumbnail: `/assets/thumbnails/${id}.webp`,
  width: 800,
  height: 1600,
  licenseStatus: 'original',
  enabled: true,
  transparent: true,
  defaultPosition: pos,
  defaultScale: 1,
});

describe('coverRect', () => {
  it('covers the canvas without stretching', () => {
    const r = coverRect(2000, 1000, 800, 1000);
    expect(r.h).toBe(1000);
    expect(r.w / r.h).toBeCloseTo(2);
    expect(r.x).toBeCloseTo(-(r.w - 800) / 2);
  });
  it('pans within the overflow only', () => {
    const r = coverRect(2000, 1000, 800, 1000, 1, 1, 0);
    expect(r.x).toBeCloseTo(0);
    const l = coverRect(2000, 1000, 800, 1000, 1, -5, 0);
    expect(l.x + l.w).toBeCloseTo(800);
  });
});

describe('cropToSource', () => {
  it('maps a centred 1:1 crop of a landscape image to the middle square', () => {
    const r = cropToSource({ width: 2000, height: 1000 }, 1, 1, 0, 0);
    expect(r).toEqual({ x: 500, y: 0, w: 1000, h: 1000 });
  });
  it('zoom halves the crop size', () => {
    const r = cropToSource({ width: 1000, height: 1000 }, 1, 2, 0, 0);
    expect(r.w).toBeCloseTo(500);
    expect(r.x).toBeCloseTo(250);
  });
});

describe('editor reducer', () => {
  it('adds the portrait behind characters, keeps order deterministic and enforces bounds', () => {
    let s = initialEditorState();
    s = editorReducer(s, { type: 'syncCharacters', selected: [char('a'), char('b', 'right')] });
    s = editorReducer(s, { type: 'setPortrait', key: 'k1' });
    expect(s.present.layers.map((l) => l.id)).toEqual([PORTRAIT_ID, 'char-a', 'char-b']);
    s = editorReducer(s, { type: 'updateLayer', id: 'char-a', patch: { scale: 99, rotation: 370 } });
    const a = s.present.layers.find((l) => l.id === 'char-a')!;
    expect(a.scale).toBeLessThanOrEqual(1.6);
    expect(a.rotation).toBe(10);
  });

  it('replacing the portrait keeps its placement', () => {
    let s = initialEditorState();
    s = editorReducer(s, { type: 'setPortrait', key: 'k1' });
    s = editorReducer(s, { type: 'updateLayer', id: PORTRAIT_ID, patch: { cx: 0.3 } });
    s = editorReducer(s, { type: 'setPortrait', key: 'k2' });
    const p = s.present.layers.find((l) => l.id === PORTRAIT_ID)!;
    expect(p.ref).toBe('k2');
    expect(p.cx).toBeCloseTo(0.3);
  });

  it('syncCharacters keeps existing placements and removes deselected ones', () => {
    let s = initialEditorState();
    s = editorReducer(s, { type: 'syncCharacters', selected: [char('a'), char('b')] });
    s = editorReducer(s, { type: 'updateLayer', id: 'char-a', patch: { cx: 0.42 } });
    s = editorReducer(s, { type: 'syncCharacters', selected: [char('a'), char('c')] });
    expect(s.present.layers.map((l) => l.ref)).toEqual(['a', 'c']);
    expect(s.present.layers[0]!.cx).toBeCloseTo(0.42);
  });

  it('reorders layers and undoes', () => {
    let s = initialEditorState();
    s = editorReducer(s, { type: 'setPortrait', key: 'k' });
    s = editorReducer(s, { type: 'syncCharacters', selected: [char('a')] });
    s = editorReducer(s, { type: 'reorder', id: 'char-a', dir: 'backward' });
    expect(s.present.layers[0]!.id).toBe('char-a');
    s = editorReducer(s, { type: 'undo' });
    expect(s.present.layers[0]!.id).toBe(PORTRAIT_ID);
  });

  it('a whole drag gesture is one undo step', () => {
    let s = initialEditorState();
    s = editorReducer(s, { type: 'setPortrait', key: 'k' });
    const before = s.present;
    s = editorReducer(s, { type: 'beginGesture' });
    for (let i = 1; i <= 5; i++) s = editorReducer(s, { type: 'updateLayer', id: PORTRAIT_ID, transient: true, patch: { cx: 0.5 + i * 0.01 } });
    s = editorReducer(s, { type: 'undo' });
    expect(s.present).toBe(before);
  });

  it('reset clears everything', () => {
    let s = initialEditorState();
    s = editorReducer(s, { type: 'setPortrait', key: 'k' });
    s = editorReducer(s, { type: 'reset' });
    expect(s.present.layers).toHaveLength(0);
    expect(s.past).toHaveLength(0);
  });
});

describe('hitTest', () => {
  it('returns the topmost layer under the point, honouring rotation', () => {
    const layers = [
      { id: 'back', kind: 'character' as const, ref: 'x', cx: 0.5, cy: 0.5, scale: 0.5, rotation: 0, flipX: false },
      { id: 'front', kind: 'character' as const, ref: 'y', cx: 0.5, cy: 0.5, scale: 0.2, rotation: 0, flipX: false },
    ];
    expect(hitTest(500, 500, layers, () => 0.5, 1000, 1000)).toBe('front');
    expect(hitTest(500, 340, layers, () => 0.5, 1000, 1000)).toBe('back');
    expect(hitTest(50, 50, layers, () => 0.5, 1000, 1000)).toBeNull();
    const rotated = [{ ...layers[1]!, rotation: 90 }];
    // a tall 50x200 box rotated 90° becomes wide
    expect(hitTest(580, 500, rotated, () => 0.25, 1000, 1000)).toBe('front');
  });
});

describe('exportFilename', () => {
  it('is safe and non-identifying', () => {
    expect(exportFilename('ab12cd')).toBe('filmyverse-photo-ab12cd.jpg');
    expect(exportFilename('../../etc/passwd')).toBe('filmyverse-photo-etcpasswd.jpg');
    expect(exportFilename()).toMatch(/^filmyverse-photo-[a-f0-9]+\.jpg$/);
  });
});

describe('parseManifest', () => {
  const base = {
    categories: [{ id: 'action', name: 'Action', order: 0, enabled: true }],
    backgrounds: [],
    characters: [char('ok'), { ...char('pending'), licenseStatus: 'pending' }, { ...char('off'), enabled: false }, { ...char('evil'), image: '/assets/../../secret.png' }, { ...char('xss'), image: 'javascript:alert(1)' }],
  };
  it('keeps only enabled, licensed, well-formed assets', () => {
    const lib = parseManifest(base);
    expect(lib.characters.map((c) => c.id)).toEqual(['ok']);
  });
  it('drops assets in unknown categories', () => {
    const lib = parseManifest({ ...base, characters: [{ ...char('a'), category: 'nope' }] });
    expect(lib.characters).toHaveLength(0);
  });
});
