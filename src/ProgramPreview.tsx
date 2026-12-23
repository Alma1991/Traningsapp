import React from 'react';
import { activityKind, activityTarget } from './activities';
import type { ProgramSession } from './programs';
import type { Guide, WodPlan } from './wod';

export function blockTarget(p: WodPlan) {
 if (p.format === 'Intervaller') return `${p.rounds} × ${p.workSeconds} s · ${p.restSeconds} s vila`;
 if (p.format === 'EMOM') return `${p.minutes} min · byt varje minut`;
 return p.rounds ? `${p.rounds} varv · max ${p.minutes} min` : `${p.minutes} min`;
}

export function WodInstructions({plan}: {plan: WodPlan}) {
 return <div className="wod-plan">
  <ol>{plan.moves.map((move,i) => <li key={i}>{move}</li>)}</ol>
  <p>{plan.instructions}</p>
  <p><b>Enklare alternativ</b> · {plan.scale}</p>
 </div>;
}

export function GuideInfo({guide}: {guide: Guide}) {
 return <>
  <h4>Uppvärmning · {guide.warmupMinutes} min</h4>
  <p>{guide.warmup}</p>
  <h4>{guide.mainTitle} · {guide.mainMinutes} min</h4>
  <p>{guide.coaching}</p>
 </>;
}

export function ProgramPreview({session:s}: {session: ProgramSession}) {
 return <div className="program-preview">
  {s.guide && <GuideInfo guide={s.guide}/>}
  {s.roundsShownInSource !== undefined && <p>{s.roundsShownInSource} varv enligt källan · Målen visas som angivna.</p>}
  <ol>{s.exercises.map((e,i) => {
   const kind = activityKind(e.name);
   const reps = e.totalReps;
   const even = reps && reps % e.sets === 0 && (!e.repsPerSet || e.repsPerSet.every(n=>n===reps/e.sets));
   const target = kind ? activityTarget(e.sets,kind)
    : even ? `${e.sets} × ${reps/e.sets} reps · ${reps} totalt`
    : `${e.sets} set · ${reps === null ? 'Repetitionsmål saknas' : reps+' reps totalt · '+(e.repsPerSet?.join(' / ') ?? 'fördelning ej angiven')}`;
   return <li key={i}><strong>{e.name}</strong> · {target}{e.cue && <p>{e.cue}</p>}</li>;
  })}</ol>
  {s.wod && <>
   {s.guide && <p>Ta {s.guide.transitionMinutes} min för att ställa i ordning och prova stationerna.</p>}
   <div className="preview-wod">
    <strong>WOD · {s.wod.format} · {s.wod.name}</strong>
    <p>{blockTarget(s.wod)}</p>
    <WodInstructions plan={s.wod}/>
   </div>
   {s.guide && <p>Nedvarvning · {s.guide.cooldownMinutes} min. {s.guide.cooldown}</p>}
  </>}
 </div>;
}
