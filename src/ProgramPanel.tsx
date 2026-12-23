import { activityKind } from './activities';
import { ProgramPreview } from './ProgramPreview';
import { plannedMinutes } from './wod';
import React, { useState } from 'react';
import type { Data } from './storage';
import { duplicate, followedPrograms, followProgram, parseProgram, totalSessions, unfollowProgram } from './programs';
import type { WorkoutSelection } from './workouts';

const programFiles = import.meta.glob<unknown>('../programs/*.json', { eager: true, import: 'default' });
const bundledPrograms = Object.values(programFiles).map(parseProgram);

type FollowedProgram = ReturnType<typeof followedPrograms>[number];
export function ProgramProgress({program,run,next}:FollowedProgram){
 return <>
  <p>{run.completed.length} / {totalSessions(program)} pass genomförda{run.finished?' · Programmet är färdigt!':''}</p>
  <progress aria-label={`Framsteg i ${program.name}`} value={run.completed.length} max={totalSessions(program)}/>
  {next&&<p>Nästa pass: {program.weeks[next.week].name}, pass {next.session+1} – {next.workout.name}</p>}
 </>;
}

export function ProgramPanel({data:d,busy,save,selected,select,requestStart}:{
 data:Data; busy:boolean; save:(change:(current:Data)=>Data)=>Promise<boolean>;
 selected?:string; select:(id:string)=>void; requestStart:(selection:WorkoutSelection)=>void;
}){
 const [error,setError]=useState('');
 const programs = [...d.programs, ...bundledPrograms.filter(program => !duplicate(d.programs, program))];
 const followed=followedPrograms(d);
 const p=programs.find(p=>p.id===(selected??followed[0]?.program.id));
 const current=followed.find(item=>item.program.id===p?.id);
 const next=current?.next;
 const viewedRuns=d.runs.filter(r=>r.programId===p?.id);
 const viewedRun=current?.run??viewedRuns.at(-1);

 async function followSelected(restart=false){
  if(!p)return;
  setError('');
  try{
   if(restart&&!confirm('Starta en ny programomgång? Tidigare framsteg och historik behålls.'))return;
   await save(current=>followProgram(current,p,restart));
  }catch(e){setError((e as Error).message);}
 }

 async function stopFollowing(item:FollowedProgram){
  setError('');
  if(!confirm(`Sluta följa ”${item.program.name}”? Dina framsteg och din historik sparas.`))return;
  try{await save(current=>unfollowProgram(current,item.run.id));}catch(e){setError((e as Error).message);}
 }

 return <>
  <div className="eyebrow">TRÄNA I DITT TEMPO</div>
  <h1>Program<span>.</span></h1>
  <p>Välj ett pass från valfri vecka. Du kan alltid göra om ett pass.</p>
  {error&&<p role="alert" className="message error">{error}</p>}
  <section className="card program-catalog">
   <h2>Välj program</h2>
   {programs.map(program=><div className="detail" key={program.id}>
    <span>{program.name}<small>{program.weeks.length} veckor · {totalSessions(program)} pass{followed.some(item=>item.program.id===program.id)?' · Följer':''}</small></span>
    <button className="secondary" aria-pressed={p?.id===program.id} aria-label={'Välj '+program.name} onClick={()=>{setError('');select(program.id);}}>Välj</button>
   </div>)}
  </section>
  {p&&<section className="card program-view" key={p.id}>
   <h2>{p.name}</h2>
   <p>{p.weeks.length} veckor · {totalSessions(p)} pass{p.weeks[0]?.sessions[0].wod && ' · 45–60 min/pass'}</p>
   {p.weeks[0]?.sessions[0].wod && <p>Fyra pass per vecka. Vila gärna efter pass 2 och 4. Välj vikter du behärskar, utan maxlyft. Ansträngning anges från 1 (mycket lätt) till 10 (maximalt).</p>}
   {current?<><p>Följer</p><ProgramProgress {...current}/>
    {next&&<button type="button" className="primary" disabled={busy} onClick={()=>requestStart({kind:'program',runId:current.run.id,week:next.week,session:next.session})}>Starta nästa pass →</button>}
    {current.run.finished&&<button type="button" className="primary" disabled={busy||d.active?.program?.runId===current.run.id} onClick={()=>followSelected(true)}>Starta ny omgång</button>}
    <button type="button" className="text-button danger" disabled={busy||d.active?.program?.runId===current.run.id} onClick={()=>stopFollowing(current)}>Sluta följa</button>
    {d.active?.program?.runId===current.run.id&&<p>Avsluta eller kasta det pågående passet innan du slutar följa programmet.</p>}
   </>:<button type="button" className="primary" disabled={busy} onClick={()=>followSelected()}>Följ program</button>}
   <button className="secondary" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='forma-program.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Exportera program ↓</button>
   {p.weeks.map((w,wi)=>{
    const exercises=w.sessions.flatMap(session=>session.exercises);
    const hasActivities=exercises.some(e=>activityKind(e.name));
    const sets=exercises.reduce((sum,e)=>sum+e.sets,0);
    const reps=exercises.reduce((sum,e)=>sum+(e.totalReps??0),0);
    const allRepsKnown=exercises.every(e=>e.totalReps!==null);
    const completed = viewedRun?.completed.filter(c=>c.week===wi).length ?? 0;
    return <details className="program-week" key={wi} open={wi===(next?.week??0)}>
    <summary>{w.name} · {completed} av {w.sessions.length} klara</summary>
    {w.focus && <h3>{w.focus}</h3>}
    {!w.sessions.some(s=>s.wod) && <p>{sets} {hasActivities ? 'moment' : 'set'} · {allRepsKnown?`${reps} planerade reps totalt`:reps?`${reps} angivna reps (vissa mål saknas)`:'Inga repetitionsmål angivna'}</p>}
    {w.sessions.map((s,si)=>{
     const done=viewedRun?.completed.find(c=>c.week===wi&&c.session===si);
     const recommended = wi===next?.week && si===next.session;
     const attempts = done ? d.sessions.filter(item=>item.program?.runId===viewedRun?.id && item.program?.week===wi && item.program.session===si) : [];
     const selection: WorkoutSelection = current ? {kind:'program',runId:current.run.id,week:wi,session:si}
      : {kind:'catalog',program:p,week:wi,session:si};
     return <article className="program-session" key={si}>
      <div className="session-state">
       {done ? <strong>✓ Genomfört · {attempts.length} {attempts.length===1?'gång':'gånger'}</strong> : <span>Ej genomfört</span>}
       {recommended && <strong>Nästa pass</strong>}
      </div>
      <h3>Pass {si+1} – {s.name}</h3>
      {done && <p>Senast {new Date(attempts.at(-1)?.finished??done.date).toLocaleDateString('sv-SE')}</p>}
      {s.wod && <p>{s.guide && <>Ca {plannedMinutes(s.guide,s.wod)} min · </>}{s.wod.format} · {s.wod.name}</p>}
      <details className="session-preview">
       <summary>Visa övningar och upplägg</summary>
       <ProgramPreview session={s}/>
      </details>
      <button type="button" className={recommended?'primary':'secondary'} disabled={busy}
       onClick={()=>requestStart(selection)}>{done?'Starta pass igen':'Starta pass'} →</button>
     </article>;
    })}
   </details>;
   })}
   {viewedRun&&<p>{viewedRuns.length} sparade omgångar. Tidigare resultat finns i Historik.</p>}
  </section>}
 </>;
}
