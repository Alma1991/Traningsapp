import type { Data, Session } from './storage';

export type RunningResult = { distanceKm: number; durationSeconds: number };

export function isRunningResult(result: RunningResult): boolean {
 return !!result && Number.isFinite(result.distanceKm) && result.distanceKm > 0
  && Number.isSafeInteger(result.durationSeconds) && result.durationSeconds > 0
  && Number.isSafeInteger(Math.round(result.durationSeconds / result.distanceKm));
}

export function parsePositiveDecimal(value: string) {
 const normalized = value.trim().replace(',', '.');
 if (!/^(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return;
 const number = Number(normalized);
 if (Number.isFinite(number) && number > 0) return number;
}

export function parseDuration(hours: string, minutes: string, seconds: string) {
 if (![hours, minutes, seconds].every(v => /^\d*$/.test(v)) || +minutes > 59 || +seconds > 59) return;
 const duration = +hours * 3600 + +minutes * 60 + +seconds;
 if (Number.isSafeInteger(duration) && duration > 0) return duration;
}

export function parseRunning(distance: string, hours: string, minutes: string, seconds: string): RunningResult | undefined {
 const distanceKm = parsePositiveDecimal(distance);
 const durationSeconds = parseDuration(hours, minutes, seconds);
 if (!distanceKm || !durationSeconds) return;
 const result = {distanceKm, durationSeconds};
 if (isRunningResult(result)) return result;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatPace(result: RunningResult): string {
 const pace = Math.round(result.durationSeconds / result.distanceKm);
 return `${Math.floor(pace / 60)}:${pad(pace % 60)} min/km`;
}

export function formatDuration(seconds: number): string {
 return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(':');
}

export function elapsedSeconds(started: string, now = Date.now()): number {
 return Math.max(0, Math.floor((now - Date.parse(started)) / 1000));
}

export function recordRunning(data: Data, running: RunningResult, now = Date.now()): Data {
 const start = new Date(now - running.durationSeconds * 1000);
 if (!isRunningResult(running) || !Number.isFinite(start.getTime())) throw new Error('Kontrollera distans och tid.');
 const session: Session = {
  id: crypto.randomUUID(), name: 'Löpning', running,
  started: start.toISOString(), finished: new Date(now).toISOString(),
  sets: [], exerciseIds: [],
 };
 return { ...data, sessions: [...data.sessions, session] };
}

export function removeSession(data: Data, target: Session): Data {
 if (!target.finished) return data.active?.id === target.id ? { ...data, active: null } : data;

 const index = data.sessions.findIndex(s => s.id === target.id && s.finished === target.finished);
 if (index < 0) return data;
 const session = data.sessions[index];
 const sessions = data.sessions.filter((_, i) => i !== index);
 const program = session.program;
 if (!program) return { ...data, sessions };

 const runs = data.runs.map(run => {
  if (run.id !== program.runId) return run;
  if (!run.completed.some(c => c.sessionId === session.id)) return run;
  const other = sessions.find(s => s.program?.runId === run.id && s.program.week === program.week && s.program.session === program.session);
  if (other) return {...run, completed:run.completed.map(c => c.sessionId === session.id
   ? {...c,sessionId:other.id,date:other.finished!} : c)};
  const { finished, ...rest } = run;
  return { ...rest, completed: run.completed.filter(c => c.sessionId !== session.id) };
 });
 return { ...data, sessions, runs };
}
