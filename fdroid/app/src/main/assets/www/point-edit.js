/* Pure, transactional waypoint edits; shared by form and map controls. */
(function(root){'use strict';
function number(value,label){const text=String(value).trim().replace(',','.');if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))throw Error(label+': gültige Zahl eingeben.');const n=Number(text);if(!Number.isFinite(n))throw Error(label+': gültige Zahl eingeben.');return n}
function resolve(scene,id,n){const v=scene.vehicles.find(v=>v.id===id);if(!v||v.parentId)throw Error('Ein unabhängiges Fahrzeug auswählen.');const p=UnfallMotion.createModel([v],scene.duration).waypoints(v).find(p=>p.number===n);if(!p)throw Error('Dieser Wegpunkt existiert nicht mehr.');return {v,p}}
function edit(scene,id,n,values,validate){const next={...scene,vehicles:JSON.parse(JSON.stringify(scene.vehicles))},r=resolve(next,id,n),{v,p}=r;
 const x=number(values.x,'Position X'),y=number(values.y,'Position Y');if(x<0||y<0||x>scene.w||y>scene.h)throw Error('Position muss innerhalb der Karte liegen.');
 const angle=values.a===undefined?undefined:number(values.a,'Winkel'),t=(typeof UnfallFlow!=='undefined'&&UnfallFlow.has(v))||values.t===undefined?p.t:number(values.t,'Zeitpunkt');
 if(p.kind==='key'&&(t<0||t>120||(p.keyIndex>0&&t<=v.keys[p.keyIndex-1].t)||(p.keyIndex<v.keys.length-1&&t>=v.keys[p.keyIndex+1].t)))throw Error('Zeitpunkt muss zwischen den benachbarten Wegpunkten liegen.');
 if(angle!==undefined){const m=UnfallMotion.createModel([v],scene.duration);if(v.orientationMode!=='manual'){for(const q of m.waypoints(v))q.p.a=m.pose(v,q.t).a;v.orientationMode='manual';v.auto=false}p.p.a=((angle%360)+540)%360-180}
 if(p.p.roadGenerated)p.p.roadGenerated=false;p.p.x=x;p.p.y=y;if(p.kind==='key')p.p.t=t;next.collisionResponse='manual';if(typeof UnfallFlow!=='undefined')UnfallFlow.reflow(next);if(validate)validate(next);return next}
root.UnfallPointEdit={number,resolve,edit};if(typeof module!=='undefined')module.exports=root.UnfallPointEdit;
})(typeof window!=='undefined'?window:globalThis);
