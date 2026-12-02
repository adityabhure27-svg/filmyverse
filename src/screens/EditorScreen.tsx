import { useState, type Dispatch } from 'react';
import { ASPECTS } from '../config';
import { CompositionStage } from '../components/CompositionStage';
import { Icon } from '../components/Icon';
import { PORTRAIT_ID, type Action } from '../features/composition/state';
import { FRAMES } from '../services/rendering/decor';
import { EFFECTS } from '../services/rendering/effects';
import type { AspectId, AssetLibrary, Composition, PortraitShape } from '../types';

type Tab = 'arrange' | 'scene' | 'look' | 'title';

interface Props {
  comp: Composition;
  canUndo: boolean;
  library: AssetLibrary;
  dispatch: Dispatch<Action>;
  onChangePortrait: () => void;
  onChangeBackground: () => void;
  onChangeCast: () => void;
}

const SHAPES: { id: PortraitShape; label: string }[] = [
  { id: 'arch', label: 'Arch' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'circle', label: 'Oval' },
  { id: 'rect', label: 'Square edge' },
];

const TITLE_IDEAS = ['Dil Se Selfie', 'Office Ka Hero', 'Chalte Chalte Coffee', 'Superstar Returns', 'Kabhi Khushi Kabhi Meeting'];

export function EditorScreen({ comp, canUndo, library, dispatch, onChangePortrait, onChangeBackground, onChangeCast }: Props) {
  const [tab, setTab] = useState<Tab>('arrange');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const sel = comp.layers.find((l) => l.id === selectedId);
  const nameOf = (id: string, ref: string) => (id === PORTRAIT_ID ? 'You' : library.characters.find((c) => c.id === ref)?.name ?? 'Character');
  const idx = sel ? comp.layers.indexOf(sel) : -1;

  const update = (patch: Extract<Action, { type: 'updateLayer' }>['patch']) => {
    if (sel) dispatch({ type: 'updateLayer', id: sel.id, patch });
  };

  return (
    <section className="editor fade-in" aria-labelledby="editor-title">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="editor-top">
          <h1 id="editor-title" className="screen-title" style={{ fontSize: 30 }}>
            Direct your poster
          </h1>
          <div className="tool-row">
            <button type="button" className="btn icon-btn" onClick={() => dispatch({ type: 'undo' })} disabled={!canUndo} aria-label="Undo">
              <Icon name="undo" />
            </button>
            <button
              type="button"
              className="btn icon-btn"
              onClick={() => {
                dispatch({ type: 'resetLayout' });
                setSelectedId(null);
              }}
              aria-label="Reset layout"
              title="Reset layout"
            >
              <Icon name="reset" />
            </button>
          </div>
        </div>
        <CompositionStage
          comp={comp}
          library={library}
          dispatch={dispatch}
          selectedId={selectedId}
          onSelect={setSelectedId}
          mode={tab === 'scene' ? 'background' : 'layers'}
          maxHeightRatio={window.innerWidth >= 900 ? 0.74 : 0.6}
        />
        <p className="small muted" style={{ textAlign: 'center' }}>
          {tab === 'scene' ? 'Drag the scene to reposition it. Pinch or use the slider to zoom.' : 'Tap someone to select. Drag to move, pinch to resize and rotate.'}
        </p>
      </div>

      <div className="panel">
        <div className="tabs" role="tablist" aria-label="Editing tools">
          {(
            [
              ['arrange', 'Arrange'],
              ['scene', 'Scene'],
              ['look', 'Look'],
              ['title', 'Title'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'arrange' && (
          <div className="tool-panel" role="tabpanel" id="panel-arrange" aria-labelledby="tab-arrange">
            <div>
              <p className="tool-label">Layers (back to front)</p>
              <div className="chips" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                {comp.layers.map((l) => (
                  <button key={l.id} type="button" className="chip" aria-pressed={l.id === selectedId} onClick={() => setSelectedId(l.id === selectedId ? null : l.id)}>
                    {nameOf(l.id, l.ref)}
                  </button>
                ))}
              </div>
            </div>
            {sel ? (
              <>
                <div className="tool-row" role="group" aria-label={`Adjust ${nameOf(sel.id, sel.ref)}`}>
                  <button type="button" className="btn btn-sm" onClick={() => update({ scale: sel.scale / 1.1 })} aria-label="Smaller">
                    <Icon name="minus" />
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => update({ scale: sel.scale * 1.1 })} aria-label="Bigger">
                    <Icon name="plus" />
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => update({ rotation: sel.rotation - 10 })} aria-label="Rotate left">
                    <Icon name="rotL" />
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => update({ rotation: sel.rotation + 10 })} aria-label="Rotate right">
                    <Icon name="rotR" />
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => update({ flipX: !sel.flipX })} aria-label="Flip">
                    <Icon name="flip" />
                  </button>
                </div>
                <div className="tool-row">
                  <button type="button" className="btn btn-sm" disabled={idx <= 0} onClick={() => dispatch({ type: 'reorder', id: sel.id, dir: 'backward' })}>
                    <Icon name="down" /> Send back
                  </button>
                  <button type="button" className="btn btn-sm" disabled={idx >= comp.layers.length - 1} onClick={() => dispatch({ type: 'reorder', id: sel.id, dir: 'forward' })}>
                    <Icon name="up" /> Bring forward
                  </button>
                  {sel.kind === 'character' ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => {
                        dispatch({ type: 'removeLayer', id: sel.id });
                        setSelectedId(null);
                      }}
                    >
                      <Icon name="trash" /> Remove
                    </button>
                  ) : (
                    <button type="button" className="btn btn-sm" onClick={onChangePortrait}>
                      <Icon name="camera" /> Replace photo
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="muted small">Select a layer on the poster or above to move, resize, rotate, flip or reorder it.</p>
            )}
            <button type="button" className="btn btn-sm" onClick={onChangeCast}>
              <Icon name="star" /> Change characters
            </button>
          </div>
        )}

        {tab === 'scene' && (
          <div className="tool-panel" role="tabpanel" id="panel-scene" aria-labelledby="tab-scene">
            <div>
              <p className="tool-label">Poster shape</p>
              <div className="seg" role="group" aria-label="Poster shape" style={{ marginTop: 6 }}>
                {(Object.keys(ASPECTS) as AspectId[]).map((a) => (
                  <button key={a} type="button" aria-pressed={comp.aspect === a} onClick={() => dispatch({ type: 'setAspect', aspect: a })}>
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span className="tool-label">Scene zoom</span>
              <input
                className="range"
                type="range"
                min={1}
                max={4}
                step={0.01}
                value={comp.background.zoom}
                disabled={!comp.background.source}
                onPointerDown={() => dispatch({ type: 'beginGesture' })}
                onKeyDown={() => dispatch({ type: 'beginGesture' })}
                onChange={(e) => dispatch({ type: 'bgTransform', transient: true, patch: { zoom: Number(e.target.value) } })}
              />
            </label>
            <div className="tool-row">
              <button type="button" className="btn btn-sm" onClick={onChangeBackground}>
                <Icon name="image" /> Change scene
              </button>
              <button type="button" className="btn btn-sm" onClick={() => dispatch({ type: 'bgTransform', patch: { zoom: 1, panX: 0, panY: 0 } })}>
                Re-centre scene
              </button>
            </div>
          </div>
        )}

        {tab === 'look' && (
          <div className="tool-panel" role="tabpanel" id="panel-look" aria-labelledby="tab-look">
            <div>
              <p className="tool-label">Your photo shape</p>
              <div className="seg" role="group" aria-label="Photo shape" style={{ marginTop: 6 }}>
                {SHAPES.map((s) => (
                  <button key={s.id} type="button" aria-pressed={comp.portraitShape === s.id} onClick={() => dispatch({ type: 'setShape', shape: s.id })}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="tool-row" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={comp.portraitBorder} onChange={(e) => dispatch({ type: 'setBorder', border: e.target.checked })} style={{ width: 22, height: 22, accentColor: 'var(--c-gold)' }} />
              Gold border on your photo
            </label>
            <div>
              <p className="tool-label">Frame</p>
              <div className="chips" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                {FRAMES.map((f) => (
                  <button key={f.id} type="button" className="chip" aria-pressed={comp.frame === f.id} onClick={() => dispatch({ type: 'setFrame', frame: f.id })}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="tool-label">Effects</p>
              <div className="chips" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                {EFFECTS.map((f) => (
                  <button key={f.id} type="button" className="chip" aria-pressed={comp.effects.includes(f.id)} onClick={() => dispatch({ type: 'toggleEffect', effect: f.id })}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'title' && (
          <div className="tool-panel" role="tabpanel" id="panel-title" aria-labelledby="tab-title">
            <label className="field">
              <span className="tool-label">Movie title</span>
              <input
                className="input"
                value={comp.text.title}
                maxLength={32}
                placeholder="e.g. Dil Se Selfie"
                onFocus={() => dispatch({ type: 'beginGesture' })}
                onChange={(e) => dispatch({ type: 'setText', patch: { title: e.target.value } })}
              />
            </label>
            <div className="chips" style={{ flexWrap: 'wrap' }} aria-label="Title ideas" role="group">
              {TITLE_IDEAS.map((t) => (
                <button key={t} type="button" className="chip" onClick={() => { dispatch({ type: 'beginGesture' }); dispatch({ type: 'setText', patch: { title: t } }); }}>
                  {t}
                </button>
              ))}
            </div>
            <label className="field">
              <span className="tool-label">Tagline</span>
              <input
                className="input"
                value={comp.text.subtitle}
                maxLength={48}
                placeholder="e.g. Coming soon to a meeting room near you"
                onFocus={() => dispatch({ type: 'beginGesture' })}
                onChange={(e) => dispatch({ type: 'setText', patch: { subtitle: e.target.value } })}
              />
            </label>
            <div className="seg" role="group" aria-label="Title position">
              {(['top', 'bottom'] as const).map((p) => (
                <button key={p} type="button" aria-pressed={comp.text.position === p} onClick={() => {
                    dispatch({ type: 'beginGesture' });
                    dispatch({ type: 'setText', patch: { position: p } });
                  }}>
                  {p === 'top' ? 'Title at top' : 'Title at bottom'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
