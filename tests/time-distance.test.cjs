/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../time-distance.js'),motion=require('../motion.js');
const car=(id,keys,extra={})=>({id,label:id,l:40,w:20,pathMode:'linear',keys,...extra});
const key=(t,x,y)=>({t,x,y,a:0});
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const build=(vehicles,scale=.1,duration=10)=>({vehicles,metersPerPixel:scale,duration});
const result=(s,ids=s.vehicles.map(v=>v.id))=>T.calculate(s,motion.createModel(s.vehicles,s.duration),ids);
test('calibrated straight trajectory: 100 m in 10 s = 36 km/h',()=>{
 const s=build([car('A',[key(0,0,0),key(10,1000,0)])]);const before=JSON.stringify(s),r=result(s);
 assert.equal(r.distanceUnit,'m');assert.equal(r.speedUnit,'km/h');const points=r.series[0].points;
 close(points.at(-1).distance,100);close(T.at(points,5).distance,50);close(T.at(points,5).speed,36);assert.equal(JSON.stringify(s),before);
});
test('uncalibrated scene reports pixels, including zero and invalid scales',()=>{
 for(const scale of [null,0,-1,NaN]){const r=result(build([car('A',[key(0,0,0),key(10,1000,0)])],scale));assert.equal(r.scale,null);assert.equal(r.distanceUnit,'px');assert.equal(r.speedUnit,'px/s');close(T.at(r.series[0].points,5).speed,100)}
});
test('return trip is cumulative distance, not displacement; stable stationary intervals',()=>{
 const r=result(build([car('A',[key(0,0,0),key(2,100,0),key(5,100,0),key(10,0,0)])],1));const p=r.series[0].points;
 close(T.at(p,4).distance,100);close(T.at(p,4).speed,0);close(p.at(-1).distance,200);
});
test('two-vehicle center separation, crossing and pair selection',()=>{
 const s=build([car('A',[key(0,0,0),key(10,1000,0)]),car('B',[key(0,1000,0),key(10,0,0)])]);
 const r=result(s);close(T.at(r.separation,0).distance,100);close(T.at(r.separation,5).distance,0);close(T.at(r.separation,10).distance,100);assert.equal(result(s,['A']).separation,null);
});
test('sharp corner not aligned to 50 ms grid uses exact waypoint boundary',()=>{
 const r=result(build([car('A',[key(0,0,0),key(.073,100,0),key(1,100,100)])],1,1));
 const points=r.series[0].points;assert.ok(points.some(p=>Math.abs(p.t-.073)<1e-9));close(points.at(-1).distance,200);assert.ok(points.slice(1).every((p,i)=>p.t>points[i].t&&p.t-points[i].t<=.05000001));
});
test('multiple vehicle selection caps at six and avoids missing or duplicate ids',()=>{
 const s=build(Array.from({length:8},(_,i)=>car(String(i),[key(0,10*i,0)])));
 const r=result(s,['missing','2','2','1','0','3','4','5','6','7']);assert.deepEqual(r.series.map(v=>v.id),['2','1','0','3','4','5']);assert.equal(r.separation,null);
});
test('CSV units, exact time, source, scale and escaping spreadsheet formulas',()=>{
 const s=build([car('=1+1',[key(0,0,0),key(10,100,0)],{label:'@danger;"quoted"'})],.5);
 const r=result(s),out=T.csv(r,'Vorgegebener Fahrweg');assert.ok(out.startsWith('\ufeffQuelle;'));assert.match(out,/Weg_m;Intervalltempo_km\/h/);assert.match(out,/"Vorgegebener Fahrweg";0,5;0,05;0;"'=1\+1";"'@danger;""quoted"""/);assert.match(out,/;10;.*;50;18;100;0;/);
 assert.equal(out.split('\r\n').length,r.series[0].points.length+2);
});
test('actual model may differ from planned motion without state mutation',()=>{
 const s=build([car('A',[key(0,0,0),key(10,100,0)])],1),base=motion.createModel(s.vehicles,s.duration),before=JSON.stringify(s);
 const simulated={...base,pose:(v,t)=>({...base.pose(v,t),x:base.pose(v,t).x+2*t})};
 close(T.calculate(s,base,['A']).series[0].points.at(-1).distance,100);close(T.calculate(s,simulated,['A']).series[0].points.at(-1).distance,120);assert.equal(JSON.stringify(s),before);
});
test('120-second stationary scene has finite values and end timestamp',()=>{
 const r=result(build([car('A',[key(0,100,100)])],1,120));assert.equal(r.series[0].points.length,2401);assert.equal(r.series[0].points.at(-1).t,120);assert.ok(r.series[0].points.every(p=>p.distance===0&&p.speed===0));
});
test('web and Android analysis assets match',()=>{
 for(const n of ['time-distance.js','time-distance-ui.js'])assert.equal(fs.readFileSync(path.join(__dirname,'..',n),'utf8'),fs.readFileSync(path.join(__dirname,'../fdroid/app/src/main/assets/www',n),'utf8'));
});
