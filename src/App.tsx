import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ConfirmDialog } from './components/Dialog';
import { Icon } from './components/Icon';
import { ConsentDialog, PrivacyDialog } from './components/Privacy';
import { PORTRAIT_ID, editorReducer, initialEditorState } from './features/composition/state';
import { loadLibrary } from './services/assets/manifest';
import type { ExportResult } from './services/export/exportImage';
import { releaseAllLocalImages, releaseLocalImage } from './services/image/localImages';
import { BackgroundScreen } from './screens/BackgroundScreen';
import { CastScreen } from './screens/CastScreen';
import { DoneScreen } from './screens/DoneScreen';
import { EditorScreen } from './screens/EditorScreen';
import { PortraitScreen } from './screens/PortraitScreen';
import { PreviewScreen } from './screens/PreviewScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import type { AssetLibrary, BackgroundState, LocalImage } from './types';

type Step = 'welcome' | 'portrait' | 'background' | 'cast' | 'editor' | 'preview' | 'done';
const PROGRESS: Step[] = ['portrait', 'background', 'cast', 'editor', 'preview'];
const PROGRESS_LABEL: Record<string, string> = { portrait: 'Photo', background: 'Scene', cast: 'Cast', editor: 'Direct', preview: 'Final cut' };

function guardStep(s: Step, has: { consent: boolean; hasResult: boolean; hasPortrait: boolean; hasBackground: boolean }): Step {
  if (s === 'welcome') return s;
  if (!has.consent) return 'welcome';
  if (s === 'done' && !has.hasResult) s = 'preview';
  if ((s === 'editor' || s === 'preview' || s === 'done') && !has.hasPortrait) return 'portrait';
  if ((s === 'editor' || s === 'preview' || s === 'done') && !has.hasBackground) return 'background';
  return s;
}

