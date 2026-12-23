import React, { useEffect, useState } from 'react';
import { blockTarget, WodInstructions } from './ProgramPreview';
import { WorkoutTimer } from './WorkoutStatus';
import { clockText, countLimit, countUnit, sameWod, scoreWod, wodClock, wodScore, type WodState } from './wod';
import type { Session } from './storage';
import { parseDuration } from './sessions';

export function WodHistory({session, history}: {session: Session; history: Session[]}) {
 const w = session.wod!;
 const previous = history.filter(s => s.id !== session.id && s.wod?.result && sameWod(w.plan,s.wod.plan)
  && (!session.finished || s.finished! < session.finished));
 return <>
  {w.result && <div className="wod-result">
   <strong>{w.plan.format} · {w.plan.name}</strong>
   <b>{wodScore(w)}</b>{w.result.note && <p>{w.result.note}</p>}
  </div>}
  {previous.length > 0 && <details className="comparisons" open={!!w.plan.benchmark}>
   <summary>Tidigare resultat · {w.plan.name}</summary>
   {previous.slice().reverse().map(s => <div key={s.id} className="detail">
    <span>{new Date(s.finished!).toLocaleDateString('sv-SE')}{s.program && ' · v. '+(s.program.week+1)}
     <small>{wodScore(s.wod!)}{s.wod?.result?.note && ' · '+s.wod.result.note}</small>
    </span>
   </div>)}
  </details>}
 </>;
}

export function WodPanel({session, history, busy, save}: {
 session:Session; history:Session[]; busy:boolean; save:(next:WodState)=>void;
}) {
 const w = session.wod!;
 const {plan:p, result} = w;
 const [now,setNow] = useState(Date.now);
 const [note,setNote] = useState(result?.note ?? '');
 const [manual,setManual] = useState(false);
 const [minutes,setMinutes] = useState('');
 const [seconds,setSeconds] = useState('');
 const clock = wodClock(w,now);
 const interval = p.format === 'Intervaller';
 const emom = p.format === 'EMOM';
 const timed = p.format === 'For Time';
 const limit = countLimit(p);
 const running = !!w.started && !result && !clock.ended;
 useEffect(()=>{
  if (!running) return;
  const refresh = () => setNow(Date.now());
  refresh();
  const id = window.setInterval(refresh,250);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  return ()=>{
   window.clearInterval(id);
   document.removeEventListener('visibilitychange',refresh);
   window.removeEventListener('pageshow',refresh);
  };
 },[running]);
 const entered = parseDuration('',minutes,seconds);
 const validTime = entered && entered<=p.minutes*60;
 const unit = emom ? 'minut' : interval ? 'intervall' : 'varv';

 function reset() {
  if (!confirm('Nollställ tiden och resultatet för WOD? Övriga delar av passet är kvar.')) return;
  save({plan:p,count:0});
  setNote('');setManual(false);setMinutes('');setSeconds('');
 }
 function record(capped=false) {
  const duration = manual ? entered : wodClock(w).elapsed;
  if (!duration) return;
  save(scoreWod(w,duration,note,capped));
 }

 return <section className="card wod-panel">
  <div className="row wod-heading">
   <strong>WOD · {p.format}</strong>
   <span>Pass <WorkoutTimer started={session.started}/></span>
  </div>
  <h2>{p.name}</h2>
  {!result && <>
   <div className="wod-dial">
    <strong>{clock.ended ? 'Tiden är ute' : emom ? `Minut ${clock.index+1} av ${p.minutes}` :
     interval ? `${clock.rest?'Vila':'Arbete'} · ${clock.index+1} av ${p.rounds}` : timed || p.format==='Rounds' ? 'Tid i blocket' : 'Tid kvar'}</strong>
    <time role="timer" aria-label="WOD-tid">{clockText(emom||interval ? clock.phaseLeft : p.format==='AMRAP' ? clock.remaining : clock.elapsed)}</time>
    {!clock.ended && (emom||interval) && <div aria-live="polite">
     <b>{clock.rest ? 'Återhämta dig' : clock.current}</b>
     {clock.next && <small>Sedan · {clock.next}</small>}
    </div>}
    <progress aria-label="Tid i WOD" max={p.minutes*60} value={clock.elapsed}/>
    <small>{blockTarget(p)}</small>
   </div>
   {!w.started && !manual && <button className="primary" disabled={busy} onClick={()=>save({...w,started:new Date().toISOString()})}>Starta WOD →</button>}
   {timed && !w.started && <>
    <button className="text-button" onClick={()=>setManual(!manual)}>{manual?'Använd WOD-timern':'Ange tid manuellt'}</button>
    {manual && <>
     <div className="input-row">
      <label>Minuter<input inputMode="numeric" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>
      <label>Sekunder<input inputMode="numeric" value={seconds} onChange={e=>setSeconds(e.target.value)}/></label>
     </div>
     <p>Ange din sluttid, högst {p.minutes} min. Sekunder kan vara 0–59.</p>
    </>}
   </>}
   {w.started && (!timed || clock.ended) && <>
    <div className="wod-counter">
     <button className="icon-button" disabled={busy || !w.count} aria-label={'Ta bort ett registrerat steg'} onClick={()=>save({...w,count:w.count-1})}>−</button>
     <strong>{w.count}{p.format!=='AMRAP' && ' / '+limit} {countUnit(p)}</strong>
     <button className="primary" disabled={busy || w.count >= limit} onClick={()=>save({...w,count:w.count+1})}>+1 {unit}</button>
    </div>
    {(emom || interval) && clock.ended && w.count < limit &&
     <button className="text-button" disabled={busy} onClick={()=>save({...w,count:limit})}>Markera alla {limit} klara</button>}
   </>}
   {(w.started || manual) && <button className={timed?'primary':'secondary'}
    disabled={busy || (manual ? !validTime : !clock.elapsed || (!timed && !w.count))}
    onClick={()=>record(timed && clock.ended && w.count < limit)}>
    {timed && clock.ended && w.count < limit ? 'Spara vid tidsgränsen' : timed && running ? 'Klar · stoppa tiden' : 'Spara WOD-resultat'}
   </button>}
  </>}
  <WodHistory session={session} history={history}/>
  {result && <p>WOD är registrerad i passet. {session.guide && <>Varva ned i {session.guide.cooldownMinutes} min. {session.guide.cooldown}</>}</p>}
  <WodInstructions plan={p}/>
  <label>Anteckning (valfritt)<input value={note} maxLength={200} placeholder="T.ex. 12 kg, armhävningar mot bänk" onChange={e=>setNote(e.target.value)}/></label>
  {result && note.trim() !== result.note && <button className="secondary" disabled={busy} onClick={()=>save({...w,result:{...result,note:note.trim()}})}>Spara anteckning</button>}
  {(w.started || result) && <button className="text-button danger" disabled={busy} onClick={reset}>Nollställ WOD</button>}
 </section>;
}
