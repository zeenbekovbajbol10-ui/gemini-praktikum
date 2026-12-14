import { LabId } from '../types/labs';

const STORAGE_KEY = 'gemini_practicum_progress_v1';

export type ProgressMap = Record<LabId, Record<string, boolean>>;

const DEFAULT_PROGRESS: ProgressMap = {
  lab8: {},
  lab9: {},
  lab10: {},
  lab11: {},
  lab12: {},
  lab13: {},
  lab14: {},
  final: {},
};

export function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw) as Partial<ProgressMap>;
    return {
      lab8: parsed.lab8 ?? {},
      lab9: parsed.lab9 ?? {},
      lab10: parsed.lab10 ?? {},
      lab11: parsed.lab11 ?? {},
      lab12: parsed.lab12 ?? {},
      lab13: parsed.lab13 ?? {},
      lab14: parsed.lab14 ?? {},
      final: parsed.final ?? {},
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: ProgressMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/html;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
