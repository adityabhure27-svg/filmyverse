import { useMemo, useState } from 'react';
import { assetUrl, config } from '../config';
import { Icon } from '../components/Icon';
import type { AssetLibrary } from '../types';

interface Props {
  library: AssetLibrary;
  selected: string[];
  onChange: (ids: string[]) => void;
}

export function CastScreen({ library, selected, onChange }: Props) {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const max = config.maxCharacters;
  const atLimit = selected.length >= max;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return library.characters.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (!q) return true;
      const cat = library.categories.find((k) => k.id === c.category)?.name ?? '';
      return c.name.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
    });
  }, [library, category, query]);

  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else if (!atLimit) onChange([...selected, id]);
  };

  const universes = library.categories.filter((c) => library.characters.some((ch) => ch.category === c.id));
  const activeCat = library.categories.find((c) => c.id === category);

  return (
    <section className="fade-in" aria-labelledby="cast-title" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header>
        <h1 id="cast-title" className="screen-title">
          Cast your co-stars
        </h1>
        <p className="screen-sub">Choose a universe, then pick up to {max} characters.</p>
      </header>

      <div className="chips" role="toolbar" aria-label="Universe">
        <button type="button" className="chip" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
          All universes
        </button>
        {universes.map((c) => (
          <button key={c.id} type="button" className="chip" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>
            {c.name}
          </button>
        ))}
      </div>
      {activeCat?.tagline && <p className="muted small" style={{ marginTop: -8 }}>{activeCat.tagline}</p>}

      <label className="field">
        <span className="sr-only">Search characters</span>
        <input className="input search" type="search" placeholder="Search characters" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={40} />
      </label>

      <div className="panel" style={{ padding: 12 }} aria-live="polite">
        <div className="selected-tray">
          <strong style={{ fontSize: 14 }}>
            {selected.length} / {max} selected
          </strong>
          {selected.map((id) => {
            const c = library.characters.find((x) => x.id === id);
            if (!c) return null;
            return (
              <span key={id} className="tray-item">
                {c.name}
                <button type="button" onClick={() => toggle(id)} aria-label={`Remove ${c.name}`}>
                  <Icon name="close" />
                </button>
              </span>
            );
          })}
          {selected.length > 0 && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => onChange([])}>
              Clear all
            </button>
          )}
        </div>
        {atLimit && <p className="small muted" style={{ marginTop: 8 }}>That’s a full cast. Remove someone to pick another.</p>}
      </div>

      <div className="thumb-grid">
        {list.map((c) => {
          const on = selected.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              className="thumb is-character"
              aria-pressed={on}
              disabled={!on && atLimit}
              onClick={() => toggle(c.id)}
            >
              <img src={assetUrl(c.thumbnail)} alt="" loading="lazy" />
              {on && (
                <span className="tick" aria-hidden="true">
                  {selected.indexOf(c.id) + 1}
                </span>
              )}
              <span className="thumb-label">{c.name}</span>
            </button>
          );
        })}
      </div>
      {list.length === 0 && <p className="muted">No characters match. Try another universe or search.</p>}
    </section>
  );
}
