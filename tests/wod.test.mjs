import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {p,storage,workouts,wod,sessions} from './modules.mjs';

const load = name => p.parseProgram(JSON.parse(fs.readFileSync('programs/'+name+'.json','utf8').replace(/^\uFEFF/,'')));
const program = load('FORMA_Strength_WOD_8_veckor');
const initial = () => structuredClone(storage.initial);
const blocks = program.weeks.flatMap(w => w.sessions.map(s=>s.wod));
const started = '2026-03-29T00:59:30Z';
const block = format => ({plan:blocks.find(b=>b.format===format),count:0,started});
const at = (w,seconds) => wod.wodClock(w,Date.parse(started)+seconds*1000);
const restore = data => {
 const copy=JSON.parse(JSON.stringify(data));
 assert.ok(storage.validate(copy));
 return storage.normalize(copy);
};
const complete = d => p.finishSession({...d,active:{...d.active,sets:[{id:crypto.randomUUID(),exerciseId:d.active.exerciseIds[0],weight:50,reps:5}]}});

test('32 pass med kompletta instruktioner, veckostruktur, tidsbudget och två jämförbara WOD:ar',()=>{
 assert.equal(program.name,'FORMA Strength & WOD');
 assert.equal(program.weeks.length,8);
 assert.deepEqual(new Set(blocks.map(b=>b.format)),new Set(['AMRAP','EMOM','For Time','Rounds','Intervaller']));
 for (const [i,w] of program.weeks.entries()) {
  assert.ok(w.focus);
  assert.equal(w.sessions.length,4);
  for (const [j,s] of w.sessions.entries()) {
   const minutes=wod.plannedMinutes(s.guide,s.wod);
   assert.ok(minutes>=45 && minutes<=60);
   if(j===2) assert.equal(s.guide.mainTitle,'Kondition');
   else assert.equal(s.exercises[0].name,['Knäböj','Bänkpress','','Marklyft'][j]);
   assert.ok(s.exercises.every(e=>e.cue && e.sets>0));
   if([0,4,7].includes(i) && [0,3].includes(j)) {
    assert.ok(s.wod.benchmark);
    assert.deepEqual(s.wod,program.weeks[0].sessions[j].wod);
   }
  }
 }
 assert.deepEqual(p.parseProgram(program),program);
});

test('alla 32 pass kan startas, sparas med WOD och återläsas baklänges utan att hoppa över pass',()=>{
 let data=p.followProgram(initial(),program);
 const runId=data.followedRunIds[0];
 for (let i=31;i>=0;i--) {
  data=p.startProgramSession(data,runId,{week:Math.floor(i/4),session:i%4});
  const state={...data.active.wod,started,count:2};
  data.active.wod=state;
  data=restore(data);
  assert.throws(()=>p.finishSession(data),/WOD/);
  data.active.wod=wod.scoreWod(state,100,'12 kg');
  data=restore(workouts.confirmWorkoutFinish(data,{sessionId:data.active.id}));
  assert.equal(data.sessions.at(-1).wod.result.note,'12 kg');
  assert.equal(data.runs[0].completed.length,32-i);
  if(i) assert.equal(p.nextSession(program,data.runs[0]).week,0);
 }
 assert.ok(data.runs[0].finished);
 assert.equal(p.nextSession(program,data.runs[0]),null);
 const repeat=restore(p.startProgramSession(data,runId,{week:0,session:0}));
 assert.throws(()=>p.followProgram(repeat,program,true),/pågående/);
 const finished=restore(complete(repeat));
 assert.equal(finished.sessions.length,33);
 assert.deepEqual(finished.runs,data.runs);
 const afterDelete=restore(sessions.removeSession(finished,finished.sessions.at(-2)));
 assert.ok(afterDelete.runs[0].finished);
 assert.equal(afterDelete.runs[0].completed.length,32);
 const reopened=restore(sessions.removeSession(afterDelete,afterDelete.sessions.at(-1)));
 assert.equal(reopened.runs[0].finished,undefined);
 assert.equal(reopened.runs[0].completed.length,31);
});

