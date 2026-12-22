import React, { useState } from 'react';
import { formatPace, parseRunning, type RunningResult } from './sessions';

export function RunningForm({busy, save}: {busy: boolean; save: (result: RunningResult) => void}) {
 const [distance, setDistance] = useState('');
 const [hours, setHours] = useState('');
 const [minutes, setMinutes] = useState('');
 const [seconds, setSeconds] = useState('');
 const result = parseRunning(distance, hours, minutes, seconds);

 return <form className="running-form" onSubmit={event => {
  event.preventDefault();
  if (result && !busy) save(result);
 }}>
  <label>Distans (km)
   <input required inputMode="decimal" placeholder="5,0" value={distance} onChange={e => setDistance(e.target.value)}/>
  </label>
  <div className="time-fields">
   <label>Timmar<input inputMode="numeric" placeholder="00" value={hours} onChange={e => setHours(e.target.value)}/></label>
   <label>Minuter<input inputMode="numeric" placeholder="00" value={minutes} onChange={e => setMinutes(e.target.value)}/></label>
   <label>Sekunder<input inputMode="numeric" placeholder="00" value={seconds} onChange={e => setSeconds(e.target.value)}/></label>
  </div>
  <p>Ange distans och tid över noll. Minuter och sekunder kan vara 0–59. Tomma tidsfält räknas som noll.</p>
  <output className="pace row">Snittempo <strong>{result ? formatPace(result) : '–:–– min/km'}</strong></output>
  <button className="primary" disabled={busy || !result}>Spara löpning</button>
 </form>;
}
