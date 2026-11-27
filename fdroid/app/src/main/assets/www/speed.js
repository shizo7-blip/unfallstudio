/* Transactional speed changes expressed as keyframe times. */
(function(root){'use strict';
const eps=1e-8;
function number(value){const text=String(value).trim().replace(',','.');if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))throw Error('Eine gültige positive Geschwindigkeit eingeben.');const n=Number(text);if(!Number.isFinite(n)||n<=0)throw Error('Geschwindigkeit muss größer als null sein.');return n}
function toPixels(value,unit,mpp){const n=number(value);if(unit==='kmh'){if(!Number.isFinite(mpp)||mpp<=0)throw Error('Zuerst den Kartenmaßstab festlegen.');return n/(mpp*3.6)}return n}
function data(v,duration){if(v.parentId||v.keys.length<2)throw Error('Zuerst einen eigenen Fahrweg mit Start und Ziel festlegen.');const model=UnfallMotion.createModel([v],duration);return v.keys.slice(0,-1).map((_,i)=>model.segmentLength(v,i))}
function trailingStart(v,lengths){let j=v.keys.length-1;while(j>0&&lengths[j-1]<eps&&Math.abs(UnfallMotion.delta(v.keys[j-1].a,v.keys[j].a))<eps)j--;return j}
function stats(v,duration,scope,index=0){const lengths=data(v,duration);if(!['route','segment','following'].includes(scope))throw Error('Ungültiger Geschwindigkeitsbereich.');if(scope!=='route'&&(!Number.isInteger(index)||index<0||index>=lengths.length))throw Error('Kein nachfolgender Fahrabschnitt vorhanden.');if(scope==='segment'){if(!lengths[index]||lengths[index]<eps)throw Error('Dieser Abschnitt ist eine Standphase.');return {length:lengths[index],seconds:v.keys[index+1].t-v.keys[index].t}}
 let length=0,seconds=0;for(let i=scope==='following'?index:0;i<lengths.length;i++)if(lengths[i]>eps){length+=lengths[i];seconds+=v.keys[i+1].t-v.keys[i].t}if(length<eps)throw Error('Der Fahrweg enthält nur Standphasen.');return {length,seconds}}
function retime(v,speedPx,duration,scope='route',index=0){if(!Number.isFinite(speedPx)||speedPx<=0)throw Error('Geschwindigkeit muss größer als null sein.');const lengths=data(v,duration),keys=v.keys.map(k=>({...k})),tail=trailingStart(v,lengths);stats(v,duration,scope,index);
 if(scope==='segment'){const target=v.keys[index].t+lengths[index]/speedPx,shift=target-v.keys[index+1].t;for(let i=index+1;i<keys.length;i++)keys[i].t+=shift}
 else for(let i=scope==='following'?index:0;i<lengths.length;i++)keys[i+1].t=keys[i].t+(lengths[i]>eps?lengths[i]/speedPx:v.keys[i+1].t-v.keys[i].t);
 // A terminal hold can shorten instead of pushing a valid movement past 10 s.
 const pinnedEnd=Math.max(duration,v.keys.at(-1).t),movementEnd=keys[tail].t;
 if(tail<keys.length-1&&movementEnd<pinnedEnd-eps){const oldSpan=v.keys.at(-1).t-v.keys[tail].t;for(let i=tail+1;i<keys.length;i++)keys[i].t=movementEnd+(pinnedEnd-movementEnd)*(v.keys[i].t-v.keys[tail].t)/oldSpan}
 if(Math.abs(keys.at(-1).t-10)<=eps)keys.at(-1).t=10;const last=keys.at(-1).t;if(last>10+eps)throw Error('Nicht übernommen: Dieser Fahrweg benötigt '+last.toFixed(2)+' s. Maximal 10 s sind möglich. Geschwindigkeit erhöhen oder Fahrweg kürzen.');
 for(let i=1;i<keys.length;i++)if(!Number.isFinite(keys[i].t)||keys[i].t-keys[i-1].t<eps)throw Error('Geschwindigkeit ist für diesen kurzen Abschnitt zu hoch.');
 return {keys,duration:Math.max(duration,Math.ceil(Math.min(10,last))),end:scope==='segment'?keys[index+1].t:keys[tail].t,length:stats(v,duration,scope,index).length};
}
root.UnfallSpeed={number,toPixels,stats,retime};if(typeof module!=='undefined')module.exports=root.UnfallSpeed;
})(typeof window!=='undefined'?window:globalThis);
