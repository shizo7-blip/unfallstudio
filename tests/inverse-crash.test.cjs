'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const runTests=function runTests(I,assert){
const base={ax:-4,ay:0,bx:4,by:0,ha:0,hb:180,ma:1500,mb:1500,da:5,db:5,maxA:120,maxB:120,separation:3,cx:0,cy:0,radius:10,tolerance:.1};
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
return [
['symmetric head-on inverse',()=>{let r=I.solve(base);assert.ok(r.candidates.length>0);near(r.candidates[0].error,0);assert.ok(r.matchingCells>0);}],
['crossing impact known exact solution',()=>{const r=I.solve({...base,ax:-1.5,ay:0,bx:1.5+Math.sqrt(125),by:.5*Math.sqrt(125),hb:90,radius:1});near(r.candidates[0].error,0);}],
['translation invariance',()=>{let a=I.solve(base),b=I.solve({...base,ax:96,ay:-30,bx:104,by:-30,cx:100,cy:-30});near(a.candidates[0].error,b.candidates[0].error);near(a.candidates[0].center.x+100,b.candidates[0].center.x);near(a.candidates[0].center.y-30,b.candidates[0].center.y);assert.equal(a.matchingCells,b.matchingCells);}],
['impossible tiny speed cap reports no match',()=>{const r=I.solve({...base,ax:-100,bx:100,maxA:1,maxB:1,radius:1});assert.equal(r.matchingCells,0);assert.ok(r.candidates.every(c=>c.error>r.tolerance));}],
['bounded and distinct candidates',()=>{const r=I.solve(base);assert.ok(r.candidates.length<=5);assert.ok(r.evaluated<=441*120*5);for(let i=0;i<r.candidates.length;i++){let c=r.candidates[i];assert.ok(c.speedA>=0&&c.speedA<=120+1e-8&&c.speedB>=0&&c.speedB<=120+1e-8);for(let j=0;j<i;j++)assert.ok(Math.hypot(c.center.x-r.candidates[j].center.x,c.center.y-r.candidates[j].center.y)>=r.step*1.5-1e-8);}}],
['default search center',()=>{const r=I.solve({...base,cx:'',cy:''});near(r.center.x,0);near(r.center.y,0);}],
['invalid inputs',()=>{for(const q of [{da:0},{ma:''},{radius:101},{ha:Infinity},{separation:-1},{tolerance:0},{maxA:401},{ax:'oops'}])assert.throws(()=>I.solve({...base,...q}));}],
['decimal comma',()=>{let r=I.solve({...base,separation:'3,0'});near(r.candidates[0].error,0);}],
['forward physics agreement',()=>{const r=I.solve(base);for(const c of r.candidates){const u=h=>({x:Math.cos(h*Math.PI/180),y:Math.sin(h*Math.PI/180)}),a=u(base.ha),b=u(base.hb),n=u(c.normal),av={x:a.x*c.speedA/3.6,y:a.y*c.speedA/3.6},bv={x:b.x*c.speedB/3.6,y:b.y*c.speedB/3.6},j=(1+c.restitution)*((av.x-bv.x)*n.x+(av.y-bv.y)*n.y)/(1/base.ma+1/base.mb);for(const [v,s,d,sign,m,p] of [[av,c.startA,base.da,-1,base.ma,c.predA],[bv,c.startB,base.db,1,base.mb,c.predB]]){let x=v.x+sign*j*n.x/m,y=v.y+sign*j*n.y/m,l=Math.hypot(x,y)/(2*d);near(s.x+x*l,p.x);near(s.y+y*l,p.y);}}}]
];
};
for(const [name,file] of [['Web','../inverse-crash.js'],['Android','../fdroid/app/src/main/assets/www/inverse-crash.js']])for(const [title,fn] of runTests(require(file),assert))test(name+' '+title,fn);
test('identical inverse modules',()=>assert.equal(fs.readFileSync(path.join(__dirname,'../inverse-crash.js'),'utf8'),fs.readFileSync(path.join(__dirname,'../fdroid/app/src/main/assets/www/inverse-crash.js'),'utf8')));