test('vecka 3 pass 2 först och omkörningar i alla program, även vid borttagning i valfri ordning',()=>{
 let d=initial();
 for (const current of [program,load('FORMA_PPLUL_6_veckor'),load('FORMA_Hybrid_6_veckor')]) {
  const pos={week:2,session:1};
  const selection={kind:'catalog',program:current,...pos};
  const name=workouts.workoutStartName(d,selection);
  const old=structuredClone(d);
  assert.match(name,/Vecka 3, pass 2/);
  assert.deepEqual(d,old);
  d=complete(workouts.confirmWorkoutStart(d,selection,name));
  const runId=d.followedRunIds.at(-1);
  const repeat={kind:'program',runId,...pos};
  assert.equal(workouts.workoutStartName(d,repeat),name);
  d=restore(complete(workouts.confirmWorkoutStart(d,repeat,name)));
  assert.equal(d.runs.at(-1).completed.length,1);
  assert.equal(p.nextSession(current,d.runs.at(-1)).week,0);
  assert.equal(p.nextSession(current,d.runs.at(-1)).session,0);
  for(const index of [-1,-2]){
   const remaining=restore(sessions.removeSession(d,d.sessions.at(index)));
   assert.equal(remaining.runs.at(-1).completed.length,1);
   assert.equal(remaining.runs.at(-1).completed[0].sessionId,remaining.sessions.at(-1).id);
   assert.equal(restore(sessions.removeSession(remaining,remaining.sessions.at(-1))).runs.at(-1).completed.length,0);
  }
 }
 assert.deepEqual(p.followedPrograms(d).map(item=>item.run.completed.length),[1,1,1]);
 assert.equal(d.sessions.length,6);
});

test('AMRAP och EMOM räknar från starttiden även efter omladdning och bakgrundspaus',()=>{
 const a=block('AMRAP');
 assert.equal(at(a,-5).remaining,600);
 assert.equal(at(a,1).remaining,599);
 assert.equal(at(a,601).remaining,0);
 const emom=block('EMOM');
 assert.equal(at(emom,59).phaseLeft,1);
 assert.equal(at(emom,60).current,emom.plan.moves[1]);
 assert.equal(at(emom,60).phaseLeft,60);
 assert.equal(at(emom,180).current,emom.plan.moves[0]);
 assert.equal(at(emom,539).next,undefined);
 assert.equal(at(emom,540).ended,true);
 assert.equal(at(emom,541).phaseLeft,0);
 const saved=wod.scoreWod({...a,count:6},600,'');
 assert.equal(wod.wodScore(saved),'6 varv · 10:00');
 assert.equal(at(saved,700).elapsed,600);
});

test('intervaller byter arbete, vila och station exakt på rätt sekund',()=>{
 const w=block('Intervaller');
 assert.equal(at(w,29).rest,false);
 assert.equal(at(w,30).rest,true);
 assert.equal(at(w,59).phaseLeft,1);
 assert.equal(at(w,60).current,w.plan.moves[1]);
 assert.equal(at(w,60).rest,false);
 assert.ok(at(w,720).ended);
});

test('For Time skiljer målgång från tidsgräns, fasta varv kan inte överskrida målet',()=>{
 const ft=block('For Time');
 assert.equal(wod.wodScore(wod.scoreWod(ft,421,' ')),'07:01');
 const stopped=wod.scoreWod({...ft,count:2},720,'',true);
 assert.match(wod.wodScore(stopped),/2 av 3 varv.*tidsgräns/);
 assert.throws(()=>wod.scoreWod(ft,0,''));
 assert.throws(()=>wod.scoreWod(ft,721,''));
 const rounds=block('Rounds');
 assert.throws(()=>wod.scoreWod({...rounds,count:4},100,''));
 assert.equal(wod.wodScore(wod.scoreWod({...rounds,count:3},610,'')),'3 av 3 varv · 10:10');
});

test('ogiltiga block, trasiga resultat och felaktiga programlänkar avvisas vid återställning',()=>{
 const d=p.followProgram(initial(),program);
 const active=p.startProgramSession(d,d.followedRunIds[0]);
 const state=active.active.wod;
 for(const patch of [{count:-1},{started:'fel'},{count:1.5},{result:{seconds:0}},{plan:blocks[1]},{plan:{...state.plan,moves:[]}}]){
  const broken=structuredClone(active);
  broken.active.wod={...state,...patch};
  assert.equal(storage.validate(broken),false);
 }
 const bad=structuredClone(program);
 bad.weeks[0].sessions[2].wod.restSeconds=11;
 assert.throws(()=>p.parseProgram(bad),/WOD/);
 const wrong=complete(active);
 wrong.sessions[0].program.week=1;
 assert.equal(storage.validate(wrong),false);
});
