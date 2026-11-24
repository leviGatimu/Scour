'use client';
// Editable search. The sentence and the needs form stay editable before, during and after work.
// Every edit creates a new needsVersion; responses for older versions or superseded runs are discarded,
// and in-flight requests are aborted (design: Search transition contract).
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_REQUEST_TEXT } from '@/domain/basic-reader';
import type { EducationLevel } from '@/domain/catalogue';
import {
  canonicalNeedsSchema,
  emptyNeeds,
  missingEssentials,
  needsContentKey,
  type CanonicalNeeds,
  type ClarificationField,
} from '@/domain/needs';
import { api, describeFailure, type InterpretResponse, type SearchResponse } from '@/lib/api';
import { takeHandoff, type Handoff } from '@/lib/search-handoff';
import { Button } from '../ui/button';
import { GuideMark } from '../ui/guide';
import { Icon } from '../ui/icon';
import { Notice } from '../ui/notice';
import { NeedsEditor, type AreaChoice } from './needs-editor';
import { SearchResults } from './search-results';

type Phase = 'idle' | 'reading' | 'searching' | 'done' | 'cancelled' | 'error';

const STATE_KEY = 'scour.search.state.v1';

const SEARCH_TTL_MS = 30 * 60 * 1000;
interface Saved {
  expiresAt: number;
  text: string;
  needs: CanonicalNeeds;
  hadResults: boolean;
}

function loadSaved(): Saved | null {
  try {
    const raw = window.sessionStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Saved;
    if (!Number.isFinite(v.expiresAt) || v.expiresAt < Date.now()) {
      window.sessionStorage.removeItem(STATE_KEY);
      return null;
    }
    const parsed = canonicalNeedsSchema.safeParse(v.needs);
    return typeof v.text === 'string' && v.text.length <= MAX_REQUEST_TEXT && parsed.success
      ? { ...v, needs: parsed.data }
      : null;
  } catch {
    return null;
  }
}

