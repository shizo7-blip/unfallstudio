/* SPDX-License-Identifier: GPL-3.0-or-later */
(function(root){'use strict';
const physicsFactory=function physicsFactory(){
  'use strict';
  function num(v,name,min,max){
    if(typeof v!=='number' && (typeof v!=='string'||!v.trim()))throw Error(name+': Zahl erforderlich.');
    const n=Number(typeof v==='string'?v.trim().replace(',','.'):v);
    if(!Number.isFinite(n)||n<min||n>max)throw Error(name+': zulässiger Bereich '+min+' bis '+max+'.');
    return n;
  }
  const dot=(a,b)=>a.x*b.x+a.y*b.y, norm=a=>Math.hypot(a.x,a.y);
  const angle=a=>num(a,'Winkel',-360,360)*Math.PI/180;
  const unit=a=>({x:Math.cos(angle(a)),y:Math.sin(angle(a))});
  const vector=(speed,heading)=>{const u=unit(heading),v=num(speed,'Geschwindigkeit (km/h)',0,400)/3.6;return {x:u.x*v,y:u.y*v}};
  const direction=v=>norm(v)<1e-9?null:(Math.atan2(v.y,v.x)*180/Math.PI+360)%360;
  const result=(v,old)=>({speed:3.6*norm(v),heading:direction(v),deltaV:3.6*norm({x:v.x-old.x,y:v.y-old.y}),x:v.x,y:v.y});
  function collision(p){
    const ma=num(p.massA,'Masse A (kg)',1,100000),mb=num(p.massB,'Masse B (kg)',1,100000);
    const a=vector(p.speedA,p.headingA),b=vector(p.speedB,p.headingB),n=unit(p.normal),e=num(p.restitution,'Stoßzahl',0,1);
    const closing=dot({x:a.x-b.x,y:a.y-b.y},n);
    if(closing<=1e-9)throw Error('Keine Annäherung entlang der Kontaktnormalen. Richtungen oder Normale A → B prüfen.');
    const impulse=(1+e)*closing/(1/ma+1/mb);
    const afterA={x:a.x-impulse*n.x/ma,y:a.y-impulse*n.y/ma};
    const afterB={x:b.x+impulse*n.x/mb,y:b.y+impulse*n.y/mb};
    const before=.5*(ma*dot(a,a)+mb*dot(b,b));
    const after=.5*(ma*dot(afterA,afterA)+mb*dot(afterB,afterB));
    return {a:result(afterA,a),b:result(afterB,b),closing:closing*3.6,impulse,energyBefore:before,energyAfter:after,energyLost:Math.max(0,before-after)};
  }
  // Illustrative effective longitudinal friction assumptions, not measured values.
  // Context: doi:10.3390/machines13111005; TRL PPR073; EU Road Safety Observatory.
  // Temperature alone cannot determine tire-road friction; no automatic multiplier.
  const profiles=Object.freeze(Object.fromEntries([
    ['asphalt-dry','Asphalt – trocken',0.8,0.6,1.0],
    ['asphalt-warm','Asphalt – warm/heiß, trocken',0.8,0.6,1.0],
    ['asphalt-cold','Asphalt – kalt, trocken',0.8,0.6,1.0],
    ['asphalt-damp','Asphalt – feucht',0.65,0.4,0.85],
    ['asphalt-wet','Asphalt – nass',0.55,0.3,0.7],
    ['asphalt-water','Asphalt – stehendes Wasser',0.25,0,0.6],
    ['asphalt-frost','Asphalt – Reif / gefrorene Feuchtigkeit',0.15,0.03,0.35],
    ['asphalt-ice','Asphalt – vereist / Glatteis',0.08,0,0.2],
    ['asphalt-oil','Asphalt – Öl / Diesel',0.25,0,0.6],
    ['asphalt-sand','Asphalt – Sand / Staub',0.4,0.1,0.7],
    ['concrete-dry','Beton – trocken',0.8,0.6,1.0],
    ['concrete-wet','Beton – nass',0.65,0.35,0.8],
    ['concrete-ice','Beton – vereist',0.08,0,0.2],
    ['cobble-dry','Pflaster – trocken',0.6,0.4,0.8],
    ['cobble-wet','Pflaster – nass',0.35,0.15,0.6],
    ['gravel-dry','Schotter – trocken / verdichtet',0.55,0.35,0.7],
    ['gravel-wet','Schotter – nass',0.4,0.2,0.6],
    ['pebbles','Kies – lose / rollend',0.35,0.15,0.6],
    ['sand-dry','Sand – trocken / lose',0.2,0.1,0.4],
    ['sand-wet','Sand – nass',0.15,0.05,0.4],
    ['earth-dry','Erde – trocken / fest',0.55,0.3,0.75],
    ['mud','Erde – nass / Schlamm',0.2,0.05,0.45],
    ['grass-dry','Gras / Wiese – trocken',0.35,0.15,0.55],
    ['grass-wet','Gras / Wiese – nass',0.2,0.03,0.4],
    ['grass-ice','Gras – gefroren / vereist',0.12,0,0.3],
    ['snow-packed','Schnee – festgefahren',0.2,0.1,0.4],
    ['snow-loose','Schnee – lose',0.2,0.08,0.4],
    ['slush','Schneematsch',0.2,0.03,0.45],
    ['leaves','Laub – nass',0.2,0.02,0.5]
  ].map(([id,label,mu,low,high])=>[id,Object.freeze({label,mu,low,high})])));
  const g=9.80665;
  function friction(p){
    if(!Object.prototype.hasOwnProperty.call(profiles,p.profile))throw Error('Unbekanntes Fahrbahnprofil.');
    const profile=profiles[p.profile],mu=num(p.mu,'Reibungskoeffizient μ',0,1.5),efficiency=num(p.efficiency,'Bremsausnutzung (%)',1,100)/100;
    const temperature=p.temperature==null||String(p.temperature).trim()===''?null:num(p.temperature,'Fahrbahntemperatur (°C)',-80,100);
    return {profile:p.profile,label:profile.label,mu,efficiency,temperature,deceleration:mu*g*efficiency,assumedRange:[profile.low,profile.high]};
  }
  function braking(p){
    const v=num(p.speed,'Geschwindigkeit (km/h)',0,400)/3.6,t=num(p.reaction,'Reaktionszeit (s)',0,10);if(p.mode!==undefined&&!['manual','friction'].includes(p.mode))throw Error('Unbekannter Bremsmodus.');const road=p.mode==='friction'?friction(p):null,d=road?road.deceleration:num(p.deceleration,'Verzögerung (m/s²)',0.1,20);
    const reactionDistance=v*t,brakingDistance=v===0?0:d===0?Infinity:v*v/(2*d),brakingTime=v===0?0:d===0?Infinity:v/d;
    const available=num(p.available,'Verfügbarer Abstand (m)',0,10000);
    const remaining=Math.max(0,available-reactionDistance);
    return {road,deceleration:d,reactionDistance,brakingDistance,stoppingDistance:reactionDistance+brakingDistance,stoppingTime:v===0?0:t+brakingTime,residualSpeed:3.6*Math.sqrt(Math.max(0,v*v-2*d*remaining)),canStop:available+1e-9>=reactionDistance+brakingDistance};
  }
  return Object.freeze({collision,braking,friction,profiles});
};
const mountPhysics=function mountPhysics(P){
  'use strict';
  const d=document, anchor=d.getElementById('collisionPlanButton');
  if(!anchor||d.getElementById('physicsLabButton'))return;
  const btn=d.createElement('button');btn.id='physicsLabButton';btn.type='button';btn.textContent='Physik & Bremsweg';anchor.after(btn);
  const dialog=d.createElement('dialog');dialog.id='physicsLabDialog';dialog.className='collision-plan-dialog';
  dialog.innerHTML=`<div class="plan-header"><b>Physik &amp; Bremsweg</b><button type="button" data-close>Schließen</button></div>
  <p class="note">Schematisches Rechenmodell, keine gutachterliche Rekonstruktion. Werte werden manuell eingegeben; Fahrwege bleiben unverändert. Winkel: 0° rechts/Ost, 90° oben/Nord, gegen den Uhrzeigersinn. Kontaktnormale zeigt von A zu B.</p>
  <fieldset><legend>Zweikörperstoß (reibungsfrei, ohne Rotation)</legend>
  <label>Masse A (kg)<input data-p="massA" type="number" min="1" max="100000" step="any" value="1500"></label>
  <label>Geschwindigkeit A (km/h)<input data-p="speedA" type="number" min="0" max="400" step="any" value="50"></label>
  <label>Richtung A (°)<input data-p="headingA" type="number" min="-360" max="360" step="any" value="0"></label>
  <label>Masse B (kg)<input data-p="massB" type="number" min="1" max="100000" step="any" value="1500"></label>
  <label>Geschwindigkeit B (km/h)<input data-p="speedB" type="number" min="0" max="400" step="any" value="0"></label>
  <label>Richtung B (°)<input data-p="headingB" type="number" min="-360" max="360" step="any" value="180"></label>
  <label>Kontaktnormale A → B (°)<input data-p="normal" type="number" min="-360" max="360" step="any" value="0"></label>
  <label>Stoßzahl (0 = unelastisch, 1 = elastisch)<input data-p="restitution" type="number" min="0" max="1" step="any" value="0"></label>
  <button type="button" data-calc="collision" class="primary full">Stoß berechnen</button>
  <p data-result="collision" class="note" role="status" aria-live="polite"></p></fieldset>
  <fieldset><legend>Anhalteweg (ebene Fahrbahn, konstante Verzögerung)</legend>
  <label>Ausgangsgeschwindigkeit (km/h)<input data-b="speed" type="number" min="0" max="400" step="any" value="50"></label>
  <label>Reaktionszeit (s)<input data-b="reaction" type="number" min="0" max="10" step="any" value="1"></label>
  <label>Bremsmodell<select data-b="mode"><option value="friction">Fahrbahnhaftung μ × g</option><option value="manual">Verzögerung direkt eingeben</option></select></label>
  <div data-road-fields>
  <label>Untergrund und Zustand<select data-b="profile">${Object.entries(P.profiles).map(([id,p])=>'<option value="'+id+'">'+p.label+'</option>').join('')}</select></label>
  <label>Reibungskoeffizient μ (frei korrigierbar)<input data-b="mu" type="number" min="0" max="1.5" step="any" value="0.8"></label>
  <label>Bremsausnutzung (%)<input data-b="efficiency" type="number" min="1" max="100" step="any" value="100"></label>
  <label>Fahrbahntemperatur (°C, optional)<input data-b="temperature" type="number" min="-80" max="100" step="any" placeholder="Nicht bekannt"></label>
  <p data-road-hint class="note" role="status"></p>
  <p class="note">Profile und Bereiche sind illustrative Annahmen, keine gemessenen oder garantierten Werte. Temperatur wird dokumentiert, aber nicht pauschal in μ umgerechnet. Bei Glätte, Öl, Wasser und losem Untergrund besonders unsicher; Aquaplaning und Einsinken werden nicht simuliert.</p></div>
  <label data-manual-field>Verzögerung (m/s²)<input data-b="deceleration" type="number" min="0.1" max="20" step="any" value="7.5"></label>
  <label>Verfügbarer Abstand (m)<input data-b="available" type="number" min="0" max="10000" step="any" value="25"></label>
  <p class="note">Beispielwerte, keine garantierten Bremsleistungen. Untergrund, Reifen, Gefälle und ABS beeinflussen die tatsächliche Verzögerung.</p>
  <button type="button" data-calc="braking" class="primary full">Bremsweg berechnen</button>
  <p data-result="braking" class="note" role="status" aria-live="polite"></p></fieldset>
  <fieldset><legend>Szenarienvergleich (bis zum Schließen der App)</legend><button type="button" data-save>Aktuelle Eingaben und Ergebnisse als Variante speichern</button><button type="button" data-clear>Varianten löschen</button><div data-variants></div><p data-compare-status class="note" role="status"></p></fieldset>`;
  d.body.append(dialog);
  const q=s=>dialog.querySelector(s), get=(attr)=>Object.fromEntries(Array.from(dialog.querySelectorAll('['+attr+']'),el=>[el.getAttribute(attr),el.value]));
  const f=(v,digits=2)=>Number(v).toLocaleString('de-DE',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const vtext=v=>f(v.speed)+' km/h · Richtung '+(v.heading===null?'Stillstand':f(v.heading,1)+'°')+' · Δv '+f(v.deltaV)+' km/h';
  const collisionText=r=>'A nach Stoß: '+vtext(r.a)+' | B nach Stoß: '+vtext(r.b)+' | Normale Annäherung: '+f(r.closing)+' km/h | Impuls: '+f(r.impulse,0)+' Ns | Energieverlust im Modell: '+f(r.energyLost/1000)+' kJ.';
  const brakeText=r=>(r.road?r.road.label+' · μ '+f(r.road.mu,3)+' · '+f(r.road.efficiency*100,1)+' % · '+(r.road.temperature===null?'Temperatur unbekannt':f(r.road.temperature,1)+' °C')+' · ':'')+'Verzögerung '+f(r.deceleration,3)+' m/s² · '+(r.deceleration===0&&r.stoppingDistance===Infinity?'Kein Stillstand im Modell bei μ = 0. · ':'')+'Reaktionsweg '+f(r.reactionDistance)+' m · Bremsweg '+f(r.brakingDistance)+' m · Anhalteweg '+f(r.stoppingDistance)+' m · Zeit '+f(r.stoppingTime)+' s · Restgeschwindigkeit am Hindernis '+f(r.residualSpeed)+' km/h · '+(r.canStop?'Anhalten rechnerisch möglich.':'Abstand reicht im Modell nicht aus.');
  const variants=[];
  function syncRoad(){
    const road=q('[data-b="mode"]').value==='friction';
    q('[data-road-fields]').hidden=!road;q('[data-manual-field]').hidden=road;
    for(const el of q('[data-road-fields]').querySelectorAll('input,select'))el.disabled=!road;
    q('[data-b="deceleration"]').disabled=road;
    const profile=P.profiles[q('[data-b="profile"]').value],hint=q('[data-road-hint]');
    try{const r=P.friction(get('data-b'));hint.textContent='Startannahme μ '+f(profile.mu,2)+' · beispielhafter Bereich '+f(profile.low,2)+'–'+f(profile.high,2)+' (keine Grenzwerte) · aktuell '+f(r.deceleration,3)+' m/s².'+(r.mu<profile.low||r.mu>profile.high?' Eigener Wert außerhalb der Beispielspanne.':'');}
    catch(e){hint.textContent=e.message}
  }
  q('[data-b="profile"]').addEventListener('change',()=>{q('[data-b="mu"]').value=P.profiles[q('[data-b="profile"]').value].mu;syncRoad();q('[data-result="braking"]').textContent='Fahrbahnprofil geändert – bitte neu berechnen.';});
  q('[data-b="mode"]').addEventListener('change',()=>{syncRoad();q('[data-result="braking"]').textContent='Bremsmodell geändert – bitte neu berechnen.';});
  syncRoad();
  function calc(kind){
    const out=q('[data-result="'+kind+'"]');
    try{const r=kind==='collision'?P.collision(get('data-p')):P.braking(get('data-b'));out.textContent=kind==='collision'?collisionText(r):brakeText(r);return r}
    catch(e){out.textContent=e.message;return null}
  }
  q('[data-calc="collision"]').onclick=()=>calc('collision');q('[data-calc="braking"]').onclick=()=>calc('braking');
  function showVariants(){
    const area=q('[data-variants]');area.replaceChildren();
    variants.forEach((v,i)=>{const el=d.createElement('details'),title=d.createElement('summary'),p=d.createElement('p'),inputs=d.createElement('p');title.textContent='Variante '+(i+1);p.textContent=collisionText(v.c)+' '+brakeText(v.b);inputs.textContent='Stoß: A '+v.pi.massA+' kg, '+v.pi.speedA+' km/h, '+v.pi.headingA+'°; B '+v.pi.massB+' kg, '+v.pi.speedB+' km/h, '+v.pi.headingB+'°; Normale '+v.pi.normal+'°, e='+v.pi.restitution+'. Bremsen: '+v.bi.speed+' km/h, '+v.bi.reaction+' s, '+f(v.b.deceleration,3)+' m/s², Abstand '+v.bi.available+' m.';const restore=d.createElement('button');restore.type='button';restore.textContent='Eingaben wiederherstellen';restore.onclick=()=>{for(const [attr,values] of [['data-p',v.pi],['data-b',v.bi]])for(const el of dialog.querySelectorAll('['+attr+']'))el.value=values[el.getAttribute(attr)];syncRoad();calc('collision');calc('braking')};el.append(title,inputs,p,restore);area.append(el)});
  }
  q('[data-save]').onclick=()=>{const c=calc('collision'),b=calc('braking'),status=q('[data-compare-status]');if(!c||!b){status.textContent='Bitte beide Eingaben korrigieren.';return}if(variants.length>=10){status.textContent='Maximal zehn Varianten. Erst Varianten löschen.';return}variants.push({c,b,pi:get('data-p'),bi:get('data-b')});showVariants();status.textContent='Variante '+variants.length+' gespeichert.'};
  q('[data-clear]').onclick=()=>{variants.length=0;showVariants();q('[data-compare-status]').textContent='Varianten gelöscht.'};
  q('[data-close]').onclick=()=>dialog.close();btn.onclick=()=>{if(typeof recording!=='undefined'&&recording)return;if(!dialog.open){dialog.showModal();calc('collision');calc('braking')}};
  dialog.addEventListener('input',e=>{if(e.target.hasAttribute('data-p'))q('[data-result="collision"]').textContent='Eingaben geändert – bitte neu berechnen.';if(e.target.hasAttribute('data-b')){syncRoad();q('[data-result="braking"]').textContent='Eingaben geändert – bitte neu berechnen.';}});
};
const api=physicsFactory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.UnfallPhysics=api;mountPhysics(api);}
})(typeof window!=='undefined'?window:globalThis);
