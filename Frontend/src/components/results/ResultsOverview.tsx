/**
 * ResultsOverview.tsx
 *
 * Top panel for the Results & Discussion page.
 * Provides:
 *   - Project selector (dropdown)
 *   - Experiment selector (dropdown)
 *   - Run selector (dropdown)
 *   - Auto-generated factual Discussion Summary based strictly on real measured values
 */

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, FlaskConical, BarChart3 } from 'lucide-react';
import { projectApi } from '../../services/projectApi';
import type { Project } from '../../services/projectApi';
import { experimentApi } from '../../services/experimentApi';
import type { ExperimentOut, ExperimentDetailOut, ExperimentRunOut } from '../../services/experimentApi';
import { resultsApi } from '../../services/resultsApi';
import type { ComparisonResponse, RefinementHistoryResponse } from '../../services/resultsApi';

interface Props {
  selectedProjectId: string;
  selectedExperimentId: string;
  selectedRunId: string;
  onProjectChange: (id: string) => void;
  onExperimentChange: (id: string) => void;
  onRunChange: (id: string) => void;
  comparisonData: ComparisonResponse | null;
  historyData: RefinementHistoryResponse | null;
  onGenerateGraphs?: (projectId: string, experimentId: string, runId: string) => void;
  isGeneratingGraphs?: boolean;
}

function buildDiscussionSummary(
  comp: ComparisonResponse | null,
  hist: RefinementHistoryResponse | null,
): string | null {
  if (!comp?.has_data || comp.status === 'insufficient_data') return null;

  const s = comp.single_llm;
  const m = comp.multi_llm;

  const pct = (v: number | null | undefined) => (v == null ? 'not measured' : `${v.toFixed(1)}%`);
  const iterCount = (hist?.iterations?.length ?? 1) - 1;

  let summary =
    `The multi-LLM configuration achieved ${pct(m.line_coverage)} line coverage ` +
    `compared with ${pct(s.line_coverage)} for the single-LLM configuration. ` +
    `Branch coverage changed from ${pct(s.branch_coverage)} to ${pct(m.branch_coverage)}. `;

  if (s.mutation_score != null || m.mutation_score != null) {
    summary +=
      `The mutation score changed from ${pct(s.mutation_score)} ` +
      `to ${pct(m.mutation_score)}. `;
  }

  if (iterCount > 0) {
    summary += `These results were obtained after ${iterCount} refinement iteration${iterCount !== 1 ? 's' : ''}.`;
  }

  return summary;
}

