import React, { useState } from 'react';
import { type ActivityValues, type ActivityKind, parseActivity, showPace } from './activities';
import { elapsedSeconds, formatPace, parsePositiveDecimal } from './sessions';

export function TimeFields({time, setTime}: {time: string[]; setTime: (time: string[]) => void}) {
 return <div className="time-fields">
  {['Timmar', 'Minuter', 'Sekunder'].map((label, index) => <label key={label}>{label}
   <input inputMode="numeric" placeholder="00" value={time[index]} onChange={event => {
    const next = [...time];
    next[index] = event.target.value;
    setTime(next);
   }}/>
  </label>)}
 </div>;
}

export function ActivityForm({kind, name, started, finish, busy, save}: {
 kind: ActivityKind; name: string; started: string; finish: boolean; busy: boolean;
 save: (values: ActivityValues) => void;
}) {
 const [timer, setTimer] = useState(finish);
 const [time, setTime] = useState(['', '', '']);
 const [distance, setDistance] = useState('');
 const [weight, setWeight] = useState('');
 const automatic = finish && timer;
 const [tooEarly, setTooEarly] = useState(false);
 const values = parseActivity(kind, time, distance, weight);
 const invalidDistance = !!distance.trim() && !parsePositiveDecimal(distance);
 const invalidWeight = !!weight.trim() && weight.trim() !== '0' && !parsePositiveDecimal(weight);
 const canSave = automatic ? !invalidDistance && !invalidWeight : !!values;
 return <form className="running-form" onSubmit={event => {
  event.preventDefault();
  if (!canSave || busy) return;
  const entry = automatic ? parseActivity(kind, elapsedSeconds(started), distance, weight) : values;
  if (entry) save(entry);
  else setTooEarly(true);
 }}>
  {finish && <label className="checkbox">
   <input type="checkbox" checked={timer} onChange={e => setTimer(e.target.checked)}/>Använd passets tid
  </label>}
  {!automatic && <TimeFields time={time} setTime={setTime}/>}
  {kind !== 'hold' && <label>Distans (km){automatic && ' · valfritt'}
   <input inputMode="decimal" placeholder="0,00" value={distance} onChange={e => setDistance(e.target.value)}/>
  </label>}
  {kind === 'carry' && <label>Vikt (kg) · valfritt
   <input inputMode="decimal" value={weight} onChange={e => setWeight(e.target.value)}/>
  </label>}
  {!automatic && <p>{kind === 'hold' ? 'Ange hur länge du höll positionen.' : 'Ange tid, distans eller båda.'} Minuter och sekunder kan vara 0–59.</p>}
  {!automatic && showPace(name) && values?.distanceKm && values.durationSeconds &&
   <output className="pace row">Snittempo <strong>{formatPace({distanceKm: values.distanceKm, durationSeconds: values.durationSeconds})}</strong></output>}
  {invalidDistance && <p role="alert">Ange en distans över noll eller lämna fältet tomt.</p>}
  {invalidWeight && <p role="alert">Ange en giltig vikt eller lämna fältet tomt.</p>}
  {automatic && tooEarly && <p role="alert">Timern behöver ha gått minst en sekund. Försök igen.</p>}
  <button className="primary" disabled={busy || !canSave}>
   {finish ? 'Avsluta och spara passet →' : kind === 'cardio' ? 'Spara intervall ✓' : 'Markera set klart ✓'}
  </button>
 </form>;
}
