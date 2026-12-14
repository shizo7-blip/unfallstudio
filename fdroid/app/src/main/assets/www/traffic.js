/* Shared deterministic scene clock for signs, interlocked signals and lights. */
(function(root){'use strict';
const groups=['A','B','T'],targets=['red','A','B','T','off','flash'];
const signs={stop:'Stop',yield:'Vorfahrt gewähren',priority:'Vorfahrtstraße',noentry:'Einfahrt verboten',closed:'Verbot für Fahrzeuge',speed30:'Tempo 30',speed50:'Tempo 50',speed70:'Tempo 70',parking:'Parkplatz',noparking:'Absolutes Haltverbot',crossing:'Fußgängerüberweg',tramstop:'Haltestelle',rail:'Andreaskreuz',roadworks:'Baustelle'};
function compile(c){
 const stages=[{t:0,group:groups.includes(c.initial)?c.initial:null,phase:groups.includes(c.initial)?'green':c.initial||'red'}];let current=c.initial||'red',available=0;
 const add=(t,group,phase)=>stages.push({t,group,phase});
 for(const e of c.events||[]){if(e.target===current)continue;let t=Math.max(e.t,available);if(groups.includes(current)){add(t,current,'yellow');t+=c.yellow??3;add(t,null,'red')}else if(current==='off'||current==='flash')add(t,null,'red');
  t+=c.clearance??2;
  if(groups.includes(e.target)){if(e.target!=='T'){add(t,e.target,'redyellow');t+=1}add(t,e.target,'green')}else add(t,null,e.target);
  current=e.target;available=t;
 }
 return stages;
}
const cache=new WeakMap();
function stages(c){const sig=JSON.stringify(c);let data=cache.get(c);if(!data||data.sig!==sig){data={sig,items:compile(c)};cache.set(c,data)}return data.items}
function controllerAt(c,t){let p=stages(c)[0];for(const s of stages(c)){if(s.t>t+1e-9)break;p=s}return p}
function signalAt(o,c,t){const p=controllerAt(c,t);if(p.phase==='off')return 'off';if(p.phase==='flash')return o.kind==='tramSignal'?'F0':(Math.floor(t*2)%2===0?'yellow':'off');if(o.kind==='tramSignal'){if(p.group!=='T')return 'F0';if(p.phase==='yellow')return 'F4';return p.phase==='green'?(o.tramAspect||'F1'):'F0'}return p.group===o.group?p.phase:'red'}
// All light states use scene seconds, never wall-clock time or playback speed.
function lightsAt(v,t){
 let e={t:0,beam:'off',indicator:'off',brake:false};const events=[];
 for(const k of v.lights||[]){if(k.t>t)break;e=k;events.push({t:k.t,kind:1,value:k.indicator});}
 e={...e};
 for(const r of v.lightRanges||[]){if(t>=r.from&&t<r.until)e[r.channel]=r.value;
  if(r.channel==='indicator'){if(r.from<=t)events.push({t:r.from,kind:2,value:r.value});if(r.until<=t)events.push({t:r.until,kind:0});}}
 // At shared boundaries process all changes together. An unchanged effective
 // indicator keeps its phase; a newly active indicator starts with light on.
 events.sort((a,b)=>a.t-b.t||a.kind-b.kind);
 let base='off',override=null,effective='off',start=0;
 for(let i=0;i<events.length;){const at=events[i].t;
  do{const event=events[i++];if(event.kind===0)override=null;else if(event.kind===1)base=event.value;else override=event.value;}while(i<events.length&&events[i].t===at);
  const next=override??base;if(next!==effective){effective=next;start=at;}
 }
 return {...e,indicator:effective,blink:effective!=='off'&&Math.floor(Math.max(0,t-start)*3+1e-8)%2===0};
}
function lampGeometry(v,t){
 if(typeof UnfallActors!=='undefined'&&UnfallActors.isActor(v))return {beam:'off',lamps:[]};
 const e=lightsAt(v,t),lamps=[],l=v.l,w=v.w;
 if(![l,w].every(n=>Number.isFinite(n)&&n>0))return {beam:'off',lamps};
 const single=['bicycle','motorcycle','scooter'].includes(v.type),trailer=v.type==='trailer';
 const pair=(end,offset,color,kind)=>{for(const side of single?[0]:[-1,1])lamps.push({x:end*l,y:side*w*offset,color,kind,end:Math.sign(end),r:w*.065});};
 if(e.beam!=='off'&&!trailer)pair(.46,.29,'#fff6c0','head');
 if(e.beam!=='off'||e.brake)pair(-.46,.29,e.brake?'#ff2537':'#bd283c',e.brake?'brake':'tail');
 if(e.blink)for(const side of [-1,1])if(e.indicator==='hazard'||e.indicator===(side<0?'left':'right')){
  for(const end of trailer?[-1]:[-1,1])lamps.push({x:end*l*.44,y:side*w*.44,color:'#ffab00',kind:'indicator',end,r:w*.07});
 }
 return {beam:trailer?'off':e.beam,lamps};
}
function validate(s){
 const controllers=s.signalControllers||[],objects=s.roadObjects||[];if(!Array.isArray(controllers)||controllers.length>20||!Array.isArray(objects)||objects.length>200)throw Error('Zu viele oder ungültige Verkehrsobjekte.');const ids=new Set();
 for(const c of controllers){if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||typeof c.label!=='string'||c.label.length>60||!targets.includes(c.initial)||!Number.isFinite(c.yellow)||c.yellow<3||c.yellow>10||!Number.isFinite(c.clearance)||c.clearance<1||c.clearance>30||!Array.isArray(c.events)||c.events.length>100)throw Error('Ungültiger Ampelplan.');ids.add(c.id);let last=-1;for(const e of c.events){if(!Number.isFinite(e.t)||e.t<0||e.t>120||e.t<=last||!targets.includes(e.target))throw Error('Ungültige Ampelzeitpunkte.');last=e.t}}
 const objIds=new Set();for(const o of objects){if(!o||typeof o.id!=='string'||!o.id||objIds.has(o.id)||!Number.isFinite(o.x)||!Number.isFinite(o.y)||Math.abs(o.x)>100000||Math.abs(o.y)>100000||!Number.isFinite(o.angle)||Math.abs(o.angle)>360||!Number.isFinite(o.size)||o.size<12||o.size>600||!Number.isFinite(o.from)||!Number.isFinite(o.until)||o.from<0||o.until>120||o.until<o.from||!['sign','roadSignal','tramSignal'].includes(o.kind))throw Error('Ungültiges Verkehrsobjekt.');objIds.add(o.id);if(o.kind==='sign'){if(!Object.hasOwn(signs,o.sign))throw Error('Unbekanntes Verkehrszeichen.')}else {if(!ids.has(o.controllerId)||!groups.includes(o.group)||o.kind==='roadSignal'&&o.group==='T'||o.kind==='tramSignal'&&o.group!=='T'||o.kind==='tramSignal'&&!['F1','F2','F3','F5'].includes(o.tramAspect))throw Error('Ungültige Ampelverknüpfung.')}}
 for(const v of s.vehicles||[]){if(v.lightRanges!=null){if(!Array.isArray(v.lightRanges)||v.lightRanges.length>100)throw Error('Maximal 100 Lichtbereiche pro Beteiligtem.');const seen=new Set();for(const r of v.lightRanges){if(!r||typeof r.id!=='string'||!r.id||seen.has(r.id)||!Number.isFinite(r.from)||!Number.isFinite(r.until)||r.from<0||r.until>120||r.until<=r.from||!['beam','indicator','brake'].includes(r.channel)||(r.channel==='beam'&&!['off','low','high'].includes(r.value))||(r.channel==='indicator'&&!['off','left','right','hazard'].includes(r.value))||(r.channel==='brake'&&typeof r.value!=='boolean'))throw Error('Ungültiger Lichtbereich. Ende muss nach Beginn liegen.');seen.add(r.id)}for(let i=0;i<v.lightRanges.length;i++)for(let j=0;j<i;j++){const a=v.lightRanges[i],b=v.lightRanges[j];if(a.channel===b.channel&&a.from<b.until&&b.from<a.until)throw Error('Lichtbereiche derselben Funktion dürfen sich nicht überschneiden. Vorhandenen Bereich zuerst löschen.')}}if(v.lights==null)continue;if(!Array.isArray(v.lights)||v.lights.length>100)throw Error('Ungültige Beleuchtungszeitpunkte.');let last=-1;for(const e of v.lights){if(!Number.isFinite(e.t)||e.t<0||e.t>120||e.t<=last||!['off','low','high'].includes(e.beam)||!['off','left','right','hazard'].includes(e.indicator)||typeof e.brake!=='boolean')throw Error('Ungültiger Beleuchtungszustand.');last=e.t}}
 return s;
}
function polygon(g,n,r,angle=0){g.beginPath();for(let i=0;i<n;i++){const a=angle+i*2*Math.PI/n;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()}
function drawObject(g,o,controllers,t,selected){if(t<o.from||t>o.until)return;g.save();g.translate(o.x,o.y);g.rotate(o.angle*Math.PI/180);g.scale(o.size/100,o.size/100);g.lineWidth=5;g.textAlign='center';g.textBaseline='middle';
 if(o.kind==='sign'){
  const type=o.sign;g.fillStyle='white';g.strokeStyle='#c51e2e';
  if(type==='stop'){g.fillStyle='#c51e2e';g.strokeStyle='white';polygon(g,8,46,Math.PI/8);g.fill();g.stroke();g.fillStyle='white';g.font='bold 24px sans-serif';g.fillText('STOP',0,0)}
  else if(type==='yield'){polygon(g,3,47,Math.PI/2);g.fill();g.stroke()}
  else if(type==='priority'){g.strokeStyle='white';g.fillStyle='#f5c919';polygon(g,4,43,0);g.fill();g.stroke();g.strokeStyle='#333';g.lineWidth=1;g.stroke()}
  else if(type==='parking'||type==='tramstop'){g.fillStyle=type==='parking'?'#165abb':'#f8df38';g.strokeStyle=type==='parking'?'white':'#27823b';if(type==='parking')g.fillRect(-40,-43,80,86);else{g.beginPath();g.arc(0,0,43,0,7);g.fill();g.stroke()}g.fillStyle=type==='parking'?'white':'#27823b';g.font='bold 65px sans-serif';g.fillText(type==='parking'?'P':'H',0,3)}
  else if(type==='rail'){g.strokeStyle='white';g.lineWidth=18;g.beginPath();g.moveTo(-35,-40);g.lineTo(35,40);g.moveTo(35,-40);g.lineTo(-35,40);g.stroke();g.strokeStyle='#c51e2e';g.lineWidth=8;g.stroke()}
  else if(type==='roadworks'||type==='crossing'){g.fillStyle=type==='crossing'?'#165abb':'white';if(type==='crossing')g.fillRect(-43,-43,86,86);g.fillStyle='white';polygon(g,3,44,-Math.PI/2);g.fill();g.strokeStyle=type==='crossing'?'white':'#c51e2e';g.stroke();g.fillStyle='#202020';g.strokeStyle='#202020';g.lineWidth=4;g.beginPath();g.arc(-3,-9,4,0,7);g.fill();g.beginPath();g.moveTo(-3,-3);g.lineTo(-8,10);g.lineTo(-17,21);g.moveTo(-8,10);g.lineTo(7,20);g.moveTo(-4,1);g.lineTo(10,8);g.stroke();if(type==='roadworks'){g.beginPath();g.moveTo(8,2);g.lineTo(19,21);g.moveTo(13,21);g.lineTo(24,21);g.stroke()}else{g.lineWidth=3;for(let x=-22;x<23;x+=9){g.beginPath();g.moveTo(x,24);g.lineTo(x+7,18);g.stroke()}}}
  else {g.beginPath();g.arc(0,0,43,0,7);g.fillStyle=type==='noentry'?'#c51e2e':type==='noparking'?'#1553a7':'white';g.fill();g.stroke();if(type==='noentry'){g.fillStyle='white';g.fillRect(-30,-7,60,14)}else if(type==='noparking'){g.beginPath();g.moveTo(-29,-29);g.lineTo(29,29);g.moveTo(29,-29);g.lineTo(-29,29);g.stroke()}else if(type.startsWith('speed')){g.fillStyle='#101010';g.font='bold 39px sans-serif';g.fillText(type.slice(5),0,2)}}
 }else{
  const c=controllers.find(c=>c.id===o.controllerId),phase=c?signalAt(o,c,t):'red';g.fillStyle='#17252b';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.roundRect(-23,-48,46,96,7);g.fill();g.stroke();
  if(o.kind==='roadSignal'){['red','yellow','green'].forEach((name,i)=>{const on=phase===name||phase==='redyellow'&&i<2;g.fillStyle=on?['#ff3535','#ffcb26','#24ef70'][i]:['#4d171d','#514323','#153e2b'][i];g.shadowColor=g.fillStyle;g.shadowBlur=on?10:0;g.beginPath();g.arc(0,-29+i*29,11,0,7);g.fill()})}
  else {g.strokeStyle=phase==='off'?'#3c4143':'white';g.fillStyle=g.strokeStyle;g.lineWidth=6;g.lineCap='round';g.beginPath();if(phase==='F0'){g.moveTo(-14,0);g.lineTo(14,0)}else if(phase==='F4'){g.arc(0,0,6,0,7);g.fill()}else if(phase==='F5'){g.moveTo(-14,-10);g.lineTo(14,-10);g.lineTo(0,14);g.closePath()}else if(phase==='F2'){g.moveTo(-13,13);g.lineTo(13,-13)}else if(phase==='F3'){g.moveTo(-13,-13);g.lineTo(13,13)}else if(phase==='F1'){g.moveTo(0,-17);g.lineTo(0,17)}g.stroke()}
  g.shadowBlur=0;g.fillStyle='#17372d';g.font='bold 16px sans-serif';g.fillText(o.group,0,-61);
 }
 if(selected){g.strokeStyle='#178c74';g.lineWidth=3;g.setLineDash([5,4]);g.strokeRect(-51,-65,102,130)}g.restore();
}
function drawLights(g,v,p,t){
 const {beam,lamps}=lampGeometry(v,t);if(!lamps.length)return;
 g.save();try{
  g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);
  const l=v.l,w=v.w;
  if(beam!=='off'){const high=beam==='high';g.fillStyle=high?'rgba(225,243,255,.30)':'rgba(255,245,190,.25)';g.beginPath();g.moveTo(l*.48,-w*.3);g.lineTo(l*(high?2.4:1.5),-w*(high?.7:1));g.lineTo(l*(high?2.4:1.5),w*(high?.7:1));g.lineTo(l*.48,w*.3);g.closePath();g.fill();}
  for(const lamp of lamps){g.fillStyle=lamp.color;g.shadowColor=lamp.color;g.shadowBlur=0;g.beginPath();g.arc(lamp.x,lamp.y,lamp.r*1.7,0,Math.PI*2);g.globalAlpha=.25;g.fill();g.globalAlpha=1;g.beginPath();g.arc(lamp.x,lamp.y,lamp.r,0,Math.PI*2);g.fill();}
 }finally{g.restore();}
}
root.UnfallTraffic={signs,compile,controllerAt,signalAt,lightsAt,lampGeometry,validate,drawObject,drawLights,targets};if(typeof module!=='undefined')module.exports=root.UnfallTraffic;
})(typeof window!=='undefined'?window:globalThis);
