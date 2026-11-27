/* Persistent speed markers. Geometry determines time, never the point spacing. */
(function(root){'use strict';
const eps=1e-9,MAX=120;
function has(v){return v.keys?.some(k=>k.speedMark||(k.via||[]).some(p=>p.speedMark))}
function validate(scene){for(const v of scene.vehicles||[])for(const k of v.keys||[])for(const p of [k,...(k.via||[])])if(p.speedMark){const m=p.speedMark;if(!['kmh','pixels'].includes(m.unit)||!Number.isFinite(m.value)||m.value<=0||m.value>100000)throw Error('Ungültige gespeicherte Geschwindigkeit.')} }
function pixels(mark,scene){if(mark.unit==='kmh'){if(!(scene.metersPerPixel>0))throw Error('Für gespeicherte km/h den Kartenmaßstab beibehalten.');return mark.value/(scene.metersPerPixel*3.6)}return mark.value}
function points(v){const out=[];for(let i=0;i<v.keys.length;i++){out.push({p:v.keys[i],keyIndex:i,number:out.length+1});for(const p of v.keys[i].via||[])if(i<v.keys.length-1)out.push({p,keyIndex:i,number:out.length+1})}return out}
function active(v,n){let m=null;for(const q of points(v)){if(q.number>n)break;if(q.p.speedMark)m=q.p.speedMark}return m}
function layout(v,scene){const lengths=UnfallMotion.travelData(v),plans=[],keys=v.keys;let speed=null,t=keys[0].t,tail=keys.length-1;while(tail>0&&lengths[tail-1].length<eps&&Math.abs(UnfallMotion.delta(keys[tail-1].a,keys[tail].a))<eps)tail--;
 for(let i=0;i<keys.length-1;i++){const k=keys[i],end=keys[i+1],anchors=[k,...(k.via||[]),end],route=k.via?.length?UnfallMotion.buildRoute(v,i):null,distances=[0,...(k.via||[]).map((_,j)=>route.table[(j+1)*(route.samplesPerSegment||32)].distance),lengths[i].length],nodes=[{s:0,d:0}];let seconds=0,controlled=!!speed,hold=null;
  if(k.speedMark)speed=k.speedMark;controlled=controlled||!!speed;
  for(let j=0;j<anchors.length-1;j++){if(anchors[j].speedMark){speed=anchors[j].speedMark;controlled=true}const d=distances[j+1]-distances[j];let dt;if(lengths[i].length<eps){hold=k.speedHold??(end.t-k.t);dt=hold/(anchors.length-1)}else dt=speed?d/pixels(speed,scene):(end.t-k.t)*d/lengths[i].length;seconds+=dt;nodes.push({s:seconds,d:distances[j+1]})}
  if(!Number.isFinite(seconds)||seconds<eps)throw Error('Bewegungspunkte sind zu dicht oder die Geschwindigkeit ist zu hoch.');plans.push({key:k,t,until:t+seconds,timing:controlled&&lengths[i].length>eps?{nodes,total:seconds,length:lengths[i].length}:null,hold});t+=seconds;
 }
 let movingEnd=tail===keys.length-1?t:plans[tail]?.t??t;if(movingEnd>MAX+eps)throw Error('Diese Fahrt benötigt '+movingEnd.toFixed(2)+' s. Maximal 120 s sind möglich.');
 return {v,plans,tail,movingEnd:Math.min(MAX,movingEnd),tailTimes:keys.slice(tail).map(k=>k.t),last:t};
}
function reflow(scene){validate(scene);const layouts=[];let duration=scene.duration;for(const v of scene.vehicles||[]){if(!has(v)){delete v.speedNeedsScale;for(const k of v.keys||[])delete k.speedTiming;continue}if(!(scene.metersPerPixel>0)&&points(v).some(q=>q.p.speedMark?.unit==='kmh')){v.speedNeedsScale=true;for(const k of v.keys)delete k.speedTiming;continue}delete v.speedNeedsScale;if(v.parentId)continue;const l=layout(v,scene);layouts.push(l);duration=scene.duration}
 if(duration>MAX)throw Error('Maximale Szenendauer: 120 s.');for(const l of layouts){const {v,plans,tail}=l,oldTail=v.keys[tail].t,oldEnd=v.keys.at(-1).t;for(let i=0;i<plans.length;i++){const p=plans[i];p.key.t=p.t;if(p.timing){p.key.speedTiming=p.timing;p.key.pace='constant'}else delete p.key.speedTiming;if(p.hold!=null&&i<tail)p.key.speedHold=p.hold}v.keys.at(-1).t=l.last;
  if(tail<v.keys.length-1){const start=l.movingEnd,span=Math.max(eps,oldEnd-oldTail),finish=Math.max(duration,start+eps*(v.keys.length-tail));for(let i=tail;i<v.keys.length;i++)v.keys[i].t=start+(finish-start)*(l.tailTimes[i-tail]-oldTail)/span}
 }
 scene.duration=duration;return scene}
function apply(scene,id,n,value,unit,following=false){const next={...scene,vehicles:JSON.parse(JSON.stringify(scene.vehicles))},v=next.vehicles.find(v=>v.id===id);if(!v||v.parentId)throw Error('Unabhängigen Beteiligten auswählen.');const p=points(v).find(p=>p.number===n);if(!p)throw Error('Geschwindigkeits-Wegpunkt fehlt.');if(unit==='kmh'&&!(scene.metersPerPixel>0))throw Error('Zuerst den Kartenmaßstab festlegen.');const mark={value:Number(value),unit};p.p.speedMark=mark;if(following)for(const q of points(v))if(q.number>n)delete q.p.speedMark;reflow(next);return next}
function remove(scene,id,n){const next={...scene,vehicles:JSON.parse(JSON.stringify(scene.vehicles))},v=next.vehicles.find(v=>v.id===id),p=v&&points(v).find(p=>p.number===n);if(p)delete p.p.speedMark;reflow(next);return next}
function reinterpret(scene,id){const next={...scene,vehicles:JSON.parse(JSON.stringify(scene.vehicles))},v=next.vehicles.find(v=>v.id===id);if(!v||!(scene.metersPerPixel>0))throw Error("Fahrzeug und Kartenmaßstab erforderlich.");for(const q of points(v))if(q.p.speedMark?.unit==='pixels')q.p.speedMark={...q.p.speedMark,unit:'kmh'};reflow(next);return next}
root.UnfallFlow={reinterpret,has,validate,points,active,reflow,apply,remove,MAX};if(typeof module!=='undefined')module.exports=root.UnfallFlow;
})(typeof window!=='undefined'?window:globalThis);