export const ResultsOverview: React.FC<Props> = ({
  selectedProjectId,
  selectedExperimentId,
  selectedRunId,
  onProjectChange,
  onExperimentChange,
  onRunChange,
  comparisonData,
  historyData,
  onGenerateGraphs,
  isGeneratingGraphs,
}) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [experiments, setExperiments] = useState<ExperimentOut[]>([]);
  const [runs, setRuns] = useState<ExperimentRunOut[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingExperiments, setLoadingExperiments] = useState(false);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [isAutoGeneratingExp, setIsAutoGeneratingExp] = useState(false);
  const [genProgress, setGenProgress] = useState(0);
  const [genStage, setGenStage] = useState('');
  const [genError, setGenError] = useState<string | null>(null);

  // Stable refs so callbacks never need to be in dep arrays
  const onProjectChangeRef = useRef(onProjectChange);
  const onExperimentChangeRef = useRef(onExperimentChange);
  const onRunChangeRef = useRef(onRunChange);
  useEffect(() => { onProjectChangeRef.current = onProjectChange; });
  useEffect(() => { onExperimentChangeRef.current = onExperimentChange; });
  useEffect(() => { onRunChangeRef.current = onRunChange; });

  // Load projects once
  useEffect(() => {
    setLoadingProjects(true);
    projectApi
      .list()
      .then((r) => {
        setProjects(r.projects);
        if (r.projects.length > 0 && !selectedProjectId) {
          onProjectChangeRef.current(r.projects[0].id);
        }
      })
      .catch(console.warn)
      .finally(() => setLoadingProjects(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload experiments ONLY when selectedProjectId changes
  useEffect(() => {
    if (!selectedProjectId) {
      setExperiments([]);
      setRuns([]);
      return;
    }
    setLoadingExperiments(true);
    experimentApi
      .list(selectedProjectId)
      .then((exps) => {
        setExperiments(exps);
        if (exps.length > 0) {
          // Keep current selection if valid in new project, otherwise pick first
          if (!exps.some((e) => e.id === selectedExperimentId)) {
            onExperimentChangeRef.current(exps[0].id);
          }
        } else {
          onExperimentChangeRef.current('');
          setRuns([]);
          onRunChangeRef.current('');
        }
      })
      .catch(console.warn)
      .finally(() => setLoadingExperiments(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProjectId]);

  // Reload runs ONLY when selectedExperimentId changes
  useEffect(() => {
    if (!selectedExperimentId) {
      setRuns([]);
      return;
    }
    setLoadingRuns(true);
    experimentApi
      .get(selectedExperimentId)
      .then((detail: ExperimentDetailOut) => {
        const multiRuns = (detail.runs || []).filter((r) => r.iteration > 0);
        setRuns(multiRuns);
        if (multiRuns.length > 0) {
          // Keep current selection if valid, otherwise select latest refinement run
          if (!multiRuns.some((r) => r.id === selectedRunId)) {
            onRunChangeRef.current(multiRuns[multiRuns.length - 1].id);
          }
        } else {
          onRunChangeRef.current('');
        }
      })
      .catch(console.warn)
      .finally(() => setLoadingRuns(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExperimentId]);

  const handleGenerateClick = async () => {
    if (!selectedProjectId) return;
    setGenError(null);
    setGenProgress(0);

    if (experiments.length === 0) {
      setIsAutoGeneratingExp(true);
      setGenStage('Running Single-LLM vs Multi-LLM benchmark...');
      const timer = setInterval(() => {
        setGenProgress((prev) => {
          const next = prev < 30 ? prev + 6 : prev < 70 ? prev + 3 : prev < 94 ? prev + 1 : 94;
          if (next < 30) setGenStage('Generating Single-LLM baseline tests...');
          else if (next < 70) setGenStage('Compiling & measuring JaCoCo + PIT mutation...');
          else setGenStage('Running Multi-LLM refinement & plotting graphs...');
          return next;
        });
      }, 400);

      try {
        await resultsApi.seedBenchmark(selectedProjectId);
        const updatedExps = await experimentApi.list(selectedProjectId);
        setExperiments(updatedExps);
        if (updatedExps.length > 0) {
          const newExpId = updatedExps[0].id;
          onExperimentChange(newExpId);
          const detail = await experimentApi.get(newExpId);
          const multiRuns = (detail.runs || []).filter((r) => r.iteration > 0);
          setRuns(multiRuns);
          const newRunId = multiRuns.length > 0 ? multiRuns[multiRuns.length - 1].id : '';
          if (newRunId) onRunChange(newRunId);
          clearInterval(timer);
          setGenProgress(100);
          setGenStage('Graphs generated!');
          onGenerateGraphs?.(selectedProjectId, newExpId, newRunId);
          await new Promise((r) => setTimeout(r, 400));
        }
      } catch (err: unknown) {
        clearInterval(timer);
        const msg = err instanceof Error ? err.message : 'Failed to generate project benchmark graphs.';
        setGenError(msg);
      } finally {
        clearInterval(timer);
        setIsAutoGeneratingExp(false);
      }
      return;
    }

    setIsAutoGeneratingExp(true);
    setGenStage('Loading project metrics...');
    const quickTimer = setInterval(() => {
      setGenProgress((prev) => (prev < 90 ? prev + 15 : 90));
    }, 80);
    try {
      onGenerateGraphs?.(selectedProjectId, selectedExperimentId, selectedRunId);
      await new Promise((r) => setTimeout(r, 420));
      clearInterval(quickTimer);
      setGenProgress(100);
      setGenStage('Graphs ready!');
      await new Promise((r) => setTimeout(r, 250));
    } finally {
      clearInterval(quickTimer);
      setIsAutoGeneratingExp(false);
    }
  };

  const discussion = buildDiscussionSummary(comparisonData, historyData);

  const selectClass =
    'w-full h-10 rounded-xl bg-slate-50/70 hover:bg-white dark:bg-[#0a0f1a] dark:hover:bg-[#0f1625] border border-slate-200 dark:border-slate-700/60 ' +
    'hover:border-cyan-400/70 dark:hover:border-cyan-500/50 text-slate-800 dark:text-slate-200 text-xs font-medium px-3.5 ' +
    'focus:outline-none focus:bg-white focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-500 transition-all duration-200 ease-out cursor-pointer shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <div className="bg-white dark:bg-[#0d1117] border border-slate-200/90 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-sm dark:shadow-lg dark:shadow-black/20 space-y-5 transition-all duration-200">
      {/* Header with Title & Generate Graphs CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/70 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200/80 dark:border-cyan-500/25 flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Experiment Selection
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Select Project, Experiment, and Run to display factual research data
            </p>
          </div>
        </div>

        <button
          id="generate-graphs-btn"
          type="button"
          onClick={handleGenerateClick}
          disabled={!selectedProjectId || isGeneratingGraphs || isAutoGeneratingExp}
          className="shrink-0 h-10 inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 dark:from-cyan-500 dark:via-teal-500 dark:to-emerald-500 dark:hover:from-cyan-400 dark:hover:to-emerald-400 text-white dark:text-slate-950 font-bold text-xs shadow-md shadow-cyan-600/20 hover:shadow-lg hover:shadow-cyan-500/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 whitespace-nowrap"
        >
          {isGeneratingGraphs || isAutoGeneratingExp ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {isAutoGeneratingExp ? `Generating... ${genProgress}%` : 'Generating…'}
              </span>
            </>
          ) : (
            <>
              <BarChart3 className="w-4 h-4" />
              <span>Generate Graphs</span>
            </>
          )}
        </button>
      </div>

      {/* Selectors: Spacious 3-column grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        {/* Project Selector */}
        <div className="min-w-0 flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Project
          </label>
          {loadingProjects ? (
            <div className="h-10 flex items-center gap-2 text-slate-400 text-xs px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />
              Loading…
            </div>
          ) : (
            <select
              id="results-project-select"
              value={selectedProjectId}
              onChange={(e) => onProjectChange(e.target.value)}
              className={selectClass}
            >
              <option value="">— Select project —</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Experiment Selector */}
        <div className="min-w-0 flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Experiment
          </label>
          {loadingExperiments ? (
            <div className="h-10 flex items-center gap-2 text-slate-400 text-xs px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />
              Loading…
            </div>
          ) : (
            <select
              id="results-experiment-select"
              value={selectedExperimentId}
              onChange={(e) => onExperimentChange(e.target.value)}
              disabled={!selectedProjectId}
              className={selectClass}
            >
              <option value="">
                {experiments.length === 0 ? '— No experiments found —' : '— Select experiment —'}
              </option>
              {experiments.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.name} ({exp.configuration} · {exp.status})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Run Selector */}
        <div className="min-w-0 flex flex-col gap-1.5">
          <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Run (Multi-LLM)
          </label>
          {loadingRuns ? (
            <div className="h-10 flex items-center gap-2 text-slate-400 text-xs px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />
              Loading…
            </div>
          ) : (
            <select
              id="results-run-select"
              value={selectedRunId}
              onChange={(e) => onRunChange(e.target.value)}
              disabled={!selectedExperimentId || runs.length === 0}
              className={selectClass}
            >
              <option value="">
                {runs.length === 0
                  ? '— Single-LLM Baseline (No Refinement) —'
                  : '— Select refinement run —'}
              </option>
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  Iteration {r.iteration} ({r.provider}/{r.model}) · {r.status}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Live 0% - 100% Graph Generation Progress */}
      {isAutoGeneratingExp && (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-cyan-200 dark:border-cyan-800/50 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-cyan-700 dark:text-cyan-300 font-semibold flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />
              {genStage || 'Generating graphs...'}
            </span>
            <span className="text-cyan-700 dark:text-cyan-400 font-bold tabular-nums">{genProgress}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 via-cyan-500 to-emerald-500 transition-all duration-300 ease-out"
              style={{ width: `${genProgress}%` }}
            />
          </div>
        </div>
      )}

      {genError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs">
          {genError}
        </div>
      )}

      {/* Identifiers display */}
      {selectedExperimentId && (
        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-600 border-t border-slate-200 dark:border-slate-800/50 pt-3 flex flex-wrap gap-x-4 gap-y-1">
          <span>
            <span className="text-slate-400 dark:text-slate-500">Experiment ID: </span>
            <span className="text-slate-600 dark:text-slate-400 break-all">{selectedExperimentId}</span>
          </span>
          {selectedRunId && (
            <span>
              <span className="text-slate-400 dark:text-slate-500">Run ID: </span>
              <span className="text-slate-600 dark:text-slate-400 break-all">{selectedRunId}</span>
            </span>
          )}
        </div>
      )}

      {/* Discussion Summary */}
      {discussion && (
        <div className="rounded-xl bg-gradient-to-br from-slate-50 to-slate-100/60 dark:from-slate-800/40 dark:to-slate-900/40 border border-slate-200/90 dark:border-slate-700/40 border-l-4 border-l-cyan-500 p-4 space-y-2 transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-600/60">
          <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-700 dark:text-cyan-400">
            Discussion Summary
          </p>
          <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">{discussion}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-500 italic">
            Values derived exclusively from measured experimental data. No inferences made.
          </p>
        </div>
      )}
    </div>
  );
};
