/* SPDX-License-Identifier: GPL-3.0-or-later
 * Own generic vehicle illustrations. No manufacturer logos, photographs or model-specific replicas.
 */
(function(root){'use strict';
const supported=new Set(['car','wagon_black','suv','van','truck','semi','bus','tram','tractor','tractor_jd6m155','trailer','emergency','other']);
function draw(g,v,p){if(!supported.has(v.type))return false;g.save();try{
 g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.scale(v.l,v.w);
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},line=(pts,c='#40505c',w=.009)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=w;g.stroke()},poly=(pts,c)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill()},glass=g.createLinearGradient(0,-.4,0,.4);glass.addColorStop(0,'#aac7d4');glass.addColorStop(.4,'#35566c');glass.addColorStop(1,'#142b3c');
 const paint=g.createLinearGradient(0,-.5,0,.5);paint.addColorStop(0,'#c0c8cb');paint.addColorStop(.12,v.color||'#456d7b');paint.addColorStop(.5,v.color||'#456d7b');paint.addColorStop(.95,'#1a2832');paint.addColorStop(1,'#60737d');
 const t=v.type==='tractor_jd6m155'?'tractor':v.type;
 const tire=(x,y,w,h)=>{rect(x,y,w,h,'#172127');for(let i=0;i<5;i++)line([[x+w*i/5,y],[x+w*(i+.35)/5,y+h]],'#4c575a',.008)};
 if(t==='tractor'){
  tire(-.43,-.49,.29,.19);tire(-.43,.30,.29,.19);tire(.21,-.4,.23,.15);tire(.21,.25,.23,.15);
  rect(-.29,-.28,.72,.56,'#24363e');rect(-.09,-.24,.5,.48,paint);rect(.39,-.24,.065,.48,'#263a41');for(let i=0;i<6;i++)rect(.405,-.20+i*.073,.035,.025,'#7f9296');
  poly([[-.42,-.31],[-.05,-.31],[.02,-.23],[.02,.23],[-.05,.31],[-.42,.31]],paint);rect(-.365,-.255,.265,.51,glass);line([[-.23,-.255],[-.23,.255]],'#cad6da',.012);rect(-.35,-.04,.24,.08,paint);rect(.22,-.15,.035,.12,'#141e22');
  for(const y of [-.28,.20])rect(.34,y,.055,.08,'#fff6bf');return true;
 }
 if(t==='trailer'){
  tire(-.16,-.49,.20,.10);tire(-.16,.39,.20,.10);rect(-.47,-.39,.84,.78,paint);rect(-.43,-.33,.75,.66,'#617478');for(let i=0;i<7;i++)line([[-.39+i*.10,-.31],[-.39+i*.10,.31]],'#9aa8a7',.008);poly([[.36,-.08],[.50,0],[.36,.08]],'#40565a');rect(-.475,-.34,.03,.14,'#ee6266');rect(-.475,.20,.03,.14,'#ee6266');return true;
 }
 if(['truck','semi','bus','tram'].includes(t)){
  tire(-.35,-.49,.13,.10);tire(-.35,.39,.13,.10);tire(.29,-.49,.13,.10);tire(.29,.39,.13,.10);
  rect(-.48,-.42,.96,.84,paint);line([[-.46,-.40],[.46,-.40]],'#d8e0df',.015);
  if(t==='truck'||t==='semi'){rect(-.45,-.37,.65,.74,'#a1afb5');for(let i=0;i<6;i++)line([[-.43+i*.1,-.35],[-.43+i*.1,.35]],'#c4cfd0',.007);rect(.28,-.35,.13,.70,glass);rect(.43,-.25,.035,.5,'#172c38')}
  else{for(let x=-.4;x<.29;x+=.12){rect(x,-.39,.08,.14,glass);rect(x,.25,.08,.14,glass)}rect(.34,-.35,.10,.70,glass);for(let x=-.28;x<.2;x+=.27)rect(x,-.12,.15,.24,'#b5c3c5')}
  rect(.46,-.35,.025,.16,'#fff3be');rect(.46,.19,.025,.16,'#fff3be');rect(-.49,-.35,.02,.12,'#dd5b67');rect(-.49,.23,.02,.12,'#dd5b67');return true;
 }
 if(t==='wagon_black'){
 // Own estate silhouette: square luggage compartment, long roof, short bonnet.
 rect(-.34,-.43,.14,.10,'#20272b');rect(-.34,.33,.14,.10,'#20272b');rect(.24,-.43,.14,.10,'#20272b');rect(.24,.33,.14,.10,'#20272b');
 g.beginPath();g.moveTo(-.49,-.32);g.quadraticCurveTo(-.49,-.4,-.42,-.4);g.lineTo(.32,-.4);g.quadraticCurveTo(.49,-.36,.5,-.22);g.lineTo(.5,.22);g.quadraticCurveTo(.49,.36,.32,.4);g.lineTo(-.42,.4);g.quadraticCurveTo(-.49,.4,-.49,.32);g.closePath();g.fillStyle=paint;g.fill();g.strokeStyle='#8c999f';g.lineWidth=.014;g.stroke();
 poly([[-.43,-.30],[-.31,-.32],[-.31,.32],[-.43,.30]],glass);
 poly([[.08,-.30],[.23,-.25],[.23,.25],[.08,.30]],glass);
 rect(-.29,-.27,.35,.54,paint);
 for(const y of [-.35,.28]){rect(-.28,y,.19,.07,glass);rect(-.07,y,.14,.07,glass)}
 for(const y of [-.245,.245])line([[-.29,y],[.05,y]],'#bac3c7',.013);
 line([[.26,-.27],[.30,0],[.26,.27]],'#74848e',.008);rect(.06,-.45,.065,.05,'#6f7d85');rect(.06,.40,.065,.05,'#6f7d85');
 for(const y of [-.34,.22]){rect(.43,y,.045,.12,'#fff5ce');rect(-.49,y,.035,.12,'#dd555d')}
 line([[.47,-.14],[.47,.14]],'#98a2a5',.01);line([[-.47,-.16],[-.47,.16]],'#9aa5a9',.007);return true;
 }
 tire(-.34,-.485,.16,.07);tire(-.34,.415,.16,.07);tire(.24,-.485,.16,.07);tire(.24,.415,.16,.07);
 // A generic silhouette with a clearly defined bonnet, cabin and rear section.
 g.beginPath();g.moveTo(-.46,-.36);g.quadraticCurveTo(-.5,-.34,-.5,-.25);g.lineTo(-.5,.25);g.quadraticCurveTo(-.5,.37,-.43,.39);g.lineTo(.30,.39);g.quadraticCurveTo(.47,.36,.49,.25);g.lineTo(.5,-.20);g.quadraticCurveTo(.49,-.37,.34,-.39);g.closePath();g.fillStyle=paint;g.fill();g.strokeStyle='#243642';g.lineWidth=.012;g.stroke();
 const rear=t==='wagon_black'||t==='van'||t==='suv'||t==='emergency'?-.39:-.28;
 poly([[rear,-.31],[.11,-.31],[.24,-.24],[.24,.24],[.11,.31],[rear,.31]],glass);
 rect(rear+.065,-.235,.30-rear*.15,.47,paint);
 line([[.25,-.29],[.30,-.23],[.30,.23],[.25,.29]],'#d4dfe1',.007);line([[-.43,-.29],[-.43,.29]],'#e0e7e7',.006);
 rect(.13,-.49,.085,.06,paint);rect(.13,.43,.085,.06,paint);
 for(const y of [-.34,.22]){poly([[.39,y],[.47,y+.025],[.47,y+.10],[.37,y+.09]],'#fff5ce');rect(-.49,y,.035,.11,'#dd555d')}
 line([[.44,-.16],[.44,.16]],'#23333c',.019);line([[-.19,-.35],[.10,-.35]],'#c4d0d4',.006);line([[-.19,.35],[.10,.35]],'#1c303a',.008);
 if(t==='wagon_black'||t==='suv'){for(const y of [-.265,.265])line([[rear+.04,y],[.05,y]],'#b0bdc3',.012)}
 if(t==='emergency'){rect(-.08,-.10,.22,.20,'#f2f4e9');rect(-.02,-.22,.08,.44,'#f2f4e9');rect(.18,-.26,.045,.52,'#408be0')}
 return true;
 }finally{g.restore()}}
root.UnfallVehicleModels={draw,supported};if(typeof module!=='undefined')module.exports=root.UnfallVehicleModels;
})(typeof window!=='undefined'?window:globalThis);