export default function App() {
  const [library, setLibrary] = useState<AssetLibrary | null>(null);
  const [libError, setLibError] = useState('');
  const [rawStep, setStepState] = useState<Step>('welcome');
  const [returnTo, setReturnTo] = useState<Step | null>(null);
  const [editor, dispatch] = useReducer(editorReducer, undefined, initialEditorState);
  const [castIds, setCastIds] = useState<string[]>([]);
  const [result, setResult] = useState<ExportResult | null>(null);
  const [saved, setSaved] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const comp = editor.present;
  const portrait = comp.layers.find((l) => l.id === PORTRAIT_ID);

  useEffect(() => {
    loadLibrary()
      .then(setLibrary)
      .catch(() => setLibError('The FILMYVERSE sets could not be loaded. Please check your connection and reload the page.'));
  }, []);

  // Steps that need data the session does not have fall back to an earlier step.
  const guard = useCallback(
    (s: Step): Step => guardStep(s, { consent, hasResult: !!result, hasPortrait: !!portrait, hasBackground: !!comp.background.source }),
    [consent, result, portrait, comp.background.source],
  );

  // Navigation records the requested step; the render-time guard decides what can
  // actually be shown, using the latest state (avoids stale-closure redirects).
  const go = useCallback(
    (s: Step, opts: { push?: boolean } = {}) => {
      setStepState(s);
      if (opts.push !== false) history.pushState({ step: s }, '');
      // Move focus to the new screen for keyboard and screen-reader users.
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0 });
        mainRef.current?.focus({ preventScroll: true });
      });
    },
    [],
  );

  // Phone back button moves between steps instead of leaving the app.
  useEffect(() => {
    history.replaceState({ step: 'welcome' }, '');
    const onPop = (e: PopStateEvent) => {
      const s = (e.state?.step as Step | undefined) ?? 'welcome';
      setStepState((cur) => (cur === 'done' && s === 'preview' ? 'preview' : s));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // If history took us somewhere the session cannot show yet, show the right step instead.
  const step = guard(rawStep);

  useEffect(() => {
    const clear = () => releaseAllLocalImages();
    window.addEventListener('pagehide', clear);
    return () => window.removeEventListener('pagehide', clear);
  }, []);

  const afterSub = (fallback: Step) => {
    const r = returnTo;
    setReturnTo(null);
    go(r ?? fallback);
  };

  const onPortrait = (img: LocalImage) => {
    if (portrait && portrait.ref !== img.key) releaseLocalImage(portrait.ref);
    dispatch({ type: 'setPortrait', key: img.key });
    afterSub('background');
  };

  const onBackground = (source: BackgroundState['source']) => {
    const old = comp.background.source;
    if (old?.type === 'local' && !(source?.type === 'local' && source.key === old.key)) releaseLocalImage(old.key);
    dispatch({ type: 'setBackground', source });
  };

  const openCast = (from: Step | null) => {
    setCastIds(comp.layers.filter((l) => l.kind === 'character').map((l) => l.ref));
    setReturnTo(from);
    go('cast');
  };

  const finishCast = () => {
    if (!library) return;
    const selected = castIds.map((id) => library.characters.find((c) => c.id === id)).filter((c) => c !== undefined);
    dispatch({ type: 'syncCharacters', selected });
    afterSub('editor');
  };

  const resetSession = () => {
    setConfirmReset(false);
    releaseAllLocalImages();
    dispatch({ type: 'reset' });
    setCastIds([]);
    setResult(null);
    setSaved(false);
    setReturnTo(null);
    setConsent(false);
    setStepState('welcome');
    history.replaceState({ step: 'welcome' }, '');
  };

  const sub = (s: Step, from: Step) => () => {
    if (s === 'cast') return openCast(from);
    setReturnTo(from);
    go(s);
  };

  const stepIndex = PROGRESS.indexOf(step);

  return (
    <div className="shell">
      {step !== 'welcome' && (
        <header className="topbar">
          {step !== 'done' && (
            <button type="button" className="btn icon-btn btn-ghost" onClick={() => history.back()} aria-label="Back">
              <Icon name="back" />
            </button>
          )}
          <span className="wordmark" aria-label="FILMYVERSE">
            FILMYVERSE
          </span>
          {stepIndex >= 0 && (
            <ol className="steps" aria-label={`Step ${stepIndex + 1} of ${PROGRESS.length}: ${PROGRESS_LABEL[step]}`}>
              {PROGRESS.map((s, i) => (
                <li key={s} data-state={i < stepIndex ? 'done' : i === stepIndex ? 'current' : 'todo'}>
                  <span className="sr-only">{PROGRESS_LABEL[s]}</span>
                </li>
              ))}
            </ol>
          )}
        </header>
      )}

      <main className="main" ref={mainRef} tabIndex={-1} style={{ outline: 'none' }}>
        {step === 'welcome' && (
          <WelcomeScreen
            loading={!library && !libError}
            error={libError}
            onPrivacy={() => setShowPrivacy(true)}
            onStart={() => (consent ? go('portrait') : setShowConsent(true))}
          />
        )}
        {step === 'portrait' && <PortraitScreen onDone={onPortrait} />}
        {step === 'background' && library && <BackgroundScreen library={library} current={comp.background.source} onSelect={onBackground} />}
        {step === 'cast' && library && <CastScreen library={library} selected={castIds} onChange={setCastIds} />}
        {step === 'editor' && library && (
          <EditorScreen
            comp={comp}
            canUndo={editor.past.length > 0}
            library={library}
            dispatch={dispatch}
            onChangePortrait={sub('portrait', 'editor')}
            onChangeBackground={sub('background', 'editor')}
            onChangeCast={sub('cast', 'editor')}
          />
        )}
        {step === 'preview' && library && (
          <PreviewScreen
            comp={comp}
            library={library}
            onEdit={() => go('editor')}
            onChangePortrait={sub('portrait', 'preview')}
            onChangeBackground={sub('background', 'preview')}
            onChangeCast={sub('cast', 'preview')}
            onGenerated={(r) => {
              setResult(r);
              setSaved(false);
              go('done');
            }}
          />
        )}
        {step === 'done' && result && <DoneScreen result={result} onSaved={() => setSaved(true)} onCreateAnother={() => (saved ? resetSession() : setConfirmReset(true))} />}
      </main>

      {step === 'portrait' && returnTo && portrait && (
        <div className="actionbar">
          <button type="button" className="btn" onClick={() => afterSub('editor')}>
            Keep my current photo
          </button>
        </div>
      )}
      {step === 'background' && (
        <div className="actionbar">
          <button type="button" className="btn btn-primary" disabled={!comp.background.source} onClick={() => afterSub('cast')} data-testid="next">
            {comp.background.source ? (returnTo ? 'Done' : 'Next: cast') : 'Choose a scene to continue'}
          </button>
        </div>
      )}
      {step === 'cast' && (
        <div className="actionbar">
          <button type="button" className="btn btn-primary" onClick={finishCast} data-testid="next">
            {castIds.length ? (returnTo ? 'Done' : `Next: direct (${castIds.length})`) : 'Continue without characters'}
          </button>
        </div>
      )}
      {step === 'editor' && (
        <div className="actionbar">
          <button type="button" className="btn btn-primary" onClick={() => go('preview')} data-testid="next">
            Preview poster
          </button>
        </div>
      )}

      <ConsentDialog
        open={showConsent}
        onClose={() => setShowConsent(false)}
        onAgree={() => {
          setConsent(true);
          setShowConsent(false);
          setStepState('portrait');
          history.pushState({ step: 'portrait' }, '');
        }}
      />
      <PrivacyDialog open={showPrivacy} onClose={() => setShowPrivacy(false)} />
      <ConfirmDialog
        open={confirmReset}
        title="Start a new poster?"
        body="You haven’t downloaded or shared this poster yet. Starting again will clear it from this browser."
        confirmLabel="Clear and start again"
        onConfirm={resetSession}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
