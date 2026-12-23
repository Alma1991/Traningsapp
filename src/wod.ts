export type Guide = {
 warmupMinutes: number;
 warmup: string;
 transitionMinutes: number;
 cooldownMinutes: number;
 cooldown: string;
 mainTitle: 'Styrka' | 'Kondition';
 mainMinutes: number;
 coaching: string;
};

export type WodPlan = {
 format: 'AMRAP' | 'EMOM' | 'For Time' | 'Rounds' | 'Intervaller';
 name: string;
 minutes: number;
 rounds?: number;
 workSeconds?: number;
 restSeconds?: number;
 moves: string[];
 instructions: string;
 scale: string;
 benchmark?: boolean;
};

export type WodState = {
 plan: WodPlan;
 started?: string;
 count: number;
 result?: {seconds: number; note?: string; capped?: boolean};
};

const text = (v: unknown) => typeof v === 'string' && v.trim().length > 0 && v.length <= 600;
const positive = (v: unknown) => Number.isInteger(v) && Number(v) > 0 && Number(v) <= 3600;

export function validGuide(g: Guide) {
 return !!g && text(g.warmup) && text(g.coaching) && text(g.cooldown)
  && [g.warmupMinutes, g.mainMinutes, g.transitionMinutes, g.cooldownMinutes].every(positive)
  && (g.mainTitle === 'Styrka' || g.mainTitle === 'Kondition');
}

export function plannedMinutes(g: Guide, p: WodPlan) {
 return g.warmupMinutes + g.mainMinutes + g.transitionMinutes + p.minutes + g.cooldownMinutes;
}

export function validWodPlan(p: WodPlan) {
 if (!p || !text(p.name) || !positive(p.minutes) || p.minutes > 180 || !text(p.instructions) || !text(p.scale)
  || !Array.isArray(p.moves) || !p.moves.length || p.moves.length > 30 || !p.moves.every(text)
  || (p.benchmark !== undefined && typeof p.benchmark !== 'boolean')) return false;
 if (p.format === 'Intervaller') return positive(p.rounds) && positive(p.workSeconds) && positive(p.restSeconds)
  && p.rounds! * (p.workSeconds! + p.restSeconds!) === p.minutes * 60;
 if (p.workSeconds !== undefined || p.restSeconds !== undefined) return false;
 if (p.format === 'For Time' || p.format === 'Rounds') return positive(p.rounds);
 return (p.format === 'AMRAP' || p.format === 'EMOM') && p.rounds === undefined;
}

export const countLimit = (p: WodPlan) => p.format === 'EMOM' ? p.minutes : p.rounds ?? 999;
export function validWod(w: WodState) {
 if (!w || !validWodPlan(w.plan) || !Number.isInteger(w.count) || w.count < 0 || w.count > countLimit(w.plan)) return false;
 if (w.started !== undefined && (typeof w.started !== 'string' || !Number.isFinite(Date.parse(w.started)))) return false;
 const r = w.result;
 if (r === undefined) return w.started !== undefined || w.count === 0;
 if (!r || !Number.isSafeInteger(r.seconds) || r.seconds < 1 || r.seconds > w.plan.minutes * 60
  || (r.note !== undefined && (typeof r.note !== 'string' || r.note.length > 200))) return false;
 if (r.capped !== undefined && (typeof r.capped !== 'boolean' || w.plan.format !== 'For Time')) return false;
 if (w.plan.format === 'For Time') return r.capped ? r.seconds === w.plan.minutes * 60 && w.count < w.plan.rounds! : w.count === w.plan.rounds;
 return w.count > 0;
}

// Only the start timestamp and user actions are persisted, never individual ticks.
export function wodClock(w: WodState, now = Date.now()) {
 const p = w.plan;
 const limit = p.minutes * 60;
 const elapsed = w.result?.seconds ?? (w.started ? Math.min(limit, Math.max(0, Math.floor((now - Date.parse(w.started))/1000))) : 0);
 const interval = p.format === 'Intervaller';
 const cycle = interval ? p.workSeconds! + p.restSeconds! : 60;
 const index = Math.floor(elapsed / cycle);
 const rest = interval && elapsed % cycle >= p.workSeconds!;
 return {
  elapsed, remaining: limit - elapsed, ended: elapsed === limit,
  index, rest, phaseLeft: elapsed === limit ? 0 : (interval && !rest ? p.workSeconds! : cycle) - elapsed % cycle,
  current: p.moves[index % p.moves.length], next: (index + 1) * cycle < limit ? p.moves[(index + 1) % p.moves.length] : undefined,
 };
}

export function scoreWod(w: WodState, seconds: number, note: string, capped = false): WodState {
 const count = w.plan.format === 'For Time' && !capped ? w.plan.rounds! : w.count;
 const scored = {...w, count, result:{seconds, note:note.trim(), ...(capped ? {capped} : {})}};
 if (!validWod(scored)) throw new Error('Kontrollera tid och antal innan du sparar.');
 return scored;
}

export function clockText(s: number) {
 return [Math.floor(s/60),s%60].map(n => String(n).padStart(2,'0')).join(':');
}
export const countUnit = (plan: WodPlan) => plan.format === 'EMOM' ? 'min' : plan.format === 'Intervaller' ? 'intervaller' : 'varv';

export function wodScore(w: WodState) {
 if (!w.result) return 'Inget WOD-resultat';
 const time = clockText(w.result.seconds);
 if (w.plan.format === 'For Time' && !w.result.capped) return time;
 const total = w.plan.format === 'AMRAP' ? '' : ' av ' + countLimit(w.plan);
 return `${w.count}${total} ${countUnit(w.plan)} · ${time}${w.result.capped ? ' · tidsgräns' : ''}`;
}

export function sameWod(a: WodPlan, b: WodPlan) {
 return a.name === b.name && a.format === b.format && a.minutes === b.minutes && a.rounds === b.rounds
  && a.workSeconds === b.workSeconds && a.restSeconds === b.restSeconds && JSON.stringify(a.moves) === JSON.stringify(b.moves);
}
