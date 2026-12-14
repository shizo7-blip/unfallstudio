/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('../actors.js');
const T=require('../traffic.js'),P=require('../photos.js'),D=require('../driver.js');
const base={id:'a',type:'car',l:80,w:32,lights:[{t:0,beam:'low',indicator:'left',brake:false}]};
const range=(channel,value,from,until)=>({id:channel+from,channel,value,from,until});
test('light layer is visible by default; explicit hiding remains available',()=>{
 assert.equal(P.layer({},'vehicleLights'),true);assert.equal(P.layer({layers:{vehicleLights:false}},'vehicleLights'),false);
});
test('scene seconds drive independent light channels and exact blink boundaries',()=>{
 const v={...base,lightRanges:[range('brake',true,.2,.6),range('beam','high',.4,.8)]};
 assert.equal(T.lightsAt(v,0).blink,true);assert.equal(T.lightsAt(v,1/3).blink,false);assert.equal(T.lightsAt(v,2/3).blink,true);
 assert.equal(T.lightsAt(v,.2).brake,true);assert.equal(T.lightsAt(v,.6).brake,false);
 assert.equal(T.lightsAt(v,.4).beam,'high');assert.equal(T.lightsAt(v,.8).beam,'low');
 assert.equal(T.lightsAt({type:'car'},.4).beam,'off');assert.equal(T.lightsAt({type:'car'},.4).blink,false);
});
test('adjacent equal indicator ranges preserve phase and a changed indicator restarts on',()=>{
 const v={...base,lightRanges:[range('indicator','hazard',1,1.4),range('indicator','hazard',1.4,2)]};
 assert.equal(T.lightsAt(v,1).blink,true);assert.equal(T.lightsAt(v,1.4).blink,false);
 assert.equal(T.lightsAt(v,2).indicator,'left');assert.equal(T.lightsAt(v,2).blink,true);
 const next={...base,lights:[...base.lights,{t:.4,beam:'high',indicator:'left',brake:true}]};
 assert.equal(T.lightsAt(next,.4).blink,false);
});
test('physical lamp placement follows length, width, vehicle side and brake priority',()=>{
 let r=T.lampGeometry(base,0);assert.equal(r.beam,'low');
 assert.equal(r.lamps.filter(x=>x.kind==='head'&&x.x>0).length,2);
 assert.equal(r.lamps.filter(x=>x.kind==='tail'&&x.x<0).length,2);
 assert.equal(r.lamps.filter(x=>x.kind==='indicator'&&x.y<0).length,2);
 assert.ok(r.lamps.every(x=>x.kind!=='indicator'||x.y<0));
 r=T.lampGeometry({...base,lightRanges:[range('brake',true,0,1),range('indicator','hazard',0,1)]},0);
 assert.equal(r.lamps.filter(x=>x.kind==='brake').length,2);assert.equal(r.lamps.filter(x=>x.kind==='tail').length,0);assert.equal(r.lamps.filter(x=>x.kind==='indicator').length,4);
 const scaled=T.lampGeometry({...base,l:40,w:16},0);
 const full=T.lampGeometry(base,0);
 for(let i=0;i<scaled.lamps.length;i++)for(const p of ['x','y','r'])assert.equal(scaled.lamps[i][p],full.lamps[i][p]/2);
});
test('trailer has rear lights only; pedestrian is not illuminated',()=>{
 const v={...base,type:'trailer',lights:[{t:0,beam:'high',indicator:'hazard',brake:true}]};
 const r=T.lampGeometry(v,0);assert.equal(r.beam,'off');assert.equal(r.lamps.length,4);assert.ok(r.lamps.every(x=>x.end===-1));
 assert.equal(T.lampGeometry({...v,type:'pedestrian'},0).lamps.length,0);
});
test('driver camera sees front or rear lamps, not the opposite side',()=>{
 const cam=D.camera({metersPerPixel:.1},base,{x:0,y:0,a:0},1200,800);
 const rear=D.lampFaces(cam,base,{x:200,y:0,a:0},0);
 const front=D.lampFaces(cam,base,{x:200,y:0,a:180},0);
 assert.ok(rear.some(f=>f.color==='#bd283c'));assert.ok(!rear.some(f=>f.color==='#fff6c0'));
 assert.ok(front.some(f=>f.color==='#fff6c0'));assert.ok(!front.some(f=>f.color==='#bd283c'));
});
test('2D lighting uses vehicle rotation and restores canvas state',()=>{
 const calls=[];const g={save(){calls.push('save')},restore(){calls.push('restore')},translate(x,y){calls.push([x,y])},rotate(a){calls.push(a)},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},arc(){}};
 T.drawLights(g,base,{x:10,y:20,a:90},0);assert.deepEqual(calls,['save',[10,20],Math.PI/2,'restore']);
});
test('identical lighting assets in web and Android',()=>{for(const n of ['app.js','traffic.js','traffic-ui.js','photos.js','driver.js','vehicle-models.js','classic-menu.js'])assert.equal(fs.readFileSync(path.join(__dirname,'..',n),'utf8'),fs.readFileSync(path.join(__dirname,'../fdroid/app/src/main/assets/www',n),'utf8'));});
