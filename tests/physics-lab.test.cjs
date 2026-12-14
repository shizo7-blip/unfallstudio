'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('../physics-lab.js');
const M=require('../fdroid/app/src/main/assets/www/physics-lab.js');
const eq=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,a+' != '+b);
const base={massA:1500,massB:1500,speedA:50,speedB:0,headingA:0,headingB:180,normal:0,restitution:0};
const brake={speed:36,reaction:1,deceleration:5,available:20};
for(const [name,p] of [['Web',P],['Android',M]]){
 test(name+' inelastic',()=>{let r=p.collision(base);eq(r.a.speed,25);eq(r.b.speed,25);eq(r.a.deltaV,25);eq(r.b.deltaV,25)});
 test(name+' elastic',()=>{let r=p.collision({...base,restitution:1});eq(r.a.speed,0);eq(r.b.speed,50);eq(r.energyLost,0);assert.equal(r.a.heading,null)});
 test(name+' head-on',()=>{let r=p.collision({...base,speedB:50});eq(r.a.speed,0);eq(r.b.speed,0)});
 test(name+' 2D momentum',()=>{let q={...base,massB:3000,speedA:60,speedB:20,headingA:30,headingB:160,normal:15,restitution:.4},r=p.collision(q);for(const [k,f] of [['x',Math.cos],['y',Math.sin]])eq(q.massA*r.a[k]+q.massB*r.b[k],(q.massA*q.speedA*f(q.headingA*Math.PI/180)+q.massB*q.speedB*f(q.headingB*Math.PI/180))/3.6);assert.ok(r.energyAfter<=r.energyBefore)});
 test(name+' tangential velocity',()=>{let r=p.collision({...base,headingA:45});eq(r.a.y,50/3.6/Math.sqrt(2));eq(r.b.y,0)});
 test(name+' restitution',()=>{let r=p.collision({...base,restitution:.5});eq(r.b.x-r.a.x,.5*50/3.6)});
 for(const q of [{normal:180},{headingA:90},{massA:-1},{restitution:1.1},{speedA:''},{speedA:Infinity}])test(name+' invalid collision '+JSON.stringify(q),()=>assert.throws(()=>p.collision({...base,...q})));
 test(name+' braking standard',()=>{let r=p.braking(brake);eq(r.reactionDistance,10);eq(r.brakingDistance,10);eq(r.stoppingDistance,20);eq(r.stoppingTime,3);eq(r.residualSpeed,0);assert.ok(r.canStop)});
 test(name+' reaction only',()=>{let r=p.braking({...brake,available:5});eq(r.residualSpeed,36);assert.ok(!r.canStop)});
 test(name+' partial braking',()=>eq(p.braking({...brake,available:15}).residualSpeed,3.6*Math.sqrt(50)));
 test(name+' stationary',()=>{let r=p.braking({...brake,speed:0,available:0});eq(r.stoppingDistance,0);eq(r.stoppingTime,0);assert.ok(r.canStop)});
 test(name+' decimal comma',()=>eq(p.braking({...brake,reaction:'1,5'}).reactionDistance,15));
 for(const q of [{deceleration:0},{available:-1}])test(name+' invalid braking '+JSON.stringify(q),()=>assert.throws(()=>p.braking({...brake,...q})));
 test(name+' energy and momentum grid',()=>{for(const ma of [500,1500,5000])for(const mb of [500,2500,10000])for(const e of [0,.5,1]){let r=p.collision({...base,massA:ma,massB:mb,restitution:e});assert.ok(r.energyAfter<=r.energyBefore+1e-7);eq(ma*r.a.x+mb*r.b.x,ma*50/3.6);if(e===1)eq(r.energyBefore,r.energyAfter)}});
}
test('identical web and Android code',()=>assert.equal(fs.readFileSync(path.join(__dirname,'../physics-lab.js'),'utf8'),fs.readFileSync(path.join(__dirname,'../fdroid/app/src/main/assets/www/physics-lab.js'),'utf8')));

const road={speed:50,reaction:1,available:25,mode:'friction',profile:'asphalt-dry',mu:.8,efficiency:100,temperature:20};
for(const [name,p] of [['Web',P],['Android',M]]){
 test(name+' friction model',()=>eq(p.braking(road).deceleration,.8*9.80665));
 test(name+' brake efficiency',()=>eq(p.braking({...road,efficiency:50}).deceleration,.4*9.80665));
 test(name+' temperature is documented, not a universal multiplier',()=>{let r=p.braking({...road,temperature:-20});eq(r.deceleration,p.braking(road).deceleration);eq(r.road.temperature,-20);assert.equal(p.braking({...road,temperature:''}).road.temperature,null)});
 test(name+' no friction',()=>{let r=p.braking({...road,mu:0});assert.equal(r.stoppingDistance,Infinity);assert.equal(r.stoppingTime,Infinity);eq(r.residualSpeed,50);assert.equal(r.canStop,false)});
 test(name+' stationary with no friction',()=>{let r=p.braking({...road,mu:0,speed:0});eq(r.stoppingTime,0);eq(r.stoppingDistance,0);eq(r.residualSpeed,0)});
 test(name+' manual deceleration remains available',()=>eq(p.braking({...road,mode:'manual',deceleration:5}).deceleration,5));
 test(name+' ice increases stopping distance',()=>assert.ok(p.braking({...road,profile:'asphalt-ice',mu:.08}).stoppingDistance>p.braking(road).stoppingDistance));
 test(name+' formula reference',()=>eq(p.braking(road).brakingDistance,(50/3.6)**2/(2*.8*9.80665)));
 for(const [id,profile] of Object.entries(p.profiles))test(name+' surface '+id,()=>{assert.ok(profile.low<=profile.mu&&profile.mu<=profile.high);const r=p.braking({...road,profile:id,mu:profile.mu});eq(r.deceleration,profile.mu*9.80665);assert.equal(r.road.label,profile.label)});
 for(const q of [{mu:-1},{mu:1.51},{mu:''},{efficiency:0},{efficiency:101},{temperature:-81},{profile:'constructor'},{profile:'nonexistent'},{mode:'unknown'}])test(name+' invalid road '+JSON.stringify(q),()=>assert.throws(()=>p.braking({...road,...q})));
}
