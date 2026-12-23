import React from 'react';

const [current, ...previous] = __RELEASES__;

function Changes({items}: {items: string[]}) {
 return <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>;
}

export function AboutForma() {
 return <details className="card about-forma">
  <summary>
   <img src={`${import.meta.env.BASE_URL}icon.svg`} width="42" height="42" alt=""/>
   <span><strong>Om FORMA</strong><small>Versionshistorik</small></span>
   <b>v{current.version}</b>
  </summary>
  <h2>{current.title}</h2>
  <Changes items={current.changes}/>
  {previous.map(release => <details key={release.version}>
   <summary><b>v{release.version}</b>{release.title}</summary>
   <Changes items={release.changes}/>
  </details>)}
 </details>;
}
