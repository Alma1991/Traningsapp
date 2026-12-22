import type { Session } from './storage';
import { formatDuration, formatPace, parsePositiveDecimal, parseDuration } from './sessions';

export type ActivityKind = 'cardio' | 'hold' | 'carry';
export type Activity = ActivityValues & { id: string; exerciseId: string };
export type ActivityValues = {
 durationSeconds?: number;
 distanceKm?: number;
 weight?: number;
};

// Older saved programs and active sessions only have the exercise name.
// A missing repetition target alone does not distinguish cardio from strength.
export function activityKind(name: string): ActivityKind | undefined {
 switch (name.trim().toLowerCase()) {
  case 'promenad':
  case 'löpning':
  case 'roddmaskin':
  case 'sicksack-sprint': return 'cardio';
  case 'hängande l-sit':
  case 'statiskt håll i ringar': return 'hold';
  case 'farmers walk':
  case 'waiters walk med kettlebell': return 'carry';
 }
}

export function validActivity(kind: ActivityKind | undefined, values: ActivityValues) {
 const {durationSeconds, distanceKm, weight} = values;
 if (!kind || (durationSeconds === undefined && distanceKm === undefined)) return false;
 if (durationSeconds !== undefined && (!Number.isSafeInteger(durationSeconds) || durationSeconds <= 0)) return false;
 if (distanceKm !== undefined && (kind === 'hold' || !Number.isFinite(distanceKm) || distanceKm <= 0)) return false;
 if (durationSeconds && distanceKm && !Number.isSafeInteger(Math.round(durationSeconds / distanceKm))) return false;
 return weight === undefined || (kind === 'carry' && Number.isFinite(weight) && weight >= 0);
}

export function parseActivity(kind: ActivityKind, time: string[] | number, distance: string, weight: string) {
 const manual = Array.isArray(time);
 const durationSeconds = manual ? parseDuration(time[0], time[1], time[2]) : time;
 const distanceKm = parsePositiveDecimal(distance);
 const kg = weight.trim() === '0' ? 0 : parsePositiveDecimal(weight);
 if (manual && time.some(Boolean) && !durationSeconds) return;
 if ((distance.trim() && !distanceKm) || (weight.trim() && kg === undefined)) return;
 const values = {durationSeconds, distanceKm, weight: kg};
 if (validActivity(kind, values)) return values;
}

export function addActivity(session: Session, entry: Activity): Session {
 return {
  ...session, currentExerciseId: entry.exerciseId,
  exerciseIds: [...new Set([...session.exerciseIds, entry.exerciseId])],
  activities: [...(session.activities ?? []), entry],
 };
}

export function showPace(name: string) {
 return ['löpning', 'promenad'].includes(name.trim().toLowerCase());
}

export function activityDetails(entry: Activity, name: string) {
 const {durationSeconds, distanceKm, weight} = entry;
 const details = [];
 if (durationSeconds) details.push(formatDuration(durationSeconds));
 if (distanceKm) details.push(String(distanceKm).replace('.', ',') + ' km');
 if (weight !== undefined) details.push(String(weight).replace('.', ',') + ' kg');
 if (durationSeconds && distanceKm && showPace(name)) {
  details.push(formatPace({durationSeconds, distanceKm}));
 }
 return details.join(' · ');
}

export function activityTarget(count: number, kind: ActivityKind) {
 if (kind === 'hold') return `${count} set på tid`;
 if (kind === 'carry') return count === 1 ? '1 sträcka' : `${count} sträckor`;
 return count === 1 ? 'Tid eller distans' : `${count} intervaller · tid eller distans`;
}
