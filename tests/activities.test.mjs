import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { activities, p, sessions, storage, workouts } from './modules.mjs';

const load = name => p.parseProgram(JSON.parse(fs.readFileSync('programs/' + name, 'utf8').replace(/^\uFEFF/, '')));
const hybrid = load('FORMA_Hybrid_6_veckor.json');
const start = (week, session) => {
 const data = p.followProgram(structuredClone(storage.initial), hybrid);
 return p.startProgramSession(data, data.followedRunIds[0], {week:week-1, session:session-1});
};
const add = (data, exerciseId, values) => ({
 ...data, active: activities.addActivity(data.active, {id:crypto.randomUUID(), exerciseId, ...values}),
});

test('Hybrid och PPLUL skiljer tids- och distansövningar från styrka utan repetitionsmål', () => {
 const kinds = program => program.weeks.flatMap(w => w.sessions.flatMap(s => s.exercises))
  .map(e => activities.activityKind(e.name)).filter(Boolean);
 const all = kinds(hybrid);
 assert.equal(all.filter(kind => kind === 'cardio').length, 7);
 assert.equal(all.filter(kind => kind === 'hold').length, 2);
 assert.equal(all.filter(kind => kind === 'carry').length, 5);
 assert.deepEqual(kinds(load('FORMA_PPLUL_6_veckor.json')), []);
 assert.equal(activities.activityKind(' Promenad '), 'cardio');
 assert.equal(activities.activityKind('Armhävningar med fötter i ringar'), undefined);
 assert.equal(activities.activityKind('Hantelrodd'), undefined);
});

test('Hybrid vecka 1 pass 4 kan återupptas, avslutas och tas bort utan påhittade styrkeset', () => {
 const old = start(1,4);
 const restored = storage.normalize(JSON.parse(JSON.stringify(old)));
 assert.equal(restored.active.planned[0].name, 'Promenad');
 assert.throws(() => p.finishSession(restored));
 const [id] = restored.active.exerciseIds;
 const recorded = add(restored, id, activities.parseActivity('cardio', 1800, '', ''));
 assert.equal(workouts.workoutProgress(recorded.active, id).completed, 1);
 const finished = p.finishSession(recorded);
 assert.ok(storage.validate(JSON.parse(JSON.stringify(finished))));
 assert.deepEqual(finished.sessions[0].sets, []);
 assert.equal(finished.sessions[0].activities[0].durationSeconds, 1800);
 assert.equal(finished.runs[0].completed[0].session, 3);
 const removed = sessions.removeSession(finished, finished.sessions[0]);
 assert.deepEqual(removed.runs, old.runs);
 assert.ok(storage.validate(removed));
});

test('bekräftad promenad sparar tid, distans och programframsteg i samma steg', () => {
 const state = start(1,4);
 const before = structuredClone(state);
 const activity = {id:'walk', exerciseId:state.active.exerciseIds[0], distanceKm:3.5, durationSeconds:2100};
 const pending = {sessionId:state.active.id, activity};
 const finished = workouts.confirmWorkoutFinish(state, pending);
 assert.deepEqual(state, before);
 assert.equal(finished.active, null);
 assert.deepEqual(finished.sessions[0].activities, [activity]);
 assert.equal(finished.runs[0].completed.length, 1);
 assert.equal(finished.runs[0].completed[0].session, 3);
 assert.ok(storage.validate(finished));
 assert.strictEqual(workouts.confirmWorkoutFinish(finished, pending), finished);
});

test('manuell tid, valfri distans, håll och bärövningar kontrolleras per övning', () => {
 const parse = activities.parseActivity;
 const walk = parse('cardio', ['', '36', ''], '3,6', '');
 assert.equal(activities.activityDetails(walk, 'Promenad'), '00:36:00 · 3,6 km · 10:00 min/km');
 assert.equal(parse('cardio', ['', '', ''], '0.5', '').distanceKm, 0.5);
 assert.equal(parse('hold', ['', '', '30'], '', '').durationSeconds, 30);
 assert.equal(parse('carry', ['', '', '45'], '', '12,5').weight, 12.5);
 assert.equal(parse('carry', ['', '', ''], '0,05', '').distanceKm, 0.05);
 assert.equal(parse('cardio', ['', '', ''], '', ''), undefined);
 assert.equal(parse('cardio', ['', '60', ''], '1', ''), undefined);
 assert.equal(parse('cardio', 0, '1', ''), undefined);
 assert.equal(parse('cardio', 60, '-2', ''), undefined);
 assert.equal(parse('cardio', 60, '', '5'), undefined);
 assert.equal(parse('hold', ['', '', '30'], '1', ''), undefined);
 assert.equal(parse('carry', ['', '', ''], '', '12'), undefined);
});

test('intervaller behåller programmets antal och blandade pass behåller styrkeseten', () => {
 let data = start(3,4);
 const [id] = data.active.exerciseIds;
 for (let i=0; i<10; i++) data = add(data, id, {durationSeconds: 30});
 const progress = workouts.workoutProgress(data.active, id);
 assert.equal(progress.total, 10);
 assert.equal(progress.completed, 10);
 assert.ok(storage.validate(p.finishSession(data)));
 const mixed = start(2,4);
 const [row, push] = mixed.active.exerciseIds;
 const withRow = add(mixed, row, {distanceKm: 0.5});
 withRow.active.sets.push({id:'s', exerciseId:push, weight:0, reps:20});
 assert.equal(workouts.workoutProgress(withRow.active, row).completed, 2);
 const done = p.finishSession(withRow);
 assert.equal(done.sessions[0].sets.length, 1);
 assert.equal(done.sessions[0].activities.length, 1);
 assert.ok(storage.validate(done));
});

test('backup avvisar aktiviteter med fel format eller fel övning och bevarar äldre set', () => {
 const old = start(1,4);
 const [id] = old.active.exerciseIds;
 old.active.sets.push({id:'old', exerciseId:id, weight:0, reps:1});
 assert.ok(storage.validate(old));
 const activity = {id:'a', exerciseId:id, durationSeconds:60};
 for (const invalid of [null, {}, [null], [activity, activity], [{...activity, exerciseId:'unknown'}],
  [{...activity, durationSeconds:-1}], [{...activity, distanceKm:'0,5'}], [{...activity, weight:50}]]) {
  assert.equal(storage.validate({...old, active:{...old.active, activities:invalid}}), false);
 }
 const strength = start(1,1);
 assert.equal(storage.validate(add(strength, strength.active.exerciseIds[0], {durationSeconds:60})), false);
});
