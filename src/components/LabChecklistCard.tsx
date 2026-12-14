import { CheckCircle2, Circle } from 'lucide-react';
import { LabMetadata } from '../types/labs';

interface LabChecklistCardProps {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
}

export function LabChecklistCard({ lab, completedTasks, onToggleTask }: LabChecklistCardProps) {
  const doneCount = lab.tasks.filter((t) => completedTasks[t.id]).length;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3">
        <h3 className="text-sm font-semibold text-slate-900">Задания работы {lab.number}</h3>
        <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
          {doneCount}/{lab.tasks.length} выполнено
        </span>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600">
        <span className="font-semibold text-slate-800">Цель:</span> {lab.goal}
      </p>

      <ul className="mt-4 space-y-2">
        {lab.tasks.map((task) => {
          const checked = Boolean(completedTasks[task.id]);
          return (
            <li key={task.id}>
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                  checked
                    ? 'bg-emerald-50/70 text-slate-800 hover:bg-emerald-50'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {checked ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                )}
                <span className={checked ? 'font-medium text-slate-900' : ''}>{task.label}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="font-medium text-slate-700">Ожидаемый результат:</span> {lab.resultLabel}
      </div>
    </section>
  );
}
