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
  function braking(p){
    const v=num(p.speed,'Geschwindigkeit (km/h)',0,400)/3.6,t=num(p.reaction,'Reaktionszeit (s)',0,10),d=num(p.deceleration,'Verzögerung (m/s²)',0.1,20);
    const reactionDistance=v*t,brakingDistance=v*v/(2*d),brakingTime=v/d;
    const available=num(p.available,'Verfügbarer Abstand (m)',0,10000);
    const remaining=Math.max(0,available-reactionDistance);
    return {reactionDistance,brakingDistance,stoppingDistance:reactionDistance+brakingDistance,stoppingTime:v===0?0:t+brakingTime,residualSpeed:3.6*Math.sqrt(Math.max(0,v*v-2*d*remaining)),canStop:available+1e-9>=reactionDistance+brakingDistance};
  }
  return Object.freeze({collision,braking});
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
  <label>Verzögerung (m/s²)<input data-b="deceleration" type="number" min="0.1" max="20" step="any" value="7.5"></label>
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
  const brakeText=r=>'Reaktionsweg '+f(r.reactionDistance)+' m · Bremsweg '+f(r.brakingDistance)+' m · Anhalteweg '+f(r.stoppingDistance)+' m · Zeit '+f(r.stoppingTime)+' s · Restgeschwindigkeit am Hindernis '+f(r.residualSpeed)+' km/h · '+(r.canStop?'Anhalten rechnerisch möglich.':'Abstand reicht im Modell nicht aus.');
  const variants=[];
  function calc(kind){
    const out=q('[data-result="'+kind+'"]');
    try{const r=kind==='collision'?P.collision(get('data-p')):P.braking(get('data-b'));out.textContent=kind==='collision'?collisionText(r):brakeText(r);return r}
    catch(e){out.textContent=e.message;return null}
  }
  q('[data-calc="collision"]').onclick=()=>calc('collision');q('[data-calc="braking"]').onclick=()=>calc('braking');
  function showVariants(){
    const area=q('[data-variants]');area.replaceChildren();
    variants.forEach((v,i)=>{const el=d.createElement('details'),title=d.createElement('summary'),p=d.createElement('p'),inputs=d.createElement('p');title.textContent='Variante '+(i+1);p.textContent=collisionText(v.c)+' '+brakeText(v.b);inputs.textContent='Stoß: A '+v.pi.massA+' kg, '+v.pi.speedA+' km/h, '+v.pi.headingA+'°; B '+v.pi.massB+' kg, '+v.pi.speedB+' km/h, '+v.pi.headingB+'°; Normale '+v.pi.normal+'°, e='+v.pi.restitution+'. Bremsen: '+v.bi.speed+' km/h, '+v.bi.reaction+' s, '+v.bi.deceleration+' m/s², Abstand '+v.bi.available+' m.';const restore=d.createElement('button');restore.type='button';restore.textContent='Eingaben wiederherstellen';restore.onclick=()=>{for(const [attr,values] of [['data-p',v.pi],['data-b',v.bi]])for(const el of dialog.querySelectorAll('['+attr+']'))el.value=values[el.getAttribute(attr)];calc('collision');calc('braking')};el.append(title,inputs,p,restore);area.append(el)});
  }
  q('[data-save]').onclick=()=>{const c=calc('collision'),b=calc('braking'),status=q('[data-compare-status]');if(!c||!b){status.textContent='Bitte beide Eingaben korrigieren.';return}if(variants.length>=10){status.textContent='Maximal zehn Varianten. Erst Varianten löschen.';return}variants.push({c,b,pi:get('data-p'),bi:get('data-b')});showVariants();status.textContent='Variante '+variants.length+' gespeichert.'};
  q('[data-clear]').onclick=()=>{variants.length=0;showVariants();q('[data-compare-status]').textContent='Varianten gelöscht.'};
  q('[data-close]').onclick=()=>dialog.close();btn.onclick=()=>{if(typeof recording!=='undefined'&&recording)return;if(!dialog.open){dialog.showModal();calc('collision');calc('braking')}};
  dialog.addEventListener('input',e=>{if(e.target.hasAttribute('data-p'))q('[data-result="collision"]').textContent='Eingaben geändert – bitte neu berechnen.';if(e.target.hasAttribute('data-b'))q('[data-result="braking"]').textContent='Eingaben geändert – bitte neu berechnen.'});
};
const api=physicsFactory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.UnfallPhysics=api;mountPhysics(api);}
})(typeof window!=='undefined'?window:globalThis);
