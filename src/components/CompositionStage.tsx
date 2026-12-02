import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch } from 'react';
import { ASPECTS } from '../config';
import { coverRect, hitTest, layerSize, pinch } from '../features/composition/geometry';
import type { Action } from '../features/composition/state';
import { renderComposition, type Resources } from '../services/rendering/render';
import { ensureFonts, resolveResources } from '../services/rendering/resources';
import type { AssetLibrary, Composition, Layer } from '../types';
import { Icon } from './Icon';

interface Props {
  comp: Composition;
  library: AssetLibrary;
  dispatch: Dispatch<Action>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  mode: 'layers' | 'background';
  maxHeightRatio?: number;
}

type Pt = { x: number; y: number };
interface Gesture {
  target: { kind: 'layer'; id: string } | { kind: 'bg' };
  start: { cx: number; cy: number; scale: number; rotation: number; zoom: number; panX: number; panY: number };
  p0: Pt;
  pinch0?: { dist: number; angle: number; mid: Pt };
}

const NUDGE = 0.01;

export function CompositionStage({ comp, library, dispatch, selectedId, onSelect, mode, maxHeightRatio = 0.6 }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [res, setRes] = useState<Resources | null>(null);
  const [loadIssue, setLoadIssue] = useState(false);
  const compRef = useRef(comp);
  const resRef = useRef(res);
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<Gesture | null>(null);
  const [fontsTick, setFontsTick] = useState(0);
  useLayoutEffect(() => {
    compRef.current = comp;
    resRef.current = res;
  });

  const out = ASPECTS[comp.aspect];
  const aspect = out.width / out.height;

  // Fit the stage into the available space without stretching.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const maxW = wrap.clientWidth;
      const maxH = Math.max(260, window.innerHeight * maxHeightRatio);
      const w = Math.min(maxW, maxH * aspect);
      setSize({ w: Math.floor(w), h: Math.floor(w / aspect) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [aspect, maxHeightRatio]);

  // Resolve images only when the set of referenced images changes.
  const bgKey = JSON.stringify(comp.background.source);
  const layerKey = comp.layers.map((l) => `${l.id}:${l.ref}`).join('|');
  useEffect(() => {
    let alive = true;
    void resolveResources(compRef.current, library).then(({ res: r, missing }) => {
      if (!alive) return;
      setRes(r);
      setLoadIssue(missing.length > 0);
    });
    return () => {
      alive = false;
    };
  }, [bgKey, layerKey, library]);

  useEffect(() => {
    void ensureFonts().then(() => setFontsTick((t) => t + 1));
  }, []);

  // Draw (coalesced to one frame).
  const frame = useRef(0);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !size.w || !res) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = Math.round(size.w * dpr);
      const ch = Math.round(size.h * dpr);
      if (c.width !== cw) c.width = cw;
      if (c.height !== ch) c.height = ch;
      const ctx = c.getContext('2d');
      if (ctx) renderComposition(ctx, comp, res, cw, ch);
    });
    return () => cancelAnimationFrame(frame.current);
  }, [comp, res, size, fontsTick]);

  const aspectOf = useCallback((l: Layer) => {
    const d = resRef.current?.layers.get(l.id);
    return d ? d.width / d.height : 1;
  }, []);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const baseline = (target: Gesture['target'], p0: Pt): Gesture => {
    const c = compRef.current;
    const l = target.kind === 'layer' ? c.layers.find((x) => x.id === target.id) : undefined;
    const pts = [...pointers.current.values()];
    const g: Gesture = {
      target,
      p0,
      start: {
        cx: l?.cx ?? 0,
        cy: l?.cy ?? 0,
        scale: l?.scale ?? 1,
        rotation: l?.rotation ?? 0,
        zoom: c.background.zoom,
        panX: c.background.panX,
        panY: c.background.panY,
      },
    };
    if (pts.length >= 2) {
      const p = pinch(pts[0]!, pts[1]!);
      g.pinch0 = { ...p, mid: { x: (pts[0]!.x + pts[1]!.x) / 2, y: (pts[0]!.y + pts[1]!.y) / 2 } };
    }
    return g;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stageRef.current?.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 1) {
      let target: Gesture['target'] | null = null;
      if (mode === 'background') {
        target = compRef.current.background.source ? { kind: 'bg' } : null;
      } else {
        const id = hitTest(p.x, p.y, compRef.current.layers, aspectOf, size.w, size.h);
        onSelect(id);
        if (id) target = { kind: 'layer', id };
      }
      if (target) {
        dispatch({ type: 'beginGesture' });
        gesture.current = baseline(target, p);
      } else {
        gesture.current = null;
      }
    } else if (gesture.current) {
      gesture.current = baseline(gesture.current.target, p);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    const pts = [...pointers.current.values()];
    const c = compRef.current;
    if (pts.length >= 2 && g.pinch0) {
      const now = pinch(pts[0]!, pts[1]!);
      const ratio = now.dist / Math.max(1, g.pinch0.dist);
      const mid = { x: (pts[0]!.x + pts[1]!.x) / 2, y: (pts[0]!.y + pts[1]!.y) / 2 };
      if (g.target.kind === 'layer') {
        dispatch({
          type: 'updateLayer',
          id: g.target.id,
          transient: true,
          patch: {
            scale: g.start.scale * ratio,
            rotation: g.start.rotation + (now.angle - g.pinch0.angle),
            cx: g.start.cx + (mid.x - g.pinch0.mid.x) / size.w,
            cy: g.start.cy + (mid.y - g.pinch0.mid.y) / size.h,
          },
        });
      } else {
        dispatch({ type: 'bgTransform', transient: true, patch: { zoom: g.start.zoom * ratio } });
      }
      return;
    }
    const dx = p.x - g.p0.x;
    const dy = p.y - g.p0.y;
    if (g.target.kind === 'layer') {
      dispatch({ type: 'updateLayer', id: g.target.id, transient: true, patch: { cx: g.start.cx + dx / size.w, cy: g.start.cy + dy / size.h } });
    } else {
      const bg = resRef.current?.background;
      if (!bg) return;
      const r = coverRect(bg.width, bg.height, size.w, size.h, c.background.zoom, 0, 0);
      const overX = (r.w - size.w) / 2;
      const overY = (r.h - size.h) / 2;
      dispatch({
        type: 'bgTransform',
        transient: true,
        patch: { panX: overX > 0 ? g.start.panX + dx / overX : 0, panY: overY > 0 ? g.start.panY + dy / overY : 0 },
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    const rest = [...pointers.current.values()];
    // Re-baseline so lifting one finger of a pinch does not make the layer jump.
    gesture.current = rest.length ? baseline(g.target, rest[0]!) : null;
  };

  // Handle drags (resize / rotate) for the selected layer.
  const onHandleDown = (e: React.PointerEvent<HTMLElement>) => {
    const kind = e.currentTarget.dataset.kind === 'rotate' ? 'rotate' : 'resize';
    e.stopPropagation();
    e.preventDefault();
    const l = compRef.current.layers.find((x) => x.id === selectedId);
    if (!l) return;
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const center = { x: l.cx * size.w, y: l.cy * size.h };
    const p0 = local(e);
    const d0 = Math.hypot(p0.x - center.x, p0.y - center.y) || 1;
    const a0 = (Math.atan2(p0.y - center.y, p0.x - center.x) * 180) / Math.PI;
    dispatch({ type: 'beginGesture' });
    const move = (ev: PointerEvent) => {
      const p = local(ev);
      if (kind === 'resize') {
        const d = Math.hypot(p.x - center.x, p.y - center.y);
        dispatch({ type: 'updateLayer', id: l.id, transient: true, patch: { scale: (l.scale * d) / d0 } });
      } else {
        const a = (Math.atan2(p.y - center.y, p.x - center.x) * 180) / Math.PI;
        let rot = l.rotation + (a - a0);
        if (!ev.shiftKey) {
          const snap = Math.round(rot / 45) * 45;
          if (Math.abs(rot - snap) < 4) rot = snap;
        }
        dispatch({ type: 'updateLayer', id: l.id, transient: true, patch: { rotation: rot } });
      }
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  // Wheel = resize selected layer / zoom background. Needs a non-passive listener.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let wheelTimer = 0;
    let began = false;
    const onWheel = (e: WheelEvent) => {
      const c = compRef.current;
      const k = Math.exp(-e.deltaY * 0.0015);
      if (mode === 'background' && c.background.source) {
        e.preventDefault();
        if (!began) dispatch({ type: 'beginGesture' });
        began = true;
        dispatch({ type: 'bgTransform', transient: true, patch: { zoom: c.background.zoom * k } });
      } else if (selectedId) {
        const l = c.layers.find((x) => x.id === selectedId);
        if (!l) return;
        e.preventDefault();
        if (!began) dispatch({ type: 'beginGesture' });
        began = true;
        dispatch({ type: 'updateLayer', id: l.id, transient: true, patch: { scale: l.scale * k } });
      }
      clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => (began = false), 400);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      clearTimeout(wheelTimer);
    };
  }, [mode, selectedId, dispatch]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      dispatch({ type: 'undo' });
      return;
    }
    const l = comp.layers.find((x) => x.id === selectedId);
    if (!l) return;
    const step = e.shiftKey ? NUDGE * 5 : NUDGE;
    const patches: Record<string, Partial<Layer>> = {
      ArrowLeft: { cx: l.cx - step },
      ArrowRight: { cx: l.cx + step },
      ArrowUp: { cy: l.cy - step },
      ArrowDown: { cy: l.cy + step },
      '+': { scale: l.scale * 1.05 },
      '=': { scale: l.scale * 1.05 },
      '-': { scale: l.scale / 1.05 },
      '[': { rotation: l.rotation - 5 },
      ']': { rotation: l.rotation + 5 },
    };
    const patch = patches[e.key];
    if (patch) {
      e.preventDefault();
      dispatch({ type: 'updateLayer', id: l.id, patch });
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && l.kind === 'character') {
      e.preventDefault();
      dispatch({ type: 'removeLayer', id: l.id });
      onSelect(null);
    } else if (e.key === 'Escape') {
      onSelect(null);
    }
  };

  const sel = mode === 'layers' ? comp.layers.find((l) => l.id === selectedId) : undefined;
  const selDrawable = sel ? res?.layers.get(sel.id) : undefined;
  const selBox = sel && selDrawable ? layerSize(sel, selDrawable.width / selDrawable.height, size.h) : null;

  return (
    <div ref={wrapRef} className="stage-wrap">
      <div
        ref={stageRef}
        className="stage"
        style={{ width: size.w, height: size.h }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        tabIndex={0}
        role="application"
        aria-roledescription="poster editor"
        aria-label={
          mode === 'background'
            ? 'Poster canvas. Drag to move the scene, pinch or scroll to zoom.'
            : 'Poster canvas. Tap a person to select. Arrow keys move, plus and minus resize, square brackets rotate, Delete removes a character, Control Z undoes.'
        }
        data-testid="stage"
      >
        <canvas ref={canvasRef} aria-hidden="true" />
        {!res && (
          <div className="camera-status" role="status">
            <span className="spinner" aria-hidden="true" />
            <span className="sr-only">Loading your scene</span>
          </div>
        )}
        {sel && selBox && (
          <div
            className="sel-box"
            style={{
              left: sel.cx * size.w - selBox.w / 2,
              top: sel.cy * size.h - selBox.h / 2,
              width: selBox.w,
              height: selBox.h,
              transform: `rotate(${sel.rotation}deg)`,
            }}
          >
            <span className="handle handle-rotate" data-kind="rotate" onPointerDown={onHandleDown} aria-hidden="true">
              <Icon name="rotate" />
            </span>
            <span className="handle handle-resize" data-kind="resize" onPointerDown={onHandleDown} aria-hidden="true">
              <Icon name="resize" />
            </span>
          </div>
        )}
      </div>
      {loadIssue && (
        <p className="notice" data-tone="error" role="alert">
          Some images could not load. Check your connection.
        </p>
      )}
    </div>
  );
}
