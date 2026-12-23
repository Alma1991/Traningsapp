import type { Data, Exercise, Session, Template } from './storage';
import { addActivity, type Activity } from './activities';
import { finishSession, followProgram, startProgramSession, type Program } from './programs';
import type { ProgramLink } from './programs';

const freeWorkoutName = 'Fritt träningspass';
export type WorkoutSelection = {kind:'free'} | {kind:'saved'; templateId:string} | ({kind:'program'} & ProgramLink)
 | {kind:'catalog'; program:Program; week:number; session:number};

export function selectedProgram(data: Data, selection: WorkoutSelection) {
 if (selection.kind === 'catalog') return data.programs.find(p => p.id === selection.program.id) ?? selection.program;
 if (selection.kind !== 'program') return;
 const run = data.runs.find(r => r.id === selection.runId && data.followedRunIds.includes(r.id));
 return data.programs.find(p => p.id === run?.programId);
}

export function workoutStartName(data: Data, selection: WorkoutSelection): string | undefined {
 if (selection.kind === 'free') return freeWorkoutName;
 if (selection.kind === 'saved') return data.templates.find(t => t.id === selection.templateId)?.name;
 const program = selectedProgram(data, selection);
 const week = program?.weeks[selection.week];
 const session = week?.sessions[selection.session];
 if (!session) return;
 return `${session.name} · ${program!.name}, ${week!.name}, pass ${selection.session+1}`;
}

export function confirmWorkoutStart(data: Data, selection: WorkoutSelection, displayedName: string): Data {
 if (data.active) return data;
 if (workoutStartName(data, selection) !== displayedName) throw new Error('Passet har ändrats. Välj det på nytt.');
 if (selection.kind === 'catalog') {
  const followed = followProgram(data,selection.program);
  const run = followed.runs.find(r => r.programId === selection.program.id && followed.followedRunIds.includes(r.id))!;
  return startProgramSession(followed,run.id,{week:selection.week,session:selection.session});
 }
 if (selection.kind === 'program') {
  const {runId, week, session} = selection;
  return startProgramSession(data,runId,{week,session});
 }
 return startWorkout(data,selection.kind === 'saved' ? data.templates.find(t => t.id === selection.templateId) : undefined);
}

export type WorkoutFinish = {sessionId: string; activity?: Activity};

// Keep a single timed activity out of IndexedDB until the user confirms.
export function confirmWorkoutFinish(data: Data, pending: WorkoutFinish): Data {
 const session = data.active;
 if (!session || session.id !== pending.sessionId) return data;
 const active = pending.activity ? addActivity(session, pending.activity) : session;
 return finishSession({...data, active});
}

export function startWorkout(data: Data, template?: Template): Data {
 if (data.active) return data;
 return {
  ...data,
  active: {
   id: crypto.randomUUID(),
   name: template?.name ?? freeWorkoutName,
   started: new Date().toISOString(),
   sets: [],
   exerciseIds: [...(template?.exercises ?? [])],
   exerciseScope: template ? 'selected' : 'library',
  },
 };
}

export function saveTemplate(data: Data, template: Template): Data {
 const templates = data.templates.some(t => t.id === template.id)
  ? data.templates.map(t => t.id === template.id ? template : t)
  : [...data.templates, template];
 return { ...data, templates };
}

export function workoutExercises(session: Session, library: Exercise[]) {
 const scope = session.exerciseScope ?? (session.program || session.name !== freeWorkoutName ? 'selected' : 'library');
 if (scope === 'library') return { choices: library, extras: [] };
 const selected = new Set([...session.exerciseIds, ...session.sets.map(set => set.exerciseId)]);
 const byId = new Map(library.map(exercise => [exercise.id, exercise]));
 return {
  choices: [...selected].map(id => byId.get(id)).filter(exercise => exercise !== undefined),
  extras: library.filter(exercise => !selected.has(exercise.id)),
 };
}

export function addWorkoutExercise(data: Data, exerciseId: string): Data {
 const active = data.active;
 if (!active || !workoutExercises(active, data.exercises).extras.some(exercise => exercise.id === exerciseId)) {
  return data;
 }
 return { ...data, active: { ...active, currentExerciseId: exerciseId, exerciseIds: [...active.exerciseIds, exerciseId] } };
}

export function currentExercise(session: Session, choices: Exercise[]) {
 const candidates = [session.currentExerciseId, session.sets.at(-1)?.exerciseId, session.exerciseIds[0]];
 return candidates.find(id => choices.some(e => e.id === id)) ?? '';
}

export function workoutProgress(session: Session, selected: string) {
 // A free workout only includes exercises used in this session, never the entire library.
 const counts = new Map<string, number>();
 for (const entry of [...session.sets, ...(session.activities ?? [])]) {
  counts.set(entry.exerciseId, (counts.get(entry.exerciseId) ?? 0) + 1);
 }
 const ids = [...new Set([...session.exerciseIds, ...counts.keys(), ...(selected ? [selected] : [])])];
 const exercises = ids.map(id => ({
  id, logged: counts.get(id) ?? 0,
  plan: session.planned?.find(e => e.exerciseId === id),
 }));
 // Without a set target, the first registered set counts the exercise once.
 const total = exercises.reduce((sum, e) => sum + (e.plan?.sets ?? 1), 0);
 const completed = exercises.reduce((sum, e) => sum + Math.min(e.logged, e.plan?.sets ?? 1), 0);
 return { position: ids.indexOf(selected) + 1, exercises, completed, total };
}
