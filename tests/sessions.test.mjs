import test from 'node:test';
import assert from 'node:assert/strict';
import { p, sessions, storage, workouts } from './modules.mjs';

const initial = () => structuredClone(storage.initial);
const now = Date.parse('2026-03-29T01:15:00Z');
const result = {distanceKm: 12.5, durationSeconds: 3750};
const template = {id: 't', name: 'Styrka', exercises: ['exercise-1', 'exercise-0'], day: 1};
const logged = state => {
 const exerciseId = state.active.exerciseIds[0];
 const set = {id: crypto.randomUUID(), exerciseId, weight: 10, reps: 12};
 return {...state, active: {...state.active, sets: [...state.active.sets, set]}};
};
const program = p.parseProgram({
 id: 'program', name: 'Program',
 weeks: [{name: 'Vecka 1', sessions: ['Pass A', 'Pass B'].map(name => ({
  name, exercises: [{name: 'Bänkpress', sets: 2, totalReps: 20}, {name: 'Knäböj', sets: 3, totalReps: 30}],
 }))}],
});

test('löpning med decimalkomma eller punkt, tomma tidsfält och avrundning över minutgränsen', () => {
 for (const distance of ['12,5', '12.5']) {
  assert.deepEqual(sessions.parseRunning(distance, '1', '02', '30'), result);
 }
 assert.equal(sessions.formatDuration(result.durationSeconds), '01:02:30');
 assert.equal(sessions.formatPace(result), '5:00 min/km');
 assert.equal(sessions.formatPace(sessions.parseRunning('5', '', '24', '59')), '5:00 min/km');
 assert.equal(sessions.formatPace(sessions.parseRunning('2', '', '12', '10')), '6:05 min/km');
 assert.equal(sessions.formatPace(sessions.parseRunning('0,5', '1', '', '')), '120:00 min/km');
});

test('ogiltig distans eller tid kan inte sparas', () => {
 for (const distance of ['', '0', '-1', '1,2.3', '5 km', 'Infinity', '1e2']) {
  assert.equal(sessions.parseRunning(distance, '', '25', ''), undefined);
 }
 for (const time of [['', '', ''], ['0','00','0'], ['-1','5',''], ['1.5','',''], ['','60',''], ['','','60'], ['','1','-2'], ['','1','s']]) {
  assert.equal(sessions.parseRunning('5', ...time), undefined);
 }
 assert.throws(() => sessions.recordRunning(initial(), {...result, durationSeconds: 0}), /tid/);
});

test('löpning bevarar historik, mall och aktivt pass vid lagring, återställning och borttagning', () => {
 const strength = p.finishSession(logged(workouts.startWorkout(workouts.saveTemplate(initial(), template), template)));
 const before = workouts.startWorkout(strength);
 const withRun = sessions.recordRunning(structuredClone(before), result, now);
 const restored = storage.normalize(JSON.parse(JSON.stringify(withRun)));
 assert.ok(storage.validate(restored));
 assert.equal(restored.sessions.length, 2);
 const run = restored.sessions.at(-1);
 assert.deepEqual(run.running, result);
 assert.deepEqual(run.sets, []);
 assert.equal(Date.parse(run.finished), now);
 assert.equal(Date.parse(run.started), now - 3750000);
 assert.deepEqual(sessions.removeSession(restored, run), before);
 const withoutStrength = sessions.removeSession(restored, strength.sessions[0]);
 assert.deepEqual(withoutStrength.sessions, [run]);
 assert.deepEqual(withoutStrength.templates, [template]);
 assert.deepEqual(withoutStrength.active, before.active);
 assert.ok(storage.validate(withoutStrength));
});

test('backup godtar äldre styrkepass men avvisar felaktig eller blandad löpdata', () => {
 const state = sessions.recordRunning(initial(), result);
 const [run] = state.sessions;
 const valid = patch => storage.validate({...state, sessions: [{...run, ...patch}]});
 for (const running of [null, {}, {...result, distanceKm: 0}, {...result, distanceKm: '5'}, {...result, durationSeconds: 1.5}, {...result, durationSeconds: -2}]) {
  assert.equal(valid({running}), false);
 }
 assert.equal(valid({exerciseIds: ['exercise-0']}), false);
 assert.equal(valid({sets: [{id: '1', exerciseId: 'exercise-0', weight: 1, reps: 1}]}), false);
 assert.equal(storage.validate({...initial(), active: {...run, finished: undefined}}), false);
 const legacy = {version: 1, exercises: state.exercises, templates: [], sessions: [], active: {
  id: 'gammalt', name: 'Styrka', started: run.started, exerciseIds: ['exercise-0'], sets: [],
 }};
 assert.ok(storage.validate(legacy));
 assert.deepEqual(storage.normalize(legacy).active, legacy.active);
});

