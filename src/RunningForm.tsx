import { TimeFields } from './ActivityForm';
import React, { useState } from 'react';
import { formatPace, parseRunning, type RunningResult } from './sessions';

export function RunningForm({busy, save}: {busy: boolean; save: (result: RunningResult) => void}) {
 const [distance, setDistance] = useState('');
 const [time, setTime] = useState(['', '', '']);
 const result = parseRunning(distance, time[0], time[1], time[2]);

 return <form className="running-form" onSubmit={event => {
  event.preventDefault();
  if (result && !busy) save(result);
 }}>
  <label>Distans (km)
   <input required inputMode="decimal" placeholder="5,0" value={distance} onChange={e => setDistance(e.target.value)}/>
  </label>
  <TimeFields time={time} setTime={setTime}/>
  <p>Ange distans och tid över noll. Minuter och sekunder kan vara 0–59. Tomma tidsfält räknas som noll.</p>
  <output className="pace row">Snittempo <strong>{result ? formatPace(result) : '–:–– min/km'}</strong></output>
  <button className="primary" disabled={busy || !result}>Spara löpning</button>
 </form>;
}
