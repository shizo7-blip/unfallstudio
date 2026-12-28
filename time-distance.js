/* SPDX-License-Identifier: GPL-3.0-or-later
 * Read-only sampled motion analysis. All physical units depend on the scene scale.
 */
(function(root){
'use strict';
const STEP=.05,MAX_SERIES=6;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function calculate(scene,model,ids){
 const duration=scene.duration,scale=Number.isFinite(scene.metersPerPixel)&&scene.metersPerPixel>0?scene.metersPerPixel:null;
 if(!Number.isFinite(duration)||duration<=0||duration>120)throw Error('Ungültiges Zeitfenster.');
 const vehicles=[...new Set(ids)].map(id=>scene.vehicles.find(v=>v.id===id)).filter(Boolean).slice(0,MAX_SERIES);
 // Uniform display/export intervals plus planned waypoint boundaries to retain sharp turns and stop phases.
 const count=Math.ceil(duration/STEP),timestamps=new Set(Array.from({length:count+1},(_,i)=>Math.min(duration,i*STEP)));
 for(const v of vehicles){if(typeof model.waypoints!=='function')continue;for(const p of model.waypoints(v)){if(Number.isFinite(p.t)&&p.t>0&&p.t<duration)timestamps.add(p.t)}}
 const times=[...timestamps].sort((a,b)=>a-b).filter((t,i,all)=>i===0||t-all[i-1]>1e-8);times[times.length-1]=duration;
 const series=vehicles.map(v=>{
  let distance=0;const points=times.map((t,i)=>{
   const p=model.pose(v,t);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('Ungültige Szenenposition.');
   return {t,x:p.x,y:p.y,distance:0,speed:0};
  });
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],delta=Math.hypot(b.x-a.x,b.y-a.y)*(scale||1);distance+=delta;b.distance=distance;b.speed=delta/(b.t-a.t)*(scale?3.6:1)}
  if(points.length>1)points[0].speed=points[1].speed;
  return {id:v.id,label:v.label||v.id,points};
 });
 const separation=series.length===2?times.map((t,i)=>({t,distance:Math.hypot(series[0].points[i].x-series[1].points[i].x,series[0].points[i].y-series[1].points[i].y)*(scale||1)})):null;
 return {duration,scale,step:STEP,series,separation,distanceUnit:scale?'m':'px',speedUnit:scale?'km/h':'px/s'};
}
function at(points,t){
 if(!points.length)return null;t=clamp(t,points[0].t,points[points.length-1].t);let lo=0,hi=points.length-1;
 while(hi-lo>1){let mid=(lo+hi)>>1;if(points[mid].t<t)lo=mid;else hi=mid}
 const a=points[lo],b=points[hi],f=b.t===a.t?0:(t-a.t)/(b.t-a.t);
 const value={t,distance:a.distance+(b.distance-a.distance)*f};
 // Speed is interval mean ending at this sample, not instantaneous collision velocity.
 if('speed' in b){value.speed=t<=points[0].t?points[0].speed:b.speed;value.x=a.x+(b.x-a.x)*f;value.y=a.y+(b.y-a.y)*f}
 return value;
}
function cell(v){let s=String(v??'');if(/^[\s]*[=+@\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
const num=v=>Number.isFinite(v)?v.toFixed(6).replace(/\.?0+$/,'').replace('.',','):'';
function csv(data,source){
 const rows=['Quelle;Maßstab_m_pro_px;Max_Intervall_s;Zeit_s;Beteiligter_ID;Beteiligter;Weg_'+data.distanceUnit+';Intervalltempo_'+data.speedUnit+';X_px;Y_px;Mittelpunktsabstand_'+data.distanceUnit];
 for(const s of data.series)for(let i=0;i<s.points.length;i++){const p=s.points[i];rows.push([cell(source),num(data.scale),num(data.step),num(p.t),cell(s.id),cell(s.label),num(p.distance),num(p.speed),num(p.x),num(p.y),num(data.separation?.[i]?.distance)].join(';'))}
 return '\ufeff'+rows.join('\r\n')+'\r\n';
}
root.UnfallTimeDistance={calculate,at,csv,STEP,MAX_SERIES};if(typeof module!=='undefined')module.exports=root.UnfallTimeDistance;
})(typeof window!=='undefined'?window:globalThis);