test('bekräfta avslut en gång och låt aldrig en gammal bekräftelse avsluta nästa pass', () => {
 const state = logged(workouts.startWorkout(initial(), template));
 const pending = {sessionId: state.active.id};
 const finished = workouts.confirmWorkoutFinish(state, pending);
 assert.equal(finished.active, null);
 assert.equal(finished.sessions.length, 1);
 assert.deepEqual(finished.sessions[0].sets, state.active.sets);
 assert.strictEqual(workouts.confirmWorkoutFinish(finished, pending), finished);
 const next = logged(workouts.startWorkout(finished, template));
 assert.strictEqual(workouts.confirmWorkoutFinish(next, pending), next);
});

test('avbryt bara det valda pågående passet utan att påverka historik eller program', () => {
 const before = p.followProgram(sessions.recordRunning(initial(), result), program);
 const active = logged(p.startProgramSession(before, before.followedRunIds[0]));
 const discarded = sessions.removeSession(active, active.active);
 assert.deepEqual(discarded, before);
 assert.ok(storage.validate(discarded));
 const next = workouts.startWorkout(discarded);
 assert.strictEqual(sessions.removeSession(next, active.active), next);
 const finished = p.finishSession(active);
 assert.strictEqual(sessions.removeSession(finished, active.active), finished);
});

test('borttaget programpass öppnas i rätt omgång, även efter avslut och omstart', () => {
 const followed = p.followProgram(initial(), program);
 const id = followed.followedRunIds[0];
 const first = p.finishSession(logged(p.startProgramSession(followed, id)));
 const done = p.finishSession(logged(p.startProgramSession(first, id)));
 assert.ok(done.runs[0].finished);
 const reopened = sessions.removeSession(done, done.sessions[0]);
 assert.equal(reopened.runs[0].finished, undefined);
 assert.deepEqual(reopened.runs[0].completed, done.runs[0].completed.slice(1));
 assert.equal(p.followedPrograms(reopened)[0].next.session, 0);
 assert.ok(storage.validate(reopened));
 assert.strictEqual(sessions.removeSession(reopened, done.sessions[0]), reopened);
 const restarted = p.followProgram(done, program, true);
 const active = p.startProgramSession(restarted, restarted.followedRunIds[0]);
 const removed = sessions.removeSession(active, done.sessions[1]);
 assert.deepEqual(removed.runs[0], first.runs[0]);
 assert.deepEqual(removed.runs[1], active.runs[1]);
 assert.deepEqual(removed.active, active.active);
 assert.ok(storage.validate(removed));
});

test('timer räknar från sparad starttid över bakgrundspaus, dygn och tidsomställning', () => {
 const started = '2026-03-29T01:15:00+01:00';
 const timer = ms => sessions.formatDuration(sessions.elapsedSeconds(started, now + ms));
 assert.equal(timer(-3600001), '00:00:00');
 assert.equal(timer(0), '01:00:00');
 assert.equal(timer(61999), '01:01:01');
 assert.equal(timer(86400000), '25:00:00');
});

test('valt steg bevaras, extra övningar räknas och set utöver målet fyller inte nästa övning', () => {
 const followed = p.followProgram(initial(), program);
 const started = p.startProgramSession(followed, followed.followedRunIds[0]);
 const withSets = logged(logged(logged(started)));
 const extra = workouts.addWorkoutExercise(withSets, 'exercise-2');
 const {active, exercises} = storage.normalize(JSON.parse(JSON.stringify(extra)));
 const {choices} = workouts.workoutExercises(active, exercises);
 const selected = workouts.currentExercise(active, choices);
 assert.equal(selected, 'exercise-2');
 const progress = workouts.workoutProgress(active, selected);
 assert.equal(progress.position, 3);
 assert.equal(progress.exercises.length, 3);
 assert.equal(progress.completed, 2);
 assert.equal(progress.total, 6);
 assert.equal(workouts.workoutProgress({...active, sets: []}, selected).completed, 0);
 assert.equal(workouts.currentExercise(withSets.active, choices), 'exercise-0');
 assert.equal(storage.validate({...extra, active: {...active, currentExerciseId: 'saknas'}}), false);
});

test('fria pass räknar använda övningar och mallpass behåller vald ordning', () => {
 const data = initial();
 const free = workouts.startWorkout(data).active;
 assert.equal(workouts.currentExercise(free, data.exercises), '');
 assert.equal(workouts.workoutProgress(free, '').total, 0);
 assert.equal(workouts.workoutProgress(free, 'exercise-4').total, 1);
 const saved = logged(logged(workouts.startWorkout(data, template))).active;
 const progress = workouts.workoutProgress(saved, template.exercises[1]);
 assert.equal(progress.position, 2);
 assert.equal(progress.completed, 1);
 assert.equal(progress.total, 2);
});
