import { activityKind, activityTarget } from './activities';
import React, { useEffect, useState } from 'react';
import { elapsedSeconds, formatDuration } from './sessions';
import type { Session } from './storage';
import type { PlannedExercise } from './programs';
import type { workoutProgress } from './workouts';

export function WorkoutTimer({started}: {started: string}) {
 const [seconds, setSeconds] = useState(() => elapsedSeconds(started));
 useEffect(() => {
  const refresh = () => setSeconds(elapsedSeconds(started));
  refresh();
  const interval = window.setInterval(refresh, 1000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  return () => {
   window.clearInterval(interval);
   document.removeEventListener('visibilitychange', refresh);
   window.removeEventListener('pageshow', refresh);
  };
 }, [started]);
 return <time role="timer" aria-label="Passets längd">{formatDuration(seconds)}</time>;
}

function target(plan: PlannedExercise) {
 const {sets, totalReps, repsPerSet} = plan;
 const kind = activityKind(plan.name);
 if (kind) return activityTarget(sets, kind);
 if (totalReps === null) return `${sets} set · Repetitionsmål saknas`;
 if (totalReps % sets === 0 && (!repsPerSet || repsPerSet.every(n => n === totalReps / sets))) {
  return `${sets} set × ${totalReps / sets} reps · ${totalReps} reps totalt`;
 }
 const distribution = repsPerSet?.join(' / ');
 return `${sets} set · ${totalReps} reps totalt · ${distribution ? distribution + ' reps per set' : 'Ingen fördelning angiven'}`;
}

type Progress = ReturnType<typeof workoutProgress>;

export function WorkoutStatus({session, progress, name}: {session: Session; progress: Progress; name: string}) {
 const {exercises, position, completed, total} = progress;
 const current = exercises[position - 1];
 const kind = activityKind(name);
 const single = kind && exercises.length === 1;
 const label = single && total > 1 && kind === 'cardio' ? 'intervaller' :
  kind || session.activities?.length ? 'moment i passet' : session.planned ? 'set i passet' : total === 1 ? 'övning med set' : 'övningar med set';
 return <div className="workout-status">
  <div className="row">
   <strong>{position ? `Övning ${position} av ${exercises.length}` : 'Fritt pass'}</strong>
   <WorkoutTimer started={session.started}/>
  </div>
  <h2>{current ? name : 'Välj en övning'}</h2>
  {current?.plan && !single && <p>{target(current.plan)}<br/>{current.logged} av {current.plan.sets} {kind ? 'klara' : 'set i övningen'}</p>}
  {current?.plan?.cue && <p className="exercise-cue">{current.plan.cue}</p>}
  <progress aria-label={label} value={completed} max={total || 1}/>
  <small>{single && total === 1 ? (completed ? 'Klar' : 'Pågår') : total ? `${completed} av ${total} ${label}` : 'Inga registrerade set ännu'}</small>
 </div>;
}

export function ExerciseList({progress, exerciseName, select, busy}: {
 progress: Progress; exerciseName: (id: string) => string; select: (id: string) => void; busy: boolean;
}) {
 if (!progress.exercises.length) return null;
 return <section className="card exercise-list">
  <h2>Övningar i passet</h2>
  {progress.exercises.map(({id, plan, logged}, i) => {
   const active = i + 1 === progress.position;
   return <button type="button" key={id} disabled={busy} aria-current={active ? 'step' : undefined}
    onClick={() => select(id)}>
    <span className="row"><b>{i + 1}. {exerciseName(id)}</b>{active && <strong>Aktiv</strong>}</span>
    {plan && <small>{target(plan)}</small>}
    <small>{activityKind(exerciseName(id)) ? `${logged} klara` : `${logged} ${logged === 1 ? 'registrerat' : 'registrerade'} set`}</small>
   </button>;
  })}
 </section>;
}