export function SearchWorkspace({
  areas,
  initialLevel,
}: {
  areas: AreaChoice[];
  initialLevel: EducationLevel | null;
}) {
  const [text, setText] = useState('');
  const [needs, setNeeds] = useState<CanonicalNeeds>(() => ({ ...emptyNeeds(1), level: initialLevel }));
  const [phase, setPhase] = useState<Phase>('idle');
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [extractor, setExtractor] = useState<InterpretResponse['extractor'] | null>(null);
  const [budgetHint, setBudgetHint] = useState<InterpretResponse['budgetHint']>(null);
  const [error, setError] = useState<{
    message: string;
    retryable: boolean;
    during: 'reading' | 'searching';
  } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [textError, setTextError] = useState('');
  const [editorKey, setEditorKey] = useState(0);

  const controller = useRef<AbortController | null>(null);
  const handoffRef = useRef<Handoff | null | undefined>(undefined);
  const runToken = useRef(0);
  // Source of truth for "the latest needs" inside async callbacks; updated together with setNeeds.
  const needsRef = useRef(needs);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const startRun = () => {
    controller.current?.abort();
    controller.current = new AbortController();
    runToken.current += 1;
    return { token: runToken.current, signal: controller.current.signal };
  };
  const isCurrent = (token: number) => token === runToken.current;

  const runSearch = useCallback(async (target: CanonicalNeeds) => {
    const { token, signal } = startRun();
    setPhase('searching');
    setError(null);
    setFieldErrors({});
    try {
      const res = await api.search(target, signal);
      // Discard anything that is not for the latest run AND the latest needs version.
      if (!isCurrent(token) || res.needsVersion !== needsRef.current.needsVersion) return;
      setResponse(res);
      setPhase('done');
      requestAnimationFrame(() => headingRef.current?.focus());
    } catch (err) {
      if (!isCurrent(token)) return;
      const f = describeFailure(err);
      if (f.aborted) return;
      const body = (err as { body?: { fieldErrors?: { field: string; message: string }[] } }).body;
      if (body?.fieldErrors?.length) {
        setFieldErrors(
          Object.fromEntries(
            body.fieldErrors.map((e) => [e.field.replace(/^needs\./, '').split('.')[0]!, e.message]),
          ),
        );
      }
      setError({ message: f.message, retryable: f.retryable, during: 'searching' });
      setPhase('error');
    }
  }, []);

  const readSentence = useCallback(
    async (sentence: string) => {
      const value = sentence.trim();
      if (value.length < 3) {
        setTextError('Describe the school you need in a few words, or fill in the needs below.');
        return;
      }
      const nextVersion = needsRef.current.needsVersion + 1;
      const { token, signal } = startRun();
      setPhase('reading');
      setError(null);
      setResponse(null);
      try {
        const res = await api.interpret(value, nextVersion, signal);
        if (!isCurrent(token)) return;
        const next = { ...res.needs, needsVersion: nextVersion, partialAcknowledgedForVersion: null };
        needsRef.current = next;
        setNeeds(next);
        setExtractor(res.extractor);
        setBudgetHint(res.budgetHint);
        setEditorKey((k) => k + 1);
        await runSearch(next);
      } catch (err) {
        if (!isCurrent(token)) return;
        const f = describeFailure(err);
        if (f.aborted) return;
        // Reader/AI failure: guided needs remain fully usable (FR15).
        setError({ message: f.message, retryable: f.retryable, during: 'reading' });
        setPhase('error');
      }
    },
    [runSearch],
  );

  // Restore: a handoff from home/guided entry wins; otherwise this tab's previous state.
  // sessionStorage is only readable after hydration, so restoring state here (once) is intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    // takeHandoff deletes the stored copy, so keep it on the instance: Strict Mode's simulated remount
    // aborts the first request (cleanup below) and must be able to start it again.
    if (handoffRef.current === undefined) handoffRef.current = takeHandoff();
    const handoff = handoffRef.current;
    if (handoff?.kind === 'text') {
      setText(handoff.text);
      void readSentence(handoff.text);
      return;
    }
    if (handoff?.kind === 'needs') {
      const next = { ...handoff.needs, needsVersion: 1, partialAcknowledgedForVersion: null };
      needsRef.current = next;
      setNeeds(next);
      setEditorKey((k) => k + 1);
      void runSearch(next);
      return;
    }
    const saved = loadSaved();
    if (saved && !initialLevel) {
      setText(saved.text);
      needsRef.current = saved.needs;
      setNeeds(saved.needs);
      setEditorKey((k) => k + 1);
      // A completed search is cheap and deterministic to repeat; a cancelled or unfinished one stays idle.
      if (saved.hadResults) void runSearch(saved.needs);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STATE_KEY,
        JSON.stringify({
          expiresAt: Date.now() + SEARCH_TTL_MS,
          text,
          needs,
          hadResults: phase === 'done',
        } satisfies Saved),
      );
    } catch {
      // Storage unavailable; state still works in this page view.
    }
  }, [text, needs, phase]);

  const editNeeds = (patch: Partial<CanonicalNeeds>) => {
    const candidate = { ...needsRef.current, ...patch };
    if (needsContentKey(candidate) === needsContentKey(needsRef.current)) return;
    // A real edit: new version, earlier partial consent no longer applies, older work is invalid.
    const next = {
      ...candidate,
      needsVersion: needsRef.current.needsVersion + 1,
      partialAcknowledgedForVersion: null,
    };
    needsRef.current = next;
    setNeeds(next);
    if (phase === 'reading' || phase === 'searching') {
      startRun(); // abort and invalidate the in-flight run
      setPhase('idle');
    }
    if (response) setPhase('idle');
    setFieldErrors({});
  };

  const cancel = () => {
    startRun();
    setPhase('cancelled');
  };

  const acknowledge = () => {
    const next = { ...needsRef.current, partialAcknowledgedForVersion: needsRef.current.needsVersion };
    needsRef.current = next;
    setNeeds(next);
    void runSearch(next);
  };

  const focusEditor = () => {
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    editorRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], select, input')?.focus();
  };

  const busy = phase === 'reading' || phase === 'searching';
  const responseIsCurrent = response && response.needsVersion === needs.needsVersion;
  const missing: ClarificationField[] =
    response?.status === 'needs_clarification' && responseIsCurrent ? missingEssentials(needs) : [];
  const statusText =
    phase === 'reading'
      ? 'Reading your request…'
      : phase === 'searching'
        ? 'Checking published schools against your needs…'
        : phase === 'cancelled'
          ? 'Search cancelled. Your request is kept.'
          : phase === 'done' && responseIsCurrent
            ? 'Results updated.'
            : '';

  return (
    <>
      <div className="bg-cream">
        <div className="container-page grid items-end gap-6 pt-8 pb-8 md:grid-cols-[minmax(0,1fr)_auto] md:pb-10">
          <form
            className="min-w-0"
            onSubmit={(e) => {
              e.preventDefault();
              void readSentence(text);
            }}
          >
            <h1 className="text-[clamp(28px,3.6vw,44px)]">
              <label htmlFor="search-request">Describe the school you’re looking for</label>
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-7 text-muted">
              Write it your way. Scour shows what it understood, checks published facts and says plainly what
              still needs a school&apos;s confirmation.
            </p>
            <div className="mt-5 flex flex-col gap-3 rounded-[20px] border border-line bg-field p-3 shadow-[0_12px_32px_-24px_rgba(16,46,67,0.5)] sm:flex-row sm:items-end">
              <textarea
                id="search-request"
                rows={2}
                maxLength={MAX_REQUEST_TEXT}
                value={text}
                onChange={(e) => {
                  startRun();
                  const next = {
                    ...needsRef.current,
                    needsVersion: needsRef.current.needsVersion + 1,
                    partialAcknowledgedForVersion: null,
                  };
                  needsRef.current = next;
                  setNeeds(next);
                  setPhase('idle');
                  setText(e.target.value);
                  setTextError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    void readSentence(text);
                  }
                }}
                aria-describedby="search-request-help"
                aria-invalid={textError ? true : undefined}
                placeholder="e.g. A day secondary school in Gasabo under 250,000 RWF per term, with learning support"
                className="min-h-16 w-full resize-y border-0 bg-transparent px-2 py-2 text-[15px] focus:border-0"
              />
              {busy ? (
                <Button onClick={cancel} className="sm:w-40">
                  Cancel
                </Button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[14px] bg-coral px-6 font-extrabold text-on-coral hover:bg-coral-hover sm:w-44"
                >
                  <Icon name="search" /> {response ? 'Update search' : 'Search'}
                </button>
              )}
            </div>
            <p id="search-request-help" className="mt-2 text-xs text-muted">
              {text.length}/{MAX_REQUEST_TEXT} characters · Ctrl+Enter to search · Leave out names and
              personal details; they aren’t needed.
            </p>
            {textError && (
              <p role="alert" className="mt-1 text-sm font-bold text-stop-ink">
                {textError}
              </p>
            )}
            {extractor && !extractor.live && (
              <p className="mt-2 text-xs font-bold text-warn-ink">{extractor.label}</p>
            )}
          </form>
          <GuideMark size={120} tile className="hidden -rotate-3 md:grid" />
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {statusText}
      </p>

      <div className="container-page grid gap-10 py-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <div className="order-2 grid min-w-0 gap-6 lg:order-2">
          {busy && (
            <div
              className="flex flex-col items-center gap-3 rounded-[20px] bg-soft/50 py-10 text-center"
              aria-hidden="true"
            >
              <GuideMark size={88} tile className="motion-safe:animate-pulse" />
              <p className="font-heading text-lg font-black">{statusText}</p>
            </div>
          )}

          {phase === 'cancelled' && (
            <Notice tone="info">
              Search cancelled. Your request and needs are kept: edit them or search again.
            </Notice>
          )}

          {error && phase === 'error' && (
            <Notice
              tone="error"
              role="alert"
              title={
                error.during === 'reading'
                  ? 'We couldn’t read your request'
                  : 'We couldn’t complete the search'
              }
            >
              <p>{error.message}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {error.retryable && (
                  <Button
                    onClick={() =>
                      error.during === 'reading' ? readSentence(text) : runSearch(needsRef.current)
                    }
                  >
                    Try again
                  </Button>
                )}
                {error.during === 'reading' && (
                  <Button onClick={focusEditor}>Fill in your needs instead</Button>
                )}
              </div>
            </Notice>
          )}

          {response && !responseIsCurrent && !busy && (
            <Notice tone="info" title="Your needs changed">
              Earlier results no longer match your needs.{' '}
              <button
                type="button"
                className="font-extrabold underline"
                onClick={() => runSearch(needsRef.current)}
              >
                Update results
              </button>
            </Notice>
          )}

          {response && responseIsCurrent && !busy && (
            <SearchResults
              ref={headingRef}
              response={response}
              onAcknowledge={acknowledge}
              onEdit={focusEditor}
            />
          )}

          {!response && !busy && phase !== 'error' && (
            <div className="grid gap-4 rounded-[20px] border border-dashed border-field-line bg-field p-6 md:p-8">
              <p className="font-heading text-xl font-black">Your results will appear here</p>
              <p className="max-w-xl text-sm leading-6 text-muted">
                Describe the school above, or set your level, area and budget in <strong>Your needs</strong>.
                Scour only checks published facts and never widens your area or raises your budget for you.
              </p>
              <ul className="grid gap-2 text-sm sm:grid-cols-3">
                {['Level and area first', 'Budget per term or year', 'Day or boarding'].map((t, i) => (
                  <li key={t} className="flex items-center gap-2 rounded-[12px] bg-soft/60 px-3 py-2">
                    <span className="grid size-6 place-items-center rounded-full bg-teal text-xs font-black text-white">
                      {i + 1}
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <section
          aria-labelledby="needs-heading"
          ref={editorRef}
          className="order-3 min-w-0 scroll-mt-28 lg:order-1"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="needs-heading" className="text-xl">
                Your needs
              </h2>
              <p className="text-sm text-muted">
                Check what we understood. Nothing changes unless you change it.
              </p>
            </div>
          </div>
          <div className="mt-4">
            <NeedsEditor
              needs={needs}
              areas={areas}
              missing={missing}
              fieldErrors={fieldErrors}
              budgetHint={budgetHint}
              resetKey={editorKey}
              onChange={editNeeds}
            />
          </div>
          <Button
            variant="teal"
            disabled={busy}
            onClick={() => runSearch(needsRef.current)}
            className="mt-4 w-full"
          >
            {response ? 'Update results' : 'Search with these needs'}
          </Button>
        </section>
      </div>
    </>
  );
}
