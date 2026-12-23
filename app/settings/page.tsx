'use client';

import { useLanguage } from '../LanguageContext';
import { useTestParameters } from '../TestParametersContext';
import {
  TestParameters,
  Operation,
  allOperations,
  numberOfResultsOptions,
  RoundingNearest,
  roundingNearestOptions,
  roundingAnswersOptions,
  ComparisonMode,
  comparisonModeOptions,
  OPERAND_LIMIT,
  defaultTestParameters,
} from '../testParameters';
import { translations } from '../translations';
import Link from 'next/link';
import { OperationToggle } from '../components/OperationToggle';
import { LanguageSelector } from '../components/LanguageSelector';
import { useTheme, ThemeMode, themeModes } from '../ThemeContext';
import { LightIcon, DarkIcon, SystemIcon } from '../components/ThemeIcons';
import React, { useState, useEffect, useMemo } from 'react';
import { OperationIcon } from '../components/OperationIcon';
import { Preset, presets } from '../presets';
import { findPreset, sharePath } from '../utils/shareLink';
import { useIsMounted } from '../utils/useIsMounted';

const actionButtonClass =
  'flex items-center justify-center px-6 py-3 rounded-full border-[3px] border-neo-ink box-shadow-hard font-bold transition-all';

const shareButtonClass =
  'w-full min-h-14 flex items-center justify-center px-4 py-3 rounded-full border-[3px] border-neo-ink box-shadow-hard font-bold text-base leading-tight text-center text-black transition-all';

type ActionStatus = 'idle' | 'success' | 'error';

const statusFill: Record<ActionStatus, string> = {
  idle: 'bg-neo-blue',
  success: 'bg-neo-green',
  error: 'bg-neo-red',
};

const toggleFill = (active: boolean) =>
  active ? 'bg-neo-orange text-black box-shadow-hard' : 'bg-neo-surface text-neo-ink hover:bg-neo-surface-muted';

const chipClass = (active: boolean) =>
  `px-4 py-2 rounded-full border-[3px] border-neo-ink font-bold transition-all ${toggleFill(active)}`;

const presetClass = (active: boolean) =>
  `flex flex-col items-start gap-0.5 px-3 py-2 rounded-2xl border-[3px] border-neo-ink font-bold text-left transition-all ${toggleFill(active)}`;

const frameClass =
  'fixed inset-4 sm:inset-6 md:inset-8 bg-neo-pink dark:bg-neo-surface border-4 border-neo-ink shadow-hard rounded-neo overflow-y-auto';

const cardClass =
  'p-4 sm:p-6 md:p-8 rounded-2xl bg-neo-surface dark:bg-neo-ground border-4 border-neo-ink box-shadow-hard w-full max-w-md mb-6 sm:mb-8';

const sectionTitleClass = 'text-2xl font-bold mb-5 text-neo-ink';
const groupTitleClass = 'text-xl font-semibold mb-3 text-neo-ink';
const fieldLabelClass = 'block text-neo-ink font-bold mb-2';
const subLabelClass = 'block text-neo-ink-muted text-sm font-bold mb-1';
const numberInputClass =
  'w-full h-12 px-3 rounded-xl bg-neo-surface-muted text-neo-ink text-lg font-bold border-[3px] border-neo-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-neo-blue';


interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label }) => (
  <label className="relative inline-flex items-center cursor-pointer">
    <input type="checkbox" checked={checked} onChange={onChange} className="sr-only peer" />
    <span
      aria-hidden="true"
      className="relative shrink-0 w-14 h-8 rounded-full border-[3px] border-neo-ink bg-neo-surface-muted transition-colors peer-checked:bg-neo-green peer-focus-visible:ring-4 peer-focus-visible:ring-neo-blue after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:h-5 after:w-5 after:rounded-full after:bg-neo-ink after:transition-transform peer-checked:after:translate-x-6"
    />
    <span className="ml-3 text-neo-ink font-bold">{label}</span>
  </label>
);

