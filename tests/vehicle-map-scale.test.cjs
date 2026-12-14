/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Scale=require('../scale.js');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

test('legacy oversized-symbol flag cannot distort map vehicle geometry or export',()=>{
  const v={id:'a',l:16,w:6,color:'#123456',keys:[]};
  const state={w:1200,h:800,vehicles:[v],layers:{vehicles:true,vehicleSymbols:true}};
  let screenWidth=600;
  const calls=[];
  const g={canvas:{width:1200,height:800},save(){},restore(){},scale(){},fillRect(){},drawImage(){},fillText(){}};
  const sandbox={state,ctx:g,time:0,activeMotion:null,getMotion:()=>({}),c:{getBoundingClientRect:()=>({width:screenWidth})},bg:{},
    UnfallPhotos:{layer:(s,k)=>s.layers[k]===true,draw(){}},
    UnfallVisibility:{symbol(){throw Error('Non-scale geometry must not be used');}},
    vehicle:(g,body,p)=>calls.push({body,length:body.l,width:body.w,screenLength:body.l*screenWidth/state.w,screenWidth:body.w*screenWidth/state.w}),
    pose:()=>({x:100,y:100,a:0}),current:()=>null,selected:null,routeEditing:false,rulerPoints:[],rulerActive:false,measureMode:false};
  const start=source.indexOf('function render('),end=source.indexOf('function historyButtons(',start);
  assert.ok(start>=0&&end>start);
  vm.runInNewContext(source.slice(start,end)+'; render();',sandbox);
  screenWidth*=2;
  vm.runInNewContext('render()',sandbox);
  vm.runInNewContext('render(ctx,0,false)',sandbox);
  assert.equal(calls.length,3);
  assert.ok(calls.every(c=>c.body===v&&c.length===16&&c.width===6));
  assert.equal(calls[1].screenLength,2*calls[0].screenLength);
  assert.equal(calls[1].screenWidth,2*calls[0].screenWidth);
  assert.deepEqual([v.l,v.w],[16,6]);
});

test('length and width inputs update independent dimensions in pixel and meter modes',()=>{
  const v={type:'car',l:60,w:30,lengthMeters:4.5,widthMeters:1.8};
  const state={vehicles:[v]},fields=new Map();
  const $=id=>{if(!fields.has(id))fields.set(id,{value:''});return fields.get(id)};
  const sandbox={state,current:()=>v,$,clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),sync(){},render:()=>Scale.applyVehicles(state),persist(){},selected:'a',editGesture:0};
  const start=source.indexOf("for(const id of ['label','color','length','width','angle','auto','pathMode','smoothness','radius','arcSide','drawbar','couplingAngle'])$(id).oninput=");
  const end=source.indexOf("for(const id of ['label','color','length','width','angle','auto','pathMode','smoothness','radius','arcSide','drawbar','couplingAngle'])$(id).onchange=",start);
  assert.ok(start>=0&&end>start);
  vm.runInNewContext(source.slice(start,end),sandbox);
  $('length').value='40';$('length').oninput();assert.deepEqual([v.l,v.w],[40,30]);
  $('width').value='20';$('width').oninput();assert.deepEqual([v.l,v.w],[40,20]);
  state.metersPerPixel=.1;Scale.applyVehicles(state);
  $('length').value='3';$('length').oninput();assert.equal(v.l,30);assert.equal(v.w,18);
  $('width').value='1.2';$('width').oninput();assert.equal(v.l,30);assert.ok(Math.abs(v.w-12)<1e-10);
});

test('visibility button uses markers without enabling oversized vehicles; web and Android assets match',()=>{
  const ui=read('visibility-ui.js'),legend=read('photos-ui.js');
  assert.match(ui,/vehicleSymbols:false,vehicleFootprints:true,positionMarkers:true/);
  assert.doesNotMatch(legend,/vehicleSymbols:/);
  for(const name of ['app.js','visibility-ui.js','photos-ui.js'])
    assert.equal(read(name),read('fdroid/app/src/main/assets/www/'+name),name);
});
