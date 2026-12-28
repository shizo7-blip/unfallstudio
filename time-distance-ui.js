/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
(()=>{
const api=UnfallTimeDistance,colors=['#176d5b','#b64925','#245caa','#844295','#9b6b00','#326f80'];
const panel=uiNode('<details id="timeDistancePanel" class="time-distance-panel"><summary>Zeit-Weg-Diagramm</summary><div class="td-controls"><label>Datengrundlage<select id="tdSource"><option value="planned">Vorgegebener Fahrweg</option><option value="scene">Szenenbewegung (schematisch)</option></select></label><label>Diagramm<select id="tdMetric"><option value="distance">Zurückgelegter Weg</option><option value="speed">Geschwindigkeit</option><option value="separation">Mittelpunktsabstand (2 Beteiligte)</option></select></label></div><div id="tdVehicles" class="td-vehicles" aria-label="Beteiligte vergleichen"></div><p id="tdStatus" class="note" role="status"></p><div class="td-graph"><canvas id="tdCanvas" tabindex="0" role="slider" aria-label="Szenenzeit im Diagramm" aria-valuemin="0" aria-valuemax="10" aria-valuenow="0"></canvas></div><div class="td-time"><output id="tdTime">0,00 s</output><input id="tdSeek" type="range" min="0" max="10" step=".01" value="0" aria-label="Szenenzeit im Diagramm"><button id="tdMap" type="button">Zur Karte</button></div><div id="tdReadout" class="td-readout"></div><div id="tdContacts" class="td-contacts" hidden></div><button id="tdCsv" type="button">CSV-Daten exportieren</button><p class="note">Abgetastete Fahrzeugmittelpunkte (max. 0,05 s zwischen Stichproben). Weg: Summe der Stichprobenstrecken ab Szenenbeginn; Tempo: mittlerer Weg pro Zeitintervall. Abstände: Mittelpunkt zu Mittelpunkt, keine Außenkanten. Keine gemessenen Geschwindigkeiten oder gutachterlich bestätigten Kollisionsdaten.</p></details>');
$('playbackPanel').after(panel);
let source='planned',metric='distance',ids=[],vehicleSignature='',cache=null,data=null,modelRef=null,scaleRef=null,idRef='',sourceRef='',plot=null,contacts=[],errorText='',lastReadout='';
const graph=$('tdCanvas'),g=graph.getContext('2d');
const format=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
function reconcile(){
 const signature=JSON.stringify(state.vehicles.map(v=>[v.id,v.label]));
 if(signature===vehicleSignature)return;
 const old=ids;ids=ids.filter(id=>state.vehicles.some(v=>v.id===id));
 if(!vehicleSignature||(!ids.length&&old.length)||(!old.length&&state.vehicles.length&&vehicleSignature==='[]'))ids=[current()?.id,...state.vehicles.map(v=>v.id)].filter((id,i,a)=>id&&a.indexOf(id)===i).slice(0,2);
 vehicleSignature=signature;
 $('tdVehicles').replaceChildren();state.vehicles.forEach(v=>{
  const label=document.createElement('label'),box=document.createElement('input'),swatch=document.createElement('span');
  box.type='checkbox';box.checked=ids.includes(v.id);box.dataset.id=v.id;box.setAttribute('aria-label',v.label||v.id);
  swatch.className='td-swatch';label.append(box,swatch,document.createTextNode(v.label||v.id));
  box.onchange=()=>{if(box.checked&&!ids.includes(v.id)&&ids.length<api.MAX_SERIES)ids.push(v.id);else if(!box.checked)ids=ids.filter(id=>id!==v.id);updateChoices();update(true)};
  $('tdVehicles').append(label);
 });
 updateChoices();
}
function updateChoices(){for(const box of $('tdVehicles').querySelectorAll('input')){const i=ids.indexOf(box.dataset.id);box.checked=i>=0;box.disabled=recording||(i<0&&ids.length>=api.MAX_SERIES);box.nextElementSibling.style.background=i>=0?colors[i]:'#c5cdd1'}}
function update(force=false){
 if(!panel.open)return;
 reconcile();
 let model;
 try{
  model=getMotion();const key=ids.join('\u0000');
  if(force||modelRef!==model||scaleRef!==state.metersPerPixel||idRef!==key||sourceRef!==source){
   const chosen=source==='scene'?model:UnfallMotion.createModel(state.vehicles,state.duration);
   data=api.calculate(state,chosen,ids);modelRef=model;scaleRef=state.metersPerPixel;idRef=key;sourceRef=source;errorText='';
   contacts=source==='scene'?(model.impacts||[]).filter(e=>Number.isFinite(e.t)&&e.t>=0&&e.t<=data.duration&&e.ids?.some(id=>ids.includes(id))):[];
   renderContacts();cache=null;
  }
 }catch(e){data=null;errorText=e.message;contacts=[];renderContacts();cache=null;}
 draw();readout();
}
function series(){
 if(!data)return [];
 if(metric==='separation')return data.separation?[{label:'Mittelpunktsabstand',points:data.separation,color:colors[0]}]:[];
 return data.series.map((s,i)=>({...s,color:colors[i]}));
}
const keyFor=()=>metric==='speed'?'speed':'distance';
function nice(max){if(max<=0)return 1;const unit=Math.pow(10,Math.floor(Math.log10(max/4))),k=max/(4*unit);return (k<=1?1:k<=2?2:k<=2.5?2.5:k<=5?5:10)*unit*4}
function draw(){
 const w=graph.clientWidth,h=graph.clientHeight,dpr=Math.min(3,devicePixelRatio||1);if(!w||!h)return;
 if(graph.width!==Math.round(w*dpr)||graph.height!==Math.round(h*dpr)){graph.width=Math.round(w*dpr);graph.height=Math.round(h*dpr);cache=null}
 g.setTransform(dpr,0,0,dpr,0,0);
 const sets=series(),key=keyFor(),unit=metric==='speed'?data?.speedUnit:data?.distanceUnit;
 const stamp=[w,h,dpr,metric,data?.duration,source,sourceRef,idRef,scaleRef].join('|');
 if(!cache||cache.stamp!==stamp){
  const staticCanvas=document.createElement('canvas');staticCanvas.width=graph.width;staticCanvas.height=graph.height;
  const a=staticCanvas.getContext('2d');a.setTransform(dpr,0,0,dpr,0,0);a.fillStyle='#fff';a.fillRect(0,0,w,h);
  const max=nice(sets.reduce((m,s)=>s.points.reduce((n,p)=>Math.max(n,p[key]||0),m),0));const left=w<360?51:62,right=w-15,top=20,bottom=h-36,dur=data?.duration||state.duration;
  plot={left,right,top,bottom,dur,max};const x=t=>left+(right-left)*t/dur,y=v=>bottom-(bottom-top)*v/max;
  a.font='12px system-ui';a.fillStyle='#284655';a.strokeStyle='#dbe4e6';a.lineWidth=1;a.textAlign='right';a.textBaseline='middle';
  for(let i=0;i<=4;i++){const val=max*i/4,yy=y(val);a.beginPath();a.moveTo(left,yy);a.lineTo(right,yy);a.stroke();a.fillText(format(val,val>=100?0:val>=10?1:2),left-6,yy)}
  a.textAlign='center';a.textBaseline='top';for(let i=0;i<=4;i++){const t=dur*i/4,xx=x(t);a.beginPath();a.moveTo(xx,top);a.lineTo(xx,bottom);a.stroke();a.fillText(format(t,dur<10?1:0),xx,bottom+7)}
  a.textAlign='left';a.fillText(unit||'',9,2);a.textAlign='right';a.fillText('Zeit (s)',right,h-15);
  a.save();a.beginPath();a.rect(left,top,right-left,bottom-top);a.clip();
  for(const s of sets){a.strokeStyle=s.color;a.lineWidth=2.3;a.lineJoin='round';a.beginPath();for(let i=0;i<s.points.length;i++){const p=s.points[i],xx=x(p.t),yy=y(p[key]);if(!i)a.moveTo(xx,yy);else if(key==='speed'){const prior=s.points[i-1];a.lineTo(x(prior.t),yy);a.lineTo(xx,yy)}else a.lineTo(xx,yy)}a.stroke()}
  if(contacts.length){a.strokeStyle='#c35323';a.lineWidth=1.5;a.setLineDash([5,4]);for(const e of contacts){a.beginPath();a.moveTo(x(e.t),top);a.lineTo(x(e.t),bottom);a.stroke()}a.setLineDash([])}
  a.restore();if(!sets.length){a.fillStyle='#526873';a.textAlign='center';a.textBaseline='middle';a.fillText(metric==='separation'?'Genau zwei Beteiligte wählen':'Beteiligte auswählen',w/2,h/2)}
  cache={stamp,canvas:staticCanvas};
 }
 g.clearRect(0,0,w,h);g.drawImage(cache.canvas,0,0,w,h);
 const {left,right,top,bottom,dur,max}=plot,x=left+(right-left)*Math.max(0,Math.min(dur,time))/dur;g.strokeStyle='#172d3a';g.lineWidth=1.5;g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke();
 for(const s of sets){const v=api.at(s.points,time)?.[key];if(!Number.isFinite(v))continue;g.fillStyle=s.color;g.strokeStyle='white';g.lineWidth=1.5;g.beginPath();g.arc(x,bottom-(bottom-top)*v/max,4.5,0,Math.PI*2);g.fill();g.stroke()}
}
function readout(){
 const unit=data?.distanceUnit||'px',speedUnit=data?.speedUnit||'px/s';
 const message=errorText||(!ids.length?'Beteiligte auswählen.':metric==='separation'&&ids.length!==2?'Für diese Ansicht genau zwei Beteiligte auswählen.':data?.scale?'Maßstab: '+format(data.scale,6)+' m/px.':'Kein Kartenmaßstab: Bildpixel und Pixel pro Sekunde.');
 if($('tdStatus').textContent!==message)$('tdStatus').textContent=message;
 $('tdTime').textContent=format(time)+' s';$('tdSeek').max=state.duration;$('tdSeek').value=time;$('tdSeek').disabled=recording;$('tdCsv').disabled=recording||!data?.series.length;
 graph.setAttribute('aria-valuemax',String(state.duration));graph.setAttribute('aria-valuenow',String(time));graph.setAttribute('aria-valuetext',format(time)+' Sekunden');
 const lines=(data?.series||[]).map((s,i)=>{const a=api.at(s.points,time);return {label:s.label,color:colors[i],value:format(a.distance)+' '+unit+' · '+format(a.speed)+' '+speedUnit}});
 if(data?.separation)lines.push({label:'Mittelpunktsabstand',color:'#263f4c',value:format(api.at(data.separation,time).distance)+' '+unit});
 const signature=JSON.stringify(lines);if(signature===lastReadout)return;lastReadout=signature;
 $('tdReadout').replaceChildren();for(const line of lines){const row=document.createElement('div'),name=document.createElement('span'),value=document.createElement('strong');name.textContent=line.label;name.style.borderLeft='4px solid '+line.color;value.textContent=line.value;row.append(name,value);$('tdReadout').append(row)}
}
function renderContacts(){
 const host=$('tdContacts');host.replaceChildren();host.hidden=!contacts.length;if(!contacts.length)return;
 const title=document.createElement('strong');title.textContent='Schematische Kontaktmarkierungen';host.append(title);
 for(const e of contacts.slice(0,100)){const b=document.createElement('button');b.type='button';b.textContent=format(e.t)+' s · '+e.ids.map(id=>state.vehicles.find(v=>v.id===id)?.label||id).join(' / ');b.onclick=()=>{if(!recording)seek(e.t)};host.append(b)}
 if(contacts.length>100){const p=document.createElement('span');p.textContent='Weitere Kontakte im Diagramm markiert.';host.append(p)}
}
function seekChart(e){if(recording||!plot)return;const r=graph.getBoundingClientRect();const x=e.clientX-r.left;seek(Math.max(0,Math.min(plot.dur,(x-plot.left)/(plot.right-plot.left)*plot.dur)))}
let pointer=null;graph.addEventListener('pointerdown',e=>{if(recording||!e.isPrimary)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};graph.setPointerCapture(e.pointerId)});
graph.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;if(Math.abs(e.clientX-pointer.x)>4&&Math.abs(e.clientX-pointer.x)>Math.abs(e.clientY-pointer.y))seekChart(e)});
graph.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;if(Math.abs(e.clientY-pointer.y)<16||Math.abs(e.clientX-pointer.x)>Math.abs(e.clientY-pointer.y))seekChart(e);pointer=null});
graph.addEventListener('pointercancel',()=>pointer=null);graph.addEventListener('keydown',e=>{if(recording)return;if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();seek(e.key==='Home'?0:e.key==='End'?state.duration:time+(e.key==='ArrowRight'?.1:-.1))}});
$('tdSeek').oninput=e=>{if(!recording)seek(+e.target.value)};
$('tdSource').onchange=e=>{source=e.target.value;update(true)};$('tdMetric').onchange=e=>{metric=e.target.value;cache=null;update()};
$('tdMap').onclick=()=>stage.scrollIntoView({block:'center',behavior:'smooth'});
$('tdCsv').onclick=()=>{if(recording||!data?.series.length)return;download(new Blob([api.csv(data,source==='planned'?'Vorgegebener Fahrweg':'Szenenbewegung (schematisch)')],{type:'text/csv;charset=utf-8'}),'Unfallstudio-Zeit-Weg.csv')};
panel.addEventListener('toggle',()=>{if(panel.open)update(true);else cache=null});
const button=uiNode('<button id="timeDistanceButton" type="button">Zeit-Weg-Analyse</button>');$('playbackHeading').after(button);button.onclick=()=>{panel.open=true;update();panel.scrollIntoView({block:'start',behavior:'smooth'})};
const before=render;render=function(g=ctx,t=time,edit=true){const result=before(g,t,edit);if(g===ctx&&panel.open)update();return result};
new ResizeObserver(()=>{if(panel.open){cache=null;update()}}).observe(graph);
})();
