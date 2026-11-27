/* Timed touch trajectories. Coordinates are scene coordinates, times are seconds. */
(function(root){'use strict';
function simplify(samples,tolerance){
 if(samples.length<3)return samples.map(p=>({...p}));
 const keep=new Set([0,samples.length-1]),stack=[[0,samples.length-1]];
 while(stack.length){const [first,last]=stack.pop(),a=samples[first],b=samples[last];let worst=tolerance,index=-1;
  for(let i=first+1;i<last;i++){const p=samples[i],f=(p.t-a.t)/(b.t-a.t),d=Math.hypot(p.x-a.x-(b.x-a.x)*f,p.y-a.y-(b.y-a.y)*f);if(d>worst){worst=d;index=i}}
  if(index>=0){keep.add(index);stack.push([first,index],[index,last])}
 }
 return [...keep].sort((a,b)=>a-b).map(i=>({...samples[i]}));
}
function create(duration,start){
 if(!Number.isFinite(duration)||duration<=0||duration>120||![start.x,start.y].every(Number.isFinite))throw Error('Ungültige Aufnahmedauer oder Startposition.');
 const samples=[{t:0,x:start.x,y:start.y,a:start.a||0}];
 function add(t,p){if(!Number.isFinite(t)||![p.x,p.y].every(Number.isFinite))throw Error('Ungültige Aufnahmeposition.');t=Math.max(0,Math.min(duration,t));const last=samples.at(-1);if(t<=last.t)return;const dx=p.x-last.x,dy=p.y-last.y;samples.push({t,x:p.x,y:p.y,a:Math.hypot(dx,dy)>.001?Math.atan2(dy,dx)*180/Math.PI:last.a})}
 function finish(tolerance=0){add(duration,samples.at(-1));const keys=simplify(samples,Math.max(0,tolerance));if(keys.length>1)keys[0].a=keys[1].a;return keys}
 return {samples,add,finish};
}
root.UnfallTake={create,simplify};if(typeof module!=='undefined')module.exports=root.UnfallTake;
})(typeof window!=='undefined'?window:globalThis);
