/* SPDX-License-Identifier: GPL-3.0-or-later
 * Schematic traffic visibility on a flat calibrated map, not perception evidence.
 */
(function(root){
'use strict';
const STEP=.1,EPS=1e-8,RAD=Math.PI/180;
const heights={car:1.5,wagon_black:1.5,suv:1.8,van:2.4,truck:3.5,semi:3.8,bus:3.2,tractor:2.8,tractor_jd6m155:2.9,trailer:2.4,motorcycle:1.5,bicycle:1.7,pedestrian:1.75,scooter:1.7,tram:3.4,emergency:2.7};
const height=v=>heights[v.type]||1.7;
const defaultEye=v=>['truck','semi','bus','tractor','tractor_jd6m155','tram'].includes(v.type)?2.4:['pedestrian','bicycle','scooter','motorcycle'].includes(v.type)?1.6:1.2;
const wrap=a=>((a+540)%360+360)%360-180;
const validN=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
function validate(scene){
 if(scene.sightObstacles==null)return;
 if(!Array.isArray(scene.sightObstacles)||scene.sightObstacles.length>100)throw Error('Maximal 100 manuelle Sichthindernisse.');
 const ids=new Set();
 for(const o of scene.sightObstacles){if(typeof o.id!=='string'||!o.id||o.id.length>120||ids.has(o.id)||typeof o.label!=='string'||!o.label.trim()||o.label.length>80||!validN(o.height,.1,100)||!validN(o.x0,0,scene.w)||!validN(o.x1,0,scene.w)||!validN(o.y0,0,scene.h)||!validN(o.y1,0,scene.h)||o.x1-o.x0<EPS||o.y1-o.y0<EPS)throw Error('Ungültiges Sichthindernis.');ids.add(o.id)}
}
function rescale(scene,x,y){for(const o of scene.sightObstacles||[]){o.x0*=x;o.x1*=x;o.y0*=y;o.y1*=y}}
function rectangle(a,b,label,h,id,scene){
 const o={id,label:label.trim(),height:h,x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),y0:Math.min(a.y,b.y),y1:Math.max(a.y,b.y)};
 validate({...scene,sightObstacles:[...(scene.sightObstacles||[]),o]});return o;
}
function bbox(rings){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const ring of rings)for(const p of ring){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}return {x0,y0,x1,y1}}
function prepare(scene){
 const staticShapes=[];
 for(const b of scene.buildings||[])for(const rings of b.footprints||[]){if(rings[0]?.length>=3&&validN(b.height,.01,300))staticShapes.push({kind:'building',id:b.id,label:b.label,height:b.height,rings,...bbox(rings)})}
 for(const o of scene.sightObstacles||[])staticShapes.push({kind:'manual',...o});
 return staticShapes;
}
function slab(a,b,lo,hi,interval){
 const d=b-a;if(Math.abs(d)<EPS)return a>=lo-EPS&&a<=hi+EPS?interval:null;
 const u=(lo-a)/d,v=(hi-a)/d,l=Math.max(interval[0],Math.min(u,v)),h=Math.min(interval[1],Math.max(u,v));return l<=h+EPS?[l,h]:null;
}
function boxHit(a,b,box,height){
 let interval=slab(a.x,b.x,box.x0,box.x1,[0,1]);if(!interval)return null;
 interval=slab(a.y,b.y,box.y0,box.y1,interval);if(!interval)return null;
 interval=slab(a.z,b.z,0,height,interval);return interval&&interval[1]>EPS&&interval[0]<1-EPS?Math.max(EPS,interval[0]):null;
}
const cross=(x,y,u,v)=>x*v-y*u;
function onEdge(p,a,b){const dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(cross(dx,dy,p.x-a.x,p.y-a.y))>EPS*Math.max(1,Math.hypot(dx,dy)))return false;return p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS}
function ringState(p,ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[j],b=ring[i];if(onEdge(p,a,b))return 2;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside?1:0}
function filled(p,rings){const outer=ringState(p,rings[0]);if(!outer)return false;if(outer===2)return true;for(const ring of rings.slice(1)){const v=ringState(p,ring);if(v===2)return true;if(v===1)return false}return true}
function polygonHit(a,b,shape){
 if(boxHit(a,b,shape,shape.height)===null)return null;
 const dx=b.x-a.x,dy=b.y-a.y,denom=dx*dx+dy*dy,times=[0,1];
 if(denom<EPS){const i=slab(a.z,b.z,0,shape.height,[0,1]);return filled(a,shape.rings)&&i&&i[1]>EPS&&i[0]<1-EPS?Math.max(EPS,i[0]):null}
 for(const ring of shape.rings)for(let i=0;i<ring.length;i++){const c=ring[i],d=ring[(i+1)%ring.length],ex=d.x-c.x,ey=d.y-c.y,den=cross(dx,dy,ex,ey),qx=c.x-a.x,qy=c.y-a.y;
  if(Math.abs(den)>EPS){const t=cross(qx,qy,ex,ey)/den,u=cross(qx,qy,dx,dy)/den;if(t>=0&&t<=1&&u>=-EPS&&u<=1+EPS)times.push(t)}
  else if(Math.abs(cross(qx,qy,dx,dy))<EPS){for(const p of [c,d]){const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/denom;if(t>=0&&t<=1)times.push(t)}}
 }
 times.sort((a,b)=>a-b);for(let i=0;i<times.length;i++){const t=times[i],point={x:a.x+dx*t,y:a.y+dy*t},z=a.z+(b.z-a.z)*t;if(t>EPS&&t<1-EPS&&z>=0&&z<=shape.height+EPS&&filled(point,shape.rings))return t;
  if(i===times.length-1||times[i+1]-t<EPS)continue;const mid=(t+times[i+1])/2;
  if(!filled({x:a.x+dx*mid,y:a.y+dy*mid},shape.rings))continue;
  const interval=slab(a.z,b.z,0,shape.height,[t,times[i+1]]);if(interval&&interval[1]>EPS&&interval[0]<1-EPS)return Math.max(EPS,interval[0])
 }return null;
}
function vehicleHit(a,b,v,p){
 const co=Math.cos(p.a*RAD),si=Math.sin(p.a*RAD),local=q=>({x:(q.x-p.x)*co+(q.y-p.y)*si,y:-(q.x-p.x)*si+(q.y-p.y)*co,z:q.z});
 return boxHit(local(a),local(b),{x0:-v.l/2,x1:v.l/2,y0:-v.w/2,y1:v.w/2},height(v))
}
function config(scene,settings){
 if(!validN(scene.metersPerPixel,Number.MIN_VALUE,Infinity))throw Error('Zuerst den Kartenmaßstab festlegen.');
 const A=scene.vehicles.find(v=>v.id===settings.a),B=scene.vehicles.find(v=>v.id===settings.b);
 if(!A||!B||A===B)throw Error('Zwei unterschiedliche Beteiligte auswählen.');
 for(const h of [settings.eyeA,settings.eyeB])if(!validN(h,.3,5))throw Error('Augen-/Referenzhöhe zwischen 0,3 und 5 m.');
 for(const look of [settings.lookA,settings.lookB])if(!validN(look,-180,180))throw Error('Blickrichtung zwischen −180° und 180°.');
 if(!validN(settings.fov,20,360))throw Error('Horizontaler Sichtsektor zwischen 20° und 360°.');
 return {A,B,settings};
}
function direction(scene,v,target,p,q,eye,targetEye,look,fov,others,shapes){
 const angle=p.a*RAD,centered=['pedestrian','bicycle','scooter','motorcycle'].includes(v.type),front=centered?0:v.l*.12,side=centered?0:v.w*.25;
 const from={x:p.x+Math.cos(angle)*front+Math.sin(angle)*side,y:p.y+Math.sin(angle)*front-Math.cos(angle)*side,z:eye},to={x:q.x,y:q.y,z:targetEye};
 const dx=to.x-from.x,dy=to.y-from.y,distance=Math.hypot(dx,dy)*scene.metersPerPixel,heading=wrap(p.a+look),bearing=wrap(Math.atan2(dy,dx)/RAD-heading);
 const result={from,to,heading,bearing,distance,status:'free',blocker:null};
 const outside=p=>p.x<0||p.y<0||p.x>scene.w||p.y>scene.h;
 if(outside(from)||outside(to)||Math.hypot(dx,dy)<EPS){result.status='unknown';return result}
 if(Math.abs(bearing)>fov/2+EPS){result.status='outside';return result}
 let nearest=Infinity;const hit=(t,id,label,kind,height)=>{if(t!==null&&t<nearest){nearest=t;result.blocker={id,label,kind,height,t}}};
 for(const s of shapes)hit(s.rings?polygonHit(from,to,s):boxHit(from,to,s,s.height),s.id,s.label,s.kind,s.height);
 for(const {v:other,p:otherPose} of others)if(other.id!==v.id&&other.id!==target.id){const radius=Math.hypot(other.l,other.w)/2;if(otherPose.x+radius<Math.min(from.x,to.x)||otherPose.x-radius>Math.max(from.x,to.x)||otherPose.y+radius<Math.min(from.y,to.y)||otherPose.y-radius>Math.max(from.y,to.y))continue;hit(vehicleHit(from,to,other,otherPose),other.id,other.label||other.id,'vehicle',height(other))}
 if(result.blocker)result.status='blocked';return result;
}
function evaluate(scene,model,settings,t,prepared){
 const {A,B}=config(scene,settings),shapes=prepared||prepare(scene),others=scene.vehicles.map(v=>({v,p:model.pose(v,t)})),p=others.find(o=>o.v.id===A.id).p,q=others.find(o=>o.v.id===B.id).p;
 return {t,ab:direction(scene,A,B,p,q,settings.eyeA,settings.eyeB,settings.lookA,settings.fov,others,shapes),ba:direction(scene,B,A,q,p,settings.eyeB,settings.eyeA,settings.lookB,settings.fov,others,shapes)};
}
function scan(scene,model,settings){
 config(scene,settings);if(!validN(scene.duration,.01,120))throw Error('Ungültiges Zeitfenster.');
 const shapes=prepare(scene),count=Math.ceil(scene.duration/STEP),rows=Array.from({length:count+1},(_,i)=>evaluate(scene,model,settings,Math.min(scene.duration,i*STEP),shapes));
 return {rows,step:STEP,firstAB:rows.find(r=>r.ab.status==='free')?.t??null,firstBA:rows.find(r=>r.ba.status==='free')?.t??null,shapes};
}
const labels={free:'Sichtlinie frei',blocked:'Sichtlinie verdeckt',outside:'Außerhalb Sichtsektor',unknown:'Nicht beurteilbar'};
function csv(result,settings,scene,source){
 const safe=value=>{let s=String(value??'');if(/^[\s]*[=+@\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'},n=v=>Number.isFinite(v)?String(Number(v.toPrecision(10))).replace('.',','):'';
 const rows=['Quelle;Maßstab_m_pro_px;Abtastung_s;Zeit_s;Richtung;Beobachter_ID;Ziel_ID;Augenhöhe_m;Zielhöhe_m;Blickversatz_grad;Sichtsektor_grad;Ergebnis;Hindernis_ID;Hindernis;Abstand_m;Hindernisart;Hindernishöhe_m'];
 for(const row of result.rows)for(const k of ['ab','ba']){const a=k==='ab',r=row[k];rows.push([safe(source),n(scene.metersPerPixel),n(result.step),n(row.t),safe(k.toUpperCase()),safe(a?settings.a:settings.b),safe(a?settings.b:settings.a),n(a?settings.eyeA:settings.eyeB),n(a?settings.eyeB:settings.eyeA),n(a?settings.lookA:settings.lookB),n(settings.fov),safe(labels[r.status]),safe(r.blocker?.id),safe(r.blocker?.label),n(r.distance),safe(r.blocker?.kind),n(r.blocker?.height)].join(';'))}return '\ufeff'+rows.join('\r\n')+'\r\n';
}
root.UnfallSight={validate,rescale,rectangle,prepare,boxHit,polygonHit,vehicleHit,config,evaluate,scan,defaultEye,height,labels,csv,STEP};if(typeof module!=='undefined')module.exports=root.UnfallSight;
})(typeof window!=='undefined'?window:globalThis);
