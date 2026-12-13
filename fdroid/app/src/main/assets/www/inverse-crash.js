/* SPDX-License-Identifier: GPL-3.0-or-later */
(function(root){'use strict';
const inverseFactory=function inverseFactory(){
'use strict';
const dot=(a,b)=>a.x*b.x+a.y*b.y, norm=a=>Math.hypot(a.x,a.y), sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}), add=(a,b)=>({x:a.x+b.x,y:a.y+b.y}), mul=(a,k)=>({x:a.x*k,y:a.y*k}), unit=a=>({x:Math.cos(a*Math.PI/180),y:Math.sin(a*Math.PI/180)});
function num(v,label,min,max){if((typeof v!=='number'&&typeof v!=='string')||String(v).trim()==='')throw Error(label+': Zahl erforderlich.');const n=Number(String(v).trim().replace(',','.'));if(!Number.isFinite(n)||n<min||n>max)throw Error(label+': Bereich '+min+' bis '+max+'.');return n;}
function solve(p){
const read=(k,min,max)=>num(p[k],k,min,max);
const endA={x:read('ax',-1e6,1e6),y:read('ay',-1e6,1e6)},endB={x:read('bx',-1e6,1e6),y:read('by',-1e6,1e6)};
const ma=read('ma',1,100000),mb=read('mb',1,100000),da=read('da',.05,20),db=read('db',.05,20),ha=read('ha',-360,360),hb=read('hb',-360,360);
const ua=unit(ha),ub=unit(hb),maxA=read('maxA',1,400)/3.6,maxB=read('maxB',1,400)/3.6;
const separation=read('separation',0,30),radius=read('radius',.1,100),tol=read('tolerance',.01,20);
const mid=mul(add(endA,endB),.5),optional=(k,d)=>p[k]==null||String(p[k]).trim()===''?d:read(k,-1e6,1e6);
const center={x:optional('cx',mid.x),y:optional('cy',mid.y)},step=radius/10,models=[];
const d4=(a,b)=>dot(a[0],b[0])+dot(a[1],b[1]);
for(let normal=0;normal<360;normal+=15){
const n=unit(normal),ca=dot(ua,n),cb=dot(ub,n);
for(const e of [0,.25,.5,.75,1]){
const k=(1+e)/(1/ma+1/mb);
const A=[sub(ua,mul(n,k*ca/ma)),mul(n,k*ca/mb)],B=[mul(n,k*cb/ma),sub(ub,mul(n,k*cb/mb))];
models.push({normal,n,e,ca,cb,A,B,aa:d4(A,A),ab:d4(A,B),bb:d4(B,B)});
}}
const velocity=(delta,d)=>{const l=norm(delta);return l<1e-10?{x:0,y:0}:mul(delta,Math.sqrt(2*d/l));};
const stop=(start,v,d)=>add(start,mul(v,norm(v)/(2*d))),clamp=(n,max)=>Math.min(max,Math.max(0,n));
let evaluated=0,matchingCells=0;const cells=[];
for(let ix=-10;ix<=10;ix++)for(let iy=-10;iy<=10;iy++){
const c={x:center.x+ix*step,y:center.y+iy*step};let best=null;
for(const m of models){
const startA=sub(c,mul(m.n,separation/2)),startB=add(c,mul(m.n,separation/2));
const target=[velocity(sub(endA,startA),da),velocity(sub(endB,startB),db)];
const at=d4(m.A,target),bt=d4(m.B,target),det=m.aa*m.bb-m.ab*m.ab,pairs=[];
if(det>1e-12)pairs.push([(at*m.bb-bt*m.ab)/det,(bt*m.aa-at*m.ab)/det]);
for(const a of [0,maxA])pairs.push([a,m.bb>1e-12?clamp((bt-m.ab*a)/m.bb,maxB):0]);
for(const b of [0,maxB])pairs.push([m.aa>1e-12?clamp((at-m.ab*b)/m.aa,maxA):0,b]);
for(const [a,b] of pairs){
if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||a>maxA||b>maxB||a*m.ca-b*m.cb<=1e-8)continue;
evaluated++;
const va=add(mul(m.A[0],a),mul(m.B[0],b)),vb=add(mul(m.A[1],a),mul(m.B[1],b));
const predA=stop(startA,va,da),predB=stop(startB,vb,db);
const errA=norm(sub(predA,endA)),errB=norm(sub(predB,endB)),error=Math.max(errA,errB);
if(!best||error<best.error-1e-8)best={center:c,startA,startB,endA,endB,predA,predB,normal:m.normal,restitution:m.e,speedA:a*3.6,speedB:b*3.6,postA:norm(va)*3.6,postB:norm(vb)*3.6,error,errA,errB,ix,iy};
}}
if(best){cells.push(best);if(best.error<=tol)matchingCells++;}
}
cells.sort((a,b)=>Math.round(a.error*1e7)-Math.round(b.error*1e7)||a.ix*a.ix+a.iy*a.iy-b.ix*b.ix-b.iy*b.iy||a.ix-b.ix||a.iy-b.iy);
const candidates=[];for(const c of cells){if(candidates.every(v=>norm(sub(v.center,c.center))>=step*1.5-1e-8))candidates.push(c);if(candidates.length===5)break;}
return {candidates,matchingCells,evaluated,step,tolerance:tol,center,radius,assumptions:{ma,mb,da,db,separation,maxA:maxA*3.6,maxB:maxB*3.6,ha,hb}};
}
return Object.freeze({solve});
};
const mountInverse=function mountInverse(I){
'use strict';
const d=document, anchor=d.getElementById('physicsLabButton');
if(!anchor||d.getElementById('inverseCrashButton'))return;
const btn=d.createElement('button');btn.id='inverseCrashButton';btn.type='button';btn.textContent='Crash rückwärts berechnen';anchor.after(btn);
const dlg=d.createElement('dialog');dlg.id='inverseCrashDialog';dlg.className='collision-plan-dialog';
const field=(k,label,value)=>'<label>'+label+'<input data-i="'+k+'" type="text" inputmode="decimal" value="'+value+'"></label>';
dlg.innerHTML='<div class="plan-header"><b>Inverse Unfallrekonstruktion – Modellversuch</b><button type="button" data-close>Schließen</button></div><p class="note">Nur mögliche Varianten, kein Unfallnachweis. Endpositionen sind Fahrzeugmittelpunkte nach vollständigem Stillstand. Koordinaten in Metern: X nach rechts, Y nach oben; Winkel 0° rechts, 90° oben, 180° links, 270° unten. Richtung = Fahrtrichtung unmittelbar vor dem Stoß, nicht die Endausrichtung.</p>'+
'<fieldset><legend>Endpositionen aus der Szene übernehmen</legend><label>Fahrzeug A<select data-vehicle="A"></select></label><label>Fahrzeug B<select data-vehicle="B"></select></label><button type="button" data-import>Positionen bei aktuellem Zeitcursor und Massen übernehmen</button><p class="note" data-import-status role="status">Alternativ Koordinaten manuell eingeben.</p></fieldset>'+
'<fieldset><legend>Fahrzeug A</legend>'+field('ax','Endposition X (m)','-4')+field('ay','Endposition Y (m)','0')+field('ha','Anfahrtrichtung (°)','0')+field('ma','Masse (kg)','1500')+field('da','Effektive Verzögerung nach Stoß (m/s²)','5')+field('maxA','Maximal angenommene Anfahrgeschwindigkeit (km/h)','120')+'</fieldset>'+
'<fieldset><legend>Fahrzeug B</legend>'+field('bx','Endposition X (m)','4')+field('by','Endposition Y (m)','0')+field('hb','Anfahrtrichtung (°)','180')+field('mb','Masse (kg)','1500')+field('db','Effektive Verzögerung nach Stoß (m/s²)','5')+field('maxB','Maximal angenommene Anfahrgeschwindigkeit (km/h)','120')+'</fieldset>'+
'<fieldset><legend>Suchraum und Annahmen</legend>'+field('separation','Abstand der Fahrzeugmittelpunkte beim Stoß (m)','3')+field('cx','Suchzentrum X (m, leer = Mitte der Endpunkte)','')+field('cy','Suchzentrum Y (m, leer = Mitte der Endpunkte)','')+field('radius','Halbe Seitenlänge des Suchquadrats (m)','15')+field('tolerance','Maximaler Endpunktfehler je Fahrzeug (m)','1')+
'<p class="note">Voreinstellungen sind Rechenannahmen, keine Messwerte. Raster 21 × 21, Normalenwinkel in 15°-Schritten, fünf Stoßzahlen 0 bis 1. Ebene Fahrbahn, ein Stoß, keine Rotation, keine weiteren Kontakte; geradlinige getrennte Verzögerung bis Stillstand. Fahrzeugabmessungen, Straßenbegrenzung und Schäden werden nicht berücksichtigt. Kein Nachweis der Eindeutigkeit; auch eine erfolglose Suche widerlegt den Unfallhergang nicht.</p><button type="button" data-search class="primary full">Mögliche Unfallabläufe berechnen</button></fieldset><p data-status role="status" aria-live="polite"></p><div data-results></div><canvas data-sketch width="640" height="380" style="width:100%;height:auto" hidden aria-label="Schematische Kollisionsvariante"></canvas>';
d.body.append(dlg);
const q=s=>dlg.querySelector(s), inputs=()=>Object.fromEntries(Array.from(dlg.querySelectorAll('[data-i]'),el=>[el.getAttribute('data-i'),el.value])), set=(k,v)=>q('[data-i="'+k+'"]').value=String(v), fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
const clear=()=>{q('[data-results]').replaceChildren();q('[data-sketch]').hidden=true;};
function vehicles(){
const list=typeof state!=='undefined'&&Array.isArray(state.vehicles)?state.vehicles.filter(v=>!v.parentId):[];
for(const k of ['A','B']){const el=q('[data-vehicle="'+k+'"]'),old=el.value;el.replaceChildren();for(const v of list){const opt=d.createElement('option');opt.value=String(v.id);opt.textContent=v.label||String(v.id);el.append(opt);}if(list.some(v=>String(v.id)===old))el.value=old;else if(k==='B'&&list.length>1)el.selectedIndex=1;}
}
q('[data-import]').onclick=()=>{try{
if(typeof state==='undefined'||!Number.isFinite(state.metersPerPixel)||state.metersPerPixel<=0)throw Error('Zuerst Kartenmaßstab setzen.');
const a=state.vehicles.find(v=>String(v.id)===q('[data-vehicle="A"]').value),b=state.vehicles.find(v=>String(v.id)===q('[data-vehicle="B"]').value);
if(!a||!b||a===b)throw Error('Zwei unterschiedliche Fahrzeuge auswählen.');
const m=state.metersPerPixel,pa=pose(a,time),pb=pose(b,time),ma=UnfallCollisions.mass(a),mb=UnfallCollisions.mass(b);
if(![pa.x,pa.y,pb.x,pb.y,ma,mb].every(Number.isFinite))throw Error('Fahrzeugdaten ungültig.');
for(const [k,v] of Object.entries({ax:pa.x*m,ay:-pa.y*m,bx:pb.x*m,by:-pb.y*m,ma,mb}))set(k,Number(v.toFixed(5)));
set('cx','');set('cy','');clear();q('[data-status]').textContent='Anfahrtrichtungen und Annahmen prüfen, dann berechnen.';q('[data-import-status]').textContent='Endpunkte bei '+fmt(time)+' s übernommen. Anfahrtrichtungen bleiben manuell.';
}catch(e){q('[data-import-status]').textContent=e.message;}};
function sketch(c,a){
const cv=q('[data-sketch]'),g=cv.getContext('2d');if(!g)return;
const arrow=(p,h)=>({x:p.x-5*Math.cos(h*Math.PI/180),y:p.y-5*Math.sin(h*Math.PI/180)}),preA=arrow(c.startA,a.ha),preB=arrow(c.startB,a.hb);
const pts=[c.startA,c.startB,c.endA,c.endB,c.predA,c.predB,preA,preB];
const x0=Math.min(...pts.map(p=>p.x)),x1=Math.max(...pts.map(p=>p.x)),y0=Math.min(...pts.map(p=>p.y)),y1=Math.max(...pts.map(p=>p.y));
const s=Math.min(490/Math.max(1,x1-x0),285/Math.max(1,y1-y0)),xy=p=>[320+(p.x-(x0+x1)/2)*s,185-(p.y-(y0+y1)/2)*s];
g.fillStyle='#f8fbfa';g.fillRect(0,0,640,380);g.font='14px sans-serif';g.lineWidth=3;
const line=(p,r,color,dash)=>{g.strokeStyle=color;g.setLineDash(dash);g.beginPath();g.moveTo(...xy(p));g.lineTo(...xy(r));g.stroke();g.setLineDash([]);};
const mark=(p,label,color)=>{const [x,y]=xy(p);g.fillStyle=color;g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();g.fillText(label,x+7,y-7);};
for(const [pre,start,pred,end,col,name] of [[preA,c.startA,c.predA,c.endA,'#195b9b','A'],[preB,c.startB,c.predB,c.endB,'#b33a28','B']]){line(pre,start,col,[7,5]);line(start,pred,col,[]);line(pred,end,'#555',[3,4]);mark(start,name+' Stoß',col);mark(end,name+' Soll',col);if(Math.hypot(end.x-pred.x,end.y-pred.y)*s>12)mark(pred,name+' Modell',col);}
g.fillStyle='#18343d';g.fillText('Gestrichelt: Anfahrt · durchgezogen: Auslauf · grau: Fehler',10,370);cv.hidden=false;
}
q('[data-search]').onclick=()=>{clear();const status=q('[data-status]');try{
const r=I.solve(inputs());if(!r.candidates.length){status.textContent='Keine zulässige Variante im begrenzten Raster. Annahmen prüfen.';return;}
status.textContent=r.matchingCells+' Rasterpositionen innerhalb der Toleranz; '+r.evaluated+' zulässige Geschwindigkeitsansätze bewertet. Rasterweite '+fmt(r.step)+' m. '+(r.matchingCells?'Mehrdeutigkeit möglich; keine Wahrscheinlichkeiten.':'Keine Variante erfüllt die Toleranz; folgende Ergebnisse sind nur Näherungen.');
r.candidates.forEach((c,i)=>{const box=d.createElement('fieldset'),title=d.createElement('legend'),p=d.createElement('p'),show=d.createElement('button');title.textContent='Variante '+(i+1)+(c.error<=r.tolerance?' – innerhalb Toleranz':' – außerhalb Toleranz');p.textContent='Stoßmittelpunkt X '+fmt(c.center.x)+' m, Y '+fmt(c.center.y)+' m · A '+fmt(c.speedA)+' km/h, B '+fmt(c.speedB)+' km/h vor Stoß · danach A '+fmt(c.postA)+' km/h, B '+fmt(c.postB)+' km/h · Normale '+fmt(c.normal)+'° · Stoßzahl '+fmt(c.restitution)+' · Endpunktfehler A '+fmt(c.errA)+' m / B '+fmt(c.errB)+' m.';show.type='button';show.textContent='Ablauf skizzieren';show.onclick=()=>sketch(c,r.assumptions);box.append(title,p,show);q('[data-results]').append(box);});sketch(r.candidates[0],r.assumptions);
}catch(e){status.textContent=e.message;}};
dlg.addEventListener('input',e=>{if(e.target.hasAttribute('data-i')){clear();q('[data-status]').textContent='Eingaben geändert – bitte neu berechnen.';}});
q('[data-close]').onclick=()=>dlg.close();btn.onclick=()=>{if(typeof recording!=='undefined'&&recording)return;vehicles();if(!dlg.open)dlg.showModal();};
};
const api=inverseFactory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.UnfallInverse=api;mountInverse(api);}
})(typeof window!=='undefined'?window:globalThis);
