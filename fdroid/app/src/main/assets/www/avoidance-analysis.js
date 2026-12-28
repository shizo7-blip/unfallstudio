/* SPDX-License-Identifier: GPL-3.0-or-later
 * Counterfactual longitudinal braking on an existing planned route.
 * Screening of two rectangular footprints at sampled scene times; no accident solver.
 */
(function(root){
'use strict';
const STEP=.025,EPS=1e-8,MAX_SPEED=400;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const delta=(a,b)=>((b-a+540)%360+360)%360-180;
const collisions=root.UnfallCollisions||(typeof module!=='undefined'?require('./collisions.js'):null);
function eligible(scene,v){return !!v&&!v.parentId&&!scene.vehicles.some(o=>o.parentId===v.id)}
function config(scene,s){
 if(!finite(scene.metersPerPixel,Number.MIN_VALUE,Infinity))throw Error('Zuerst den Kartenmaßstab festlegen.');
 if(!finite(scene.duration,1,120))throw Error('Ungültiges Zeitfenster.');
 const a=scene.vehicles.find(v=>v.id===s.a),b=scene.vehicles.find(v=>v.id===s.b);
 if(!eligible(scene,a)||!eligible(scene,b)||a===b)throw Error('Zwei unterschiedliche, nicht gekoppelte Beteiligte auswählen.');
 if(!finite(s.trigger,0,scene.duration))throw Error('Ereigniszeit liegt außerhalb des Szenenfensters.');
 if(!finite(s.speed,0,MAX_SPEED))throw Error('Ausgangstempo zwischen 0 und 400 km/h.');
 if(!finite(s.reaction,0,10))throw Error('Reaktionszeit zwischen 0 und 10 s.');
 if(!finite(s.deceleration,.1,20))throw Error('Konstante Verzögerung zwischen 0,1 und 20 m/s².');
 return {a,b};
}
function sampleTimes(start,end,waypoints=[],extra=[]){
 const times=new Set([start,end]);for(let i=1;i<=Math.ceil((end-start)/STEP);i++)times.add(Math.min(end,start+i*STEP));
 for(const t of [...waypoints,...extra])if(Number.isFinite(t)&&t>=start&&t<=end)times.add(t);
 const sorted=[...times].sort((a,b)=>a-b),unique=[];for(const t of sorted){if(!unique.length||t-unique.at(-1)>1e-8)unique.push(t)}unique[unique.length-1]=end;return unique;
}
function poseAt(model,v,t){const p=model.pose(v,t);if(!p||![p.x,p.y,p.a].every(Number.isFinite))throw Error('Ungültige Fahrzeugposition.');return {x:p.x,y:p.y,a:p.a}}
function timesFor(model,v){return typeof model.waypoints==='function'?model.waypoints(v).map(p=>p.t):v.keys.map(k=>k.t)}
function track(scene,model,v,start,end,extra=[]){
 let distance=0;const points=sampleTimes(start,end,timesFor(model,v),extra).map((t,i,ts)=>({t,...poseAt(model,v,t),distance:0,speed:0}));
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],d=Math.hypot(b.x-a.x,b.y-a.y)*scene.metersPerPixel;distance+=d;b.distance=distance;b.speed=d/(b.t-a.t)*3.6}
 if(points.length>1)points[0].speed=points[1].speed;return points;
}
function estimateSpeed(scene,model,id,t){
 if(!finite(scene.metersPerPixel,Number.MIN_VALUE,Infinity)||!finite(t,0,scene.duration))throw Error('Maßstab und Zeitpunkt prüfen.');
 const v=scene.vehicles.find(v=>v.id===id);if(!v)throw Error('Beteiligten auswählen.');
 // Backward mean over up to 100 ms; at scene start use forward interval.
 const lo=t>EPS?Math.max(0,t-.1):0,hi=t>EPS?t:Math.min(scene.duration,.1);
 if(hi-lo<EPS)return 0;
 const p=track(scene,model,v,lo,hi);return p.at(-1).distance/(hi-lo)*3.6;
}
function interpolate(a,b,f){return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,a:a.a+delta(a.a,b.a)*f}}
function pathPose(path,distance){
 if(distance<0||distance>path.at(-1).distance+EPS)return null;
 if(distance<=EPS)return {x:path[0].x,y:path[0].y,a:path[0].a};
 // First sample reaching the distance. Stationary intervals create duplicate distances.
 let lo=0,hi=path.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(path[mid].distance<distance)lo=mid;else hi=mid}
 const a=path[lo],b=path[hi],den=b.distance-a.distance;
 return interpolate(a,b,den>EPS?clamp((distance-a.distance)/den,0,1):1);
}
function braking(s,t){
 const v=s.speed/3.6,elapsed=Math.max(0,t-s.trigger),react=Math.min(elapsed,s.reaction),brake=Math.max(0,elapsed-s.reaction),u=Math.min(brake,v/s.deceleration);
 return {distance:v*react+v*u-.5*s.deceleration*u*u,speed:Math.max(0,v-s.deceleration*u)*3.6};
}
function event(rows,key){const i=rows.findIndex(r=>r[key]===true);return i<0?null:{t:rows[i].t,lower:i?rows[i-1].t:null,speed:key==='baseOverlap'?rows[i].baseSpeed:rows[i].variantSpeed}}
function run(scene,model,s){
 const {a,b}=config(scene,s),v=s.speed/3.6,brakeStart=s.trigger+s.reaction,stopTime=v<=EPS?s.trigger:brakeStart+v/s.deceleration,reactionDistance=v*s.reaction,brakeDistance=v*v/(2*s.deceleration),stopDistance=reactionDistance+brakeDistance;
 const end=Math.max(s.trigger,Math.min(120,a.keys.at(-1).t)),path=track(scene,model,a,s.trigger,end);
 const times=sampleTimes(0,scene.duration,[...timesFor(model,a),...timesFor(model,b)],[s.trigger,brakeStart,stopTime]);
 let previous=null,firstUnknown=null,coarseIntervals=0;const rows=[];const move=(v,p,q)=>Math.hypot(p.x-q.x,p.y-q.y)+Math.abs(delta(p.a,q.a))*Math.PI/180*Math.hypot(v.l,v.w)/2;const limit=Math.min(a.l,a.w,b.l,b.w)/2;
 for(const t of times){
  const base=poseAt(model,a,t),other=poseAt(model,b,t),baseSpeed=previous?Math.hypot(base.x-previous.base.x,base.y-previous.base.y)*scene.metersPerPixel/(t-previous.t)*3.6:0;
  let hypot=null,variantSpeed=null,distance=null;
  if(t<s.trigger-EPS){hypot=base;variantSpeed=baseSpeed}
  else {const q=braking(s,t);distance=q.distance;hypot=pathPose(path,q.distance);if(hypot)variantSpeed=q.speed;else if(firstUnknown===null)firstUnknown=t}
  const baseOverlap=!!collisions.contact(a,base,b,other),variantOverlap=hypot?!!collisions.contact(a,hypot,b,other):null;
  if(previous){const otherMove=move(b,previous.other,other),baseMove=move(a,previous.base,base),variantMove=previous.variant&&hypot?move(a,previous.variant,hypot):0;if(otherMove+Math.max(baseMove,variantMove)>limit)coarseIntervals++}
  const r={t,base,other,variant:hypot,baseSpeed,variantSpeed,distance,baseOverlap,variantOverlap};rows.push(r);previous=r;
 }
 if(rows.length>1){rows[0].baseSpeed=rows[1].baseSpeed;if(rows[0].t<s.trigger-EPS)rows[0].variantSpeed=rows[0].baseSpeed}
 const baseEvent=event(rows,'baseOverlap'),variantEvent=event(rows,'variantOverlap');
 return {rows,step:STEP,coarseIntervals,baseEvent,variantEvent,firstUnknown,stopTime,brakeStart,reactionDistance,brakeDistance,stopDistance,availablePath:path.at(-1).distance,stopInWindow:stopTime<=scene.duration+EPS,stopOnRoute:stopDistance<=path.at(-1).distance+EPS};
}
function at(result,t){
 const rows=result.rows;t=clamp(t,rows[0].t,rows.at(-1).t);let lo=0,hi=rows.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(rows[mid].t<t)lo=mid;else hi=mid}
 const a=rows[lo],b=rows[hi];if(Math.abs(t-a.t)<EPS)return a;if(Math.abs(t-b.t)<EPS)return b;
 const f=(t-a.t)/(b.t-a.t),variant=a.variant&&b.variant?interpolate(a.variant,b.variant,f):null;
 return {t,base:interpolate(a.base,b.base,f),other:interpolate(a.other,b.other,f),variant,baseSpeed:b.baseSpeed,variantSpeed:variant?a.variantSpeed+(b.variantSpeed-a.variantSpeed)*f:null,distance:a.distance!==null&&b.distance!==null?a.distance+(b.distance-a.distance)*f:null,baseOverlap:a.baseOverlap,variantOverlap:variant?a.variantOverlap:null};
}
function interpretation(r,s){
 if(!r.baseEvent)return 'Im Ausgangsverlauf keine Überdeckung des gewählten Paares an Stichproben. Kein Vergleichsereignis.';
 if(r.baseEvent.t<s.trigger-EPS)return 'Ausgangsüberdeckung bereits vor gewähltem Ereignis. Dieses Ereignis ist kein geeigneter Reaktionsbezug.';
 if(r.variantEvent)return 'Auch im hypothetischen Verlauf wurde eine Umrissüberdeckung festgestellt. Zeitpunkt und Tempo sind Modellwerte.';
 if(r.firstUnknown!==null)return 'Hypothetischer Verlauf ab Ende des vorgegebenen Weges nicht auswertbar. Keine Aussage zur Vermeidung möglich.';
 if(r.coarseIntervals)return 'Im hypothetischen Verlauf keine Überdeckung an Stichproben, aber einzelne Abtastschritte sind relativ zur Fahrzeuggröße groß. Keine Aussage zur Vermeidung möglich.';
 if(!r.stopInWindow)return 'Keine Überdeckung an Stichproben im Zeitfenster; Anhaltevorgang reicht über das Zeitfenster hinaus. Keine Aussage zur Vermeidung möglich.';
 return 'Im hypothetischen Verlauf keine Umrissüberdeckung an Stichproben. Das ist kein Nachweis einer tatsächlichen Unfallvermeidbarkeit.';
}
function csv(r,s,scene){
 const str=value=>{let s=String(value??'');if(/^[\s]*[=+@\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'},n=v=>Number.isFinite(v)?String(Number(v.toPrecision(10))).replace('.',','):'';
 const rows=['Quelle;Maßstab_m_pro_px;Abtastung_s;A_ID;B_ID;Ereignisquelle;Ereignis_s;Ausgangstempoquelle;Ausgangstempo_km_h;Reaktion_s;Verzögerung_m_s2;Zeit_s;Basis_X_px;Basis_Y_px;Basis_Intervalltempo_km_h;Variante_X_px;Variante_Y_px;Variante_Tempo_km_h;Variante_Weg_ab_Ereignis_m;B_X_px;B_Y_px;Basis_Überdeckung;Variante_Überdeckung'];
 for(const q of r.rows)rows.push([str('Vorgegebener Fahrweg / hypothetisches Bremsen'),n(scene.metersPerPixel),n(r.step),str(s.a),str(s.b),str(s.triggerSource||'Manuell'),n(s.trigger),str(s.speedSource||'Manuell'),n(s.speed),n(s.reaction),n(s.deceleration),n(q.t),n(q.base.x),n(q.base.y),n(q.baseSpeed),n(q.variant?.x),n(q.variant?.y),n(q.variantSpeed),n(q.distance),n(q.other.x),n(q.other.y),q.baseOverlap?'1':'0',q.variantOverlap===null?'':q.variantOverlap?'1':'0'].join(';'));
 return '\ufeff'+rows.join('\r\n')+'\r\n';
}
root.UnfallAvoidance={STEP,config,eligible,estimateSpeed,run,at,braking,pathPose,interpretation,csv};if(typeof module!=='undefined')module.exports=root.UnfallAvoidance;
})(typeof window!=='undefined'?window:globalThis);