const settingKeys = Object.keys(defaultTestParameters);
const fingerprint = (settings: TestParameters) => JSON.stringify(settings, settingKeys);

const themeIcons: Record<ThemeMode, React.FC> = {
  light: LightIcon,
  dark: DarkIcon,
  system: SystemIcon,
};

export default function Settings() {
  const { language, setLanguage } = useLanguage();
  const { themeMode, setThemeMode } = useTheme();
  const { testParameters, setTestParameters, loadedFromUrl, saveFailed } = useTestParameters();
  const t = translations[language];
  const [tooltip, setTooltip] = useState<string | null>(null);

  const [draft, setDraft] = useState<TestParameters>(testParameters);
  const [shareTooltip, setShareTooltip] = useState<boolean>(false);
  const [shareResult, setShareResult] = useState<{ path: string; method: 'share' | 'copy' } | null>(null);
  const isMounted = useIsMounted();
  const [syncedParameters, setSyncedParameters] = useState<TestParameters>(testParameters);

  if (syncedParameters !== testParameters) {
    setSyncedParameters(testParameters);
    setDraft(testParameters);
  }

  const updateDraft = (changes: Partial<TestParameters>) => setDraft((current) => ({ ...current, ...changes }));

  const handleOperationToggle = (operation: Operation) => {
    if (!draft.operations.includes(operation)) {
      updateDraft({ operations: [...draft.operations, operation] });
    } else if (draft.operations.length > 1) {
      updateDraft({ operations: draft.operations.filter(op => op !== operation) });
    }
  };

  const handleRoundingNearestToggle = (nearest: RoundingNearest) => {
    if (!draft.roundingNearest.includes(nearest)) {
      updateDraft({ roundingNearest: roundingNearestOptions.filter(n => n === nearest || draft.roundingNearest.includes(n)) });
    } else if (draft.roundingNearest.length > 1) {
      updateDraft({ roundingNearest: draft.roundingNearest.filter(n => n !== nearest) });
    }
  };

  const handleComparisonModeToggle = (mode: ComparisonMode) => {
    if (!draft.comparisonModes.includes(mode)) {
      updateDraft({ comparisonModes: [...draft.comparisonModes, mode] });
    } else if (draft.comparisonModes.length > 1) {
      updateDraft({ comparisonModes: draft.comparisonModes.filter(m => m !== mode) });
    }
  };

  const applyPreset = (preset: Preset) => updateDraft(preset.content);

  const currentSettings = useMemo<TestParameters>(() => ({
    ...draft,
    firstOperandMin: Math.min(draft.firstOperandMin, draft.firstOperandMax),
    firstOperandMax: Math.max(draft.firstOperandMin, draft.firstOperandMax),
    secondOperandMin: Math.min(draft.secondOperandMin, draft.secondOperandMax),
    secondOperandMax: Math.max(draft.secondOperandMin, draft.secondOperandMax),
    resultMax: draft.resultMax !== null && draft.resultMax >= 1 ? draft.resultMax : null,
  }), [draft]);

  const currentFingerprint = useMemo(() => fingerprint(currentSettings), [currentSettings]);
  const storedFingerprint = useMemo(() => fingerprint(testParameters), [testParameters]);
  const sharedPath = useMemo(() => sharePath(currentSettings), [currentSettings]);
  const activePreset = useMemo(() => findPreset(currentSettings), [currentSettings]);
  const saveStatus: ActionStatus = storedFingerprint !== currentFingerprint ? 'idle' : saveFailed ? 'error' : 'success';
  const shareStatus: ActionStatus = shareResult?.path === sharedPath ? 'success' : 'idle';

  useEffect(() => {
    if (currentFingerprint !== storedFingerprint) setTestParameters(currentSettings);
  }, [currentFingerprint, storedFingerprint, currentSettings, setTestParameters]);

  const fallbackCopy = (text: string, path: string) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
    if (copied) {
      setShareResult({ path, method: 'copy' });
    } else {
      window.prompt('Copy this URL:', text);
    }
  };

  const copyShareUrl = (shareUrl: string, path: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl)
        .then(() => setShareResult({ path, method: 'copy' }))
        .catch(() => fallbackCopy(shareUrl, path));
    } else {
      fallbackCopy(shareUrl, path);
    }
  };

  const handleShareSettings = () => {
    const path = sharedPath;
    const shareUrl = `${window.location.origin}${path}`;
    const shareData: ShareData = { title: t.title, url: shareUrl };

    if (typeof navigator.share === 'function' && (navigator.canShare?.(shareData) ?? true)) {
      navigator.share(shareData)
        .then(() => setShareResult({ path, method: 'share' }))
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          copyShareUrl(shareUrl, path);
        });
    } else {
      copyShareUrl(shareUrl, path);
    }
  };

  if (!isMounted) return <div className={frameClass} />;

  return (
    <div className={frameClass}>
      <div
        data-testid="settings-header"
        className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 bg-neo-pink dark:bg-neo-surface border-b-4 border-neo-ink"
      >
        <h1 className="text-2xl sm:text-3xl font-black text-neo-ink truncate">
          {t.settings}
        </h1>

        <div className="flex items-center gap-3 shrink-0">
          <p
            role="status"
            aria-live="polite"
            data-testid="autosave-status"
            data-status={saveStatus}
            className={`flex items-center gap-1.5 h-10 px-3 rounded-full border-[3px] border-neo-ink text-sm font-bold text-black ${saveStatus === 'error' ? 'bg-neo-red' : 'bg-neo-green'}`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d={saveStatus === 'error' ? 'M12 8v5m0 4h.01' : 'M5 13l4 4L19 7'} />
            </svg>
            <span className="max-sm:sr-only">{saveStatus === 'error' ? t.saveFailed : t.autoSaved}</span>
          </p>

          <div className="relative" data-testid="settings-close">
            <Link
              href="/"
              className="h-12 w-12 bg-neo-surface text-neo-ink border-4 border-neo-ink box-shadow-hard rounded-2xl hover:bg-neo-surface-muted flex items-center justify-center"
              onMouseEnter={() => setTooltip('close')}
              onMouseLeave={() => setTooltip(null)}
              aria-label={t.backToGame}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </Link>
            {tooltip === 'close' && (
              <div className="absolute right-0 top-full mt-2 bg-neo-ink text-neo-ground px-3 py-1 rounded-xl text-base font-bold whitespace-nowrap">
                {t.backToGame}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-start py-6 sm:py-8 p-4 sm:p-6 md:p-8">
        {loadedFromUrl && (
          <div className="mb-6 w-full max-w-md px-4 py-3 bg-neo-blue text-black font-bold rounded-xl border-[3px] border-neo-ink box-shadow-hard">
            <p className="text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 inline-block mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t.loadedFromUrl}
            </p>
          </div>
        )}

        <div className={cardClass}>
          <h2 className={sectionTitleClass}>{t.languageSettings}</h2>

          <LanguageSelector
            language={language}
            setLanguage={setLanguage}
            ariaLabel={t.selectLanguage}
          />
        </div>

        <div className={cardClass}>
          <h2 className={sectionTitleClass}>{t.themeSettings}</h2>

          <div className="flex flex-wrap gap-2" role="group" aria-label={t.themeSettings}>
            {themeModes.map((mode) => {
              const Icon = themeIcons[mode];
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setThemeMode(mode)}
                  aria-pressed={themeMode === mode}
                  className={`${chipClass(themeMode === mode)} flex items-center gap-2`}
                >
                  <Icon />
                  {t[`${mode}Theme`]}
                </button>
              );
            })}
          </div>
        </div>

        <div className={cardClass}>
          <h2 className={sectionTitleClass}>{t.teacherSettings}</h2>

          <div className="mb-6">
            <h3 className={groupTitleClass}>{t.presets}</h3>

            <div className="grid grid-cols-2 gap-3" role="group" aria-label={t.presets} data-testid="presets">
              {presets.map((preset) => {
                const active = activePreset?.slug === preset.slug;
                return (
                  <button
                    key={preset.slug}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    aria-pressed={active}
                    aria-label={`${preset.content.operations.map((operation) => t[operation]).join(' + ')}: ${preset.label}`}
                    data-preset={preset.slug}
                    className={presetClass(active)}
                  >
                    <span className="flex flex-wrap items-center gap-x-1.5 text-lg leading-tight">
                      {preset.content.operations.map((operation) => (
                        <OperationIcon key={operation} operation={operation} className="w-5 h-5 shrink-0" />
                      ))}
                      <span className="tabular-nums whitespace-nowrap">{preset.label}</span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums whitespace-nowrap opacity-70">
                      {preset.example}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-6">
            <h3 className={groupTitleClass}>{t.operandSettings}</h3>

            <div className="mb-4">
              <label className={fieldLabelClass}>{t.firstOperandRange}</label>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className={subLabelClass}>{t.min}</label>
                  <input
                    type="number"
                    value={draft.firstOperandMin}
                    onChange={(e) => updateDraft({ firstOperandMin: parseInt(e.target.value) || 0 })}
                    min="0"
                    max={OPERAND_LIMIT}
                    className={numberInputClass}
                  />
                </div>
                <div className="flex-1">
                  <label className={subLabelClass}>{t.max}</label>
                  <input
                    type="number"
                    value={draft.firstOperandMax}
                    onChange={(e) => updateDraft({ firstOperandMax: parseInt(e.target.value) || 0 })}
                    min="0"
                    max={OPERAND_LIMIT}
                    className={numberInputClass}
                  />
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label className={fieldLabelClass}>{t.secondOperandRange}</label>
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className={subLabelClass}>{t.min}</label>
                  <input
                    type="number"
                    value={draft.secondOperandMin}
                    onChange={(e) => updateDraft({ secondOperandMin: parseInt(e.target.value) || 0 })}
                    min="0"
                    max={OPERAND_LIMIT}
                    className={numberInputClass}
                  />
                </div>
                <div className="flex-1">
                  <label className={subLabelClass}>{t.max}</label>
                  <input
                    type="number"
                    value={draft.secondOperandMax}
                    onChange={(e) => updateDraft({ secondOperandMax: parseInt(e.target.value) || 0 })}
                    min="0"
                    max={OPERAND_LIMIT}
                    className={numberInputClass}
                  />
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label className={fieldLabelClass} htmlFor="result-max">{t.resultMax}</label>
              <input
                id="result-max"
                type="number"
                inputMode="numeric"
                value={draft.resultMax ?? ''}
                onChange={(e) => updateDraft({ resultMax: parseInt(e.target.value) || null })}
                min="1"
                placeholder={t.noLimit}
                className={`${numberInputClass} placeholder:text-neo-ink-muted placeholder:font-semibold`}
              />
            </div>
          </div>

          <div className="mb-6">
            <h3 className={groupTitleClass}>{t.operationSettings}</h3>

            <OperationToggle
              options={allOperations}
              selected={draft.operations}
              onToggle={handleOperationToggle}
              className="grid grid-cols-3 gap-3 mb-4"
              activeOverlayClass={null}
              showLabels
              renderButtonClass={(_op, active) => `${chipClass(active)} flex flex-col items-center justify-center gap-1 py-2 px-2`}
            />
          </div>

          {draft.operations.includes('rounding') && (
            <div className="mb-6" data-testid="rounding-settings">
              <h3 className={groupTitleClass}>{t.roundingSettings}</h3>

              <div className="mb-4">
                <label className={fieldLabelClass}>{t.roundToNearest}</label>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t.roundToNearest}>
                  {roundingNearestOptions.map((nearest) => (
                    <button
                      key={nearest}
                      type="button"
                      onClick={() => handleRoundingNearestToggle(nearest)}
                      aria-pressed={draft.roundingNearest.includes(nearest)}
                      className={chipClass(draft.roundingNearest.includes(nearest))}
                    >
                      {nearest}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <label className={fieldLabelClass}>{t.roundingAnswers}</label>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t.roundingAnswers}>
                  {roundingAnswersOptions.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => updateDraft({ roundingAnswers: count })}
                      aria-pressed={draft.roundingAnswers === count}
                      className={chipClass(draft.roundingAnswers === count)}
                    >
                      {count === 2 ? t.roundingAnswersTwo : t.roundingAnswersFour}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4 flex items-center">
                <ToggleSwitch
                  checked={draft.roundingNumberLine}
                  onChange={() => updateDraft({ roundingNumberLine: !draft.roundingNumberLine })}
                  label={t.showNumberLine}
                />
              </div>
            </div>
          )}

          {draft.operations.includes('comparison') && (
            <div className="mb-6" data-testid="comparison-settings">
              <h3 className={groupTitleClass}>{t.comparisonSettings}</h3>

              <div className="mb-4">
                <label className={fieldLabelClass}>{t.compareWhat}</label>
                <div className="flex flex-wrap gap-2" role="group" aria-label={t.compareWhat}>
                  {comparisonModeOptions.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleComparisonModeToggle(mode)}
                      aria-pressed={draft.comparisonModes.includes(mode)}
                      className={chipClass(draft.comparisonModes.includes(mode))}
                    >
                      {mode === 'numbers' ? t.compareNumbers : t.compareSums}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h3 className={groupTitleClass}>{t.resultOptions}</h3>

            <div className="mb-4">
              <label className={fieldLabelClass}>{t.numberOfResults}</label>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t.numberOfResults}>
                {numberOfResultsOptions.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => updateDraft({ numberOfResults: count })}
                    aria-pressed={draft.numberOfResults === count}
                    className={`${chipClass(draft.numberOfResults === count)} min-w-12`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4 flex items-center">
              <ToggleSwitch
                checked={draft.sortResults}
                onChange={() => updateDraft({ sortResults: !draft.sortResults })}
                label={draft.sortResults ? t.sortResultsDescription : t.randomizeResults}
              />
            </div>
          </div>

          <p className={subLabelClass}>{t.shareLink}</p>
          <p
            data-testid="share-link"
            className="mb-4 px-3 py-2 rounded-xl bg-neo-surface-muted text-neo-ink text-base font-bold border-[3px] border-neo-ink break-all select-all"
          >
            {window.location.host}{sharedPath}
          </p>

          <div className="relative">
              <button
                onClick={handleShareSettings}
                onMouseEnter={() => setShareTooltip(true)}
                onMouseLeave={() => setShareTooltip(false)}
                data-status={shareStatus}
                aria-live="polite"
                className={`${shareButtonClass} ${statusFill[shareStatus]}`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="h-5 w-5 mr-2 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                {shareStatus === 'success' ? (shareResult?.method === 'share' ? t.shared : t.copied) : t.shareSettings}
              </button>

              {shareTooltip && shareStatus !== 'success' && (
                <div className="absolute right-0 top-full mt-3 z-10 bg-neo-ink text-neo-ground px-3 py-1 rounded-xl text-base font-bold whitespace-nowrap">
                  {t.shareSettingsTooltip}
                </div>
              )}
          </div>
        </div>

        <div className="mt-4 flex justify-center mb-8">
          <Link
            href="/"
            className={`${actionButtonClass} bg-neo-surface text-neo-ink`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
            </svg>
            {t.backToGame}
          </Link>
        </div>
      </div>
    </div>
  );
}
