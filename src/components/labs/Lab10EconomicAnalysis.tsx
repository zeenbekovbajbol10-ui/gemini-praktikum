import { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Download, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { DEFAULT_SALES_ROWS, LabMetadata, SalesRow } from '../../types/labs';
import { downloadTextFile } from '../../utils/labStorage';
import { LabChecklistCard } from '../LabChecklistCard';

interface GeminiSalesAnalysis {
  maxMonth: string;
  maxValue: number;
  minMonths: string[];
  minValue: number;
  averageRevenue: number;
  overallGrowthPct: number;
  monthlyChanges: Array<{ month: string; changePct: number }>;
  conclusions: string[];
  recommendations: string[];
}

interface Lab10Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab10EconomicAnalysis({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab10Props) {
  const [enterpriseName, setEnterpriseName] = useState('ОсОО «Тянь-Шань Логистика»');
  const [rows, setRows] = useState<SalesRow[]>(DEFAULT_SALES_ROWS);
  const [analysis, setAnalysis] = useState<GeminiSalesAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedWithExcel, setVerifiedWithExcel] = useState(false);

  // Deterministic Excel-equivalent verification calculations
  const exactStats = useMemo(() => {
    const revenues = rows.map((r) => r.revenue);
    const maxVal = Math.max(...revenues);
    const minVal = Math.min(...revenues);
    const maxMonths = rows.filter((r) => r.revenue === maxVal).map((r) => r.month);
    const minMonths = rows.filter((r) => r.revenue === minVal).map((r) => r.month);
    const totalRevenue = revenues.reduce((a, b) => a + b, 0);
    const avgRevenue = totalRevenue / rows.length;
    const first = rows[0]?.revenue || 1;
    const last = rows[rows.length - 1]?.revenue || 0;
    const overallGrowth = ((last - first) / first) * 100;
    const momChanges = rows.map((r, i) => {
      if (i === 0) return 0;
      const prev = rows[i - 1].revenue || 1;
      return ((r.revenue - prev) / prev) * 100;
    });
    return { maxVal, minVal, maxMonths, minMonths, totalRevenue, avgRevenue, overallGrowth, momChanges };
  }, [rows]);

  function handleCellChange(index: number, field: 'revenue' | 'units' | 'expenses', value: string) {
    const num = Number(value);
    if (Number.isNaN(num) || num < 0) return;
    setRows((prev) => prev.map((r, idx) => (idx === index ? { ...r, [field]: num } : r)));
    onCompleteTasks(['t1']);
  }

  async function handleAnalyze() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/lab10/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enterpriseName, rows }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось проанализировать данные.');
      setAnalysis(data);
      onCompleteTasks(['t1', 't2', 't3', 't4', 't5', 't6']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка анализа данных.');
    } finally {
      setLoading(false);
    }
  }

  function handleExportCsv() {
    const header = 'Месяц;Выручка (тыс. сом);Объём (ед.);Расходы (тыс. сом);Темп изменения (%)\n';
    const body = rows
      .map((r, i) => `${r.month};${r.revenue};${r.units};${r.expenses};${exactStats.momChanges[i].toFixed(1)}`)
      .join('\n');
    downloadTextFile('sales_12_months.csv', '\uFEFF' + header + body, 'text/csv;charset=utf-8');
  }

  function handleVerifyExcel() {
    setVerifiedWithExcel(true);
    onCompleteTasks(['t7']);
  }

  const maxChartVal = Math.max(...rows.map((r) => r.revenue), 1);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Table, SVG Chart & Analytical Report */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Показатели продаж за 12 месяцев</h3>
              <p className="text-xs text-slate-500">
                Вы можете редактировать любые числовые значения прямо в таблице перед отправкой в Gemini.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Экспорт CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setRows(DEFAULT_SALES_ROWS);
                  setAnalysis(null);
                  setVerifiedWithExcel(false);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Сброс
              </button>
            </div>
          </div>

          {/* Visual Bar Chart */}
          <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium text-slate-700">Динамика выручки (тыс. сом)</span>
              <span>Максимум выделен зелёным, минимум — красным</span>
            </div>
            <div className="grid h-40 grid-cols-12 items-end gap-2 pt-4">
              {rows.map((row) => {
                const heightPct = Math.max((row.revenue / maxChartVal) * 100, 8);
                const isMax = row.revenue === exactStats.maxVal;
                const isMin = row.revenue === exactStats.minVal;
                const barClass = isMax
                  ? 'bg-emerald-600'
                  : isMin
                    ? 'bg-red-500'
                    : 'bg-sky-600/85 hover:bg-sky-600';
                return (
                  <div key={row.month} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="font-mono text-[10px] text-slate-600 tabular-nums">{row.revenue}</span>
                    <div
                      className={`w-full rounded-t transition-all ${barClass}`}
                      style={{ height: `${heightPct}%` }}
                      title={`${row.month}: ${row.revenue} тыс. сом`}
                    />
                    <span className="text-[10px] text-slate-500 truncate max-w-full">
                      {row.month.slice(0, 3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Editable Table */}
          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Месяц</th>
                  <th className="py-2.5 px-3 font-medium">Выручка (тыс. сом)</th>
                  <th className="py-2.5 px-3 font-medium">Объём (ед.)</th>
                  <th className="py-2.5 px-3 font-medium">Расходы (тыс. сом)</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Прирост м/м</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, idx) => {
                  const mom = exactStats.momChanges[idx];
                  return (
                    <tr key={row.month} className="hover:bg-slate-50/60">
                      <td className="py-2 pr-3 font-medium text-slate-900">{row.month}</td>
                      <td className="py-1.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={row.revenue}
                          onChange={(e) => handleCellChange(idx, 'revenue', e.target.value)}
                          className="w-24 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={row.units}
                          onChange={(e) => handleCellChange(idx, 'units', e.target.value)}
                          className="w-20 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td className="py-1.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={row.expenses}
                          onChange={(e) => handleCellChange(idx, 'expenses', e.target.value)}
                          className="w-24 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-xs text-slate-900 tabular-nums focus:border-sky-500 focus:outline-none"
                        />
                      </td>
                      <td
                        className={`py-2 pl-3 text-right font-mono tabular-nums ${
                          idx === 0
                            ? 'text-slate-400'
                            : mom >= 0
                              ? 'text-emerald-700'
                              : 'text-red-700'
                        }`}
                      >
                        {idx === 0 ? '—' : `${mom >= 0 ? '+' : ''}${mom.toFixed(1)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Report & Excel Verification */}
        {analysis && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">Аналитический отчёт Gemini</h3>
              <button
                type="button"
                onClick={handleVerifyExcel}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  verifiedWithExcel
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {verifiedWithExcel ? 'Расчёты сверены с формулами' : 'Сверить с формулами (Excel)'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Максимум продаж</p>
                <p className="mt-1 text-base font-bold text-slate-900">{analysis.maxMonth}</p>
                <p className="font-mono text-xs text-emerald-700 tabular-nums">{analysis.maxValue} тыс. сом</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Минимум продаж</p>
                <p className="mt-1 text-base font-bold text-slate-900">{analysis.minMonths.join(', ')}</p>
                <p className="font-mono text-xs text-red-700 tabular-nums">{analysis.minValue} тыс. сом</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Средняя выручка</p>
                <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                  {analysis.averageRevenue.toFixed(1)}
                </p>
                <p className="text-xs text-slate-500">тыс. сом / мес</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500">Изменение за год</p>
                <p className="mt-1 font-mono text-base font-bold text-sky-700 tabular-nums">
                  {analysis.overallGrowthPct >= 0 ? '+' : ''}
                  {analysis.overallGrowthPct.toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500">Янв → Дек</p>
              </div>
            </div>

            {verifiedWithExcel && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-slate-800">
                <p className="font-semibold text-emerald-900">
                  Независимая проверка по формулам (=MAX, =MIN, =AVERAGE):
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 font-mono tabular-nums sm:grid-cols-2">
                  <div>MAX: {exactStats.maxMonths.join(', ')} ({exactStats.maxVal} тыс. сом)</div>
                  <div>MIN: {exactStats.minMonths.join(', ')} ({exactStats.minVal} тыс. сом)</div>
                  <div>AVERAGE: {exactStats.avgRevenue.toFixed(2)} тыс. сом</div>
                  <div>Темп роста (Дек/Янв): {exactStats.overallGrowth.toFixed(2)}%</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Аналитические выводы</h4>
                <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-600">
                  {analysis.conclusions.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-xs text-sky-600">0{idx + 1}.</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Рекомендации</h4>
                <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-600">
                  {analysis.recommendations.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-xs text-emerald-600">0{idx + 1}.</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-semibold text-slate-900">Параметры анализа</h3>
          </div>
          <div>
            <label htmlFor="enterprise-name" className="block text-xs font-medium text-slate-700">
              Название предприятия
            </label>
            <input
              id="enterprise-name"
              type="text"
              value={enterpriseName}
              onChange={(e) => setEnterpriseName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span>Суммарная выручка:</span>
              <span className="font-semibold text-slate-900">{exactStats.totalRevenue} тыс. сом</span>
            </div>
            <div className="flex justify-between">
              <span>Средняя (оценка):</span>
              <span className="font-semibold text-slate-900">{exactStats.avgRevenue.toFixed(1)} тыс. сом</span>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Передать таблицу в Gemini
          </button>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </section>

        <LabChecklistCard lab={lab} completedTasks={completedTasks} onToggleTask={onToggleTask} />
      </div>
    </div>
  );
}
