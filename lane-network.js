/* SPDX-License-Identifier: GPL-3.0-or-later
 * Explicitly authored directed centerlines and permitted transitions.
 */
(function(root){'use strict';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>distance(a,b)<1e-6,copy=o=>JSON.parse(JSON.stringify(o));
const empty=()=>({lanes:[],links:[]}),network=s=>s.laneNetwork||empty(),end=l=>l.points.at(-1),start=l=>l.points[0];
function validate(s){
 if(s.laneNetwork==null)return;const n=s.laneNetwork;
 if(!n||!Array.isArray(n.lanes)||!Array.isArray(n.links)||n.lanes.length>120||n.links.length>480)throw Error('Ungültiges Fahrstreifennetz.');
 const by=new Map();for(const l of n.lanes){if(!l||typeof l.id!=='string'||!l.id||l.id.length>120||by.has(l.id)||typeof l.label!=='string'||!l.label.trim()||l.label.length>80||!Array.isArray(l.points)||l.points.length<2||l.points.length>100)throw Error('Ungültige Fahrspur.');
  for(let i=0;i<l.points.length;i++){const p=l.points[i];if(!p||![p.x,p.y].every(Number.isFinite)||p.x<0||p.y<0||p.x>s.w||p.y>s.h||i&&distance(p,l.points[i-1])<1e-6)throw Error('Ungültiger oder doppelter Fahrspurpunkt.');}by.set(l.id,l);}
 const seen=new Set();for(const l of n.links){const a=by.get(l?.from),b=by.get(l?.to),key=JSON.stringify([l?.from,l?.to]);if(!a||!b||a===b||seen.has(key)||!same(end(a),start(b)))throw Error('Verbindung erfordert deckungsgleiche Spurenden und -anfänge.');seen.add(key);}
}
function edited(s,fn){const n=copy(network(s));fn(n);validate({...s,laneNetwork:n});return n;}
function saveLane(s,lane){return edited(s,n=>{const i=n.lanes.findIndex(l=>l.id===lane.id),value=copy(lane);if(i<0)n.lanes.push(value);else n.lanes[i]=value;})}
function removeLane(s,id){return edited(s,n=>{n.lanes=n.lanes.filter(l=>l.id!==id);n.links=n.links.filter(l=>l.from!==id&&l.to!==id);})}
function addLink(s,from,to){return edited(s,n=>{if(n.links.some(l=>l.from===from&&l.to===to))throw Error('Verbindung existiert bereits.');n.links.push({from,to});})}
function removeLink(s,from,to){return edited(s,n=>{n.links=n.links.filter(l=>l.from!==from||l.to!==to);})}
function nextLanes(s,id){const n=network(s);return n.links.filter(l=>l.from===id).map(l=>n.lanes.find(a=>a.id===l.to)).filter(Boolean);}
function connectable(s,id){const n=network(s),a=n.lanes.find(l=>l.id===id);return a?n.lanes.filter(b=>b!==a&&same(end(a),start(b))&&!n.links.some(l=>l.from===id&&l.to===b.id)):[];}
function route(s,ids){
 validate(s);if(!Array.isArray(ids)||ids.length<1||ids.length>50)throw Error('Eine bis 50 verbundene Fahrspuren auswählen.');const n=network(s),points=[];
 for(let i=0;i<ids.length;i++){const l=n.lanes.find(l=>l.id===ids[i]);if(!l||i&&!n.links.some(e=>e.from===ids[i-1]&&e.to===l.id))throw Error('Fahrspuren nicht ausdrücklich verbunden.');points.push(...copy(i?l.points.slice(1):l.points));if(points.length>1000)throw Error('Diese Route ist zu lang (maximal 1000 Punkte).');}
 const length=points.slice(1).reduce((a,p,i)=>a+distance(p,points[i]),0);return {points,length};
}
function timedRoute(s,ids,speed,startTime){
 if(!Number.isFinite(s.metersPerPixel)||s.metersPerPixel<=0)throw Error('Zuerst den Kartenmaßstab festlegen.');
 if(!Number.isFinite(speed)||speed<=0||speed>400||!Number.isFinite(startTime)||startTime<0||startTime>=s.duration)throw Error('Gültige Startzeit und Geschwindigkeit (über 0 bis 400 km/h) eingeben.');
 const r=route(s,ids),pixelsPerSecond=speed/(3.6*s.metersPerPixel);let t=startTime;
 const keys=r.points.map((p,i)=>{if(i)t+=distance(r.points[i-1],p)/pixelsPerSecond;const a=i===r.points.length-1?r.points[i-1]:p,b=i===r.points.length-1?p:r.points[i+1];return {x:p.x,y:p.y,t,a:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};});
 if(!Number.isFinite(t)||t>s.duration+1e-9)throw Error('Route dauert bis '+t.toFixed(2)+' s. Szenenzeit verlängern oder Tempo / Startzeit prüfen.');
 keys.at(-1).t=Math.min(s.duration,t);if(keys.some((k,i)=>i&&k.t<=keys[i-1].t))throw Error('Fahrspurpunkte zeitlich zu dicht.');
 keys[0].speedMark={value:speed,unit:'kmh'};return {keys,lengthMeters:r.length*s.metersPerPixel,arrival:keys.at(-1).t};
}
function assign(s,id,ids,speed,startTime){
 const source=s.vehicles.find(v=>v.id===id);if(!source||source.parentId)throw Error('Unabhängiges Fahrzeug auswählen.');
 if(s.collisionPlan?.participants?.some(p=>p.vehicleId===id))throw Error('Fahrzeug ist mit dem Kollisionsplan verknüpft. Verknüpfung vor Routenersatz lösen.');
 if(s.sideImpact?.enabled&&[s.sideImpact.pusherId,s.sideImpact.targetId].includes(id))throw Error('Zuerst aktive seitliche Anstoßmodellierung dieses Fahrzeugs lösen.');
 const r=timedRoute(s,ids,speed,startTime),next={...s,vehicles:copy(s.vehicles)},v=next.vehicles.find(v=>v.id===id);
 v.keys=r.keys;v.pathMode='linear';v.orientationMode='path';v.auto=true;v.routeStarted=true;delete v.roadFollow;delete v.speedNeedsScale;return next;
}
function rescale(s,x,y){for(const l of network(s).lanes)for(const p of l.points){p.x*=x;p.y*=y}}
function draw(g,s,k,options={}){
 const n=network(s);g.save();g.lineJoin='round';g.lineCap='round';
 for(const lane of n.lanes){const chosen=options.route?.includes(lane.id),active=options.active===lane.id,color=chosen?'#cf650e':active?'#1278ac':'#087b70';g.beginPath();lane.points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.strokeStyle='#ffffffed';g.lineWidth=6*k;g.stroke();g.strokeStyle=color;g.lineWidth=3*k;g.stroke();
  for(let i=1;i<lane.points.length;i++){const a=lane.points[i-1],b=lane.points[i],d=distance(a,b);if(d<10*k)continue;const x=(a.x+b.x)/2,y=(a.y+b.y)/2,ang=Math.atan2(b.y-a.y,b.x-a.x);g.save();g.translate(x,y);g.rotate(ang);g.beginPath();g.moveTo(-5*k,-5*k);g.lineTo(3*k,0);g.lineTo(-5*k,5*k);g.strokeStyle='white';g.lineWidth=4*k;g.stroke();g.strokeStyle=color;g.lineWidth=2*k;g.stroke();g.restore();}
  if(options.labels){const p=start(lane);g.font='bold '+12*k+'px system-ui';g.textAlign='left';g.lineWidth=3*k;g.strokeStyle='white';g.fillStyle=color;g.strokeText(lane.label,p.x+5*k,p.y-8*k);g.fillText(lane.label,p.x+5*k,p.y-8*k);}
 }
 g.restore();
}
root.UnfallLanes={network,validate,saveLane,removeLane,addLink,removeLink,nextLanes,connectable,route,timedRoute,assign,rescale,draw,distance,same};if(typeof module!=='undefined')module.exports=root.UnfallLanes;
})(typeof window!=='undefined'?window:globalThis);
