const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../car-art.js'),C=require('../car-catalog.js'),V=require('../visibility.js');
test('photo atlas covers every catalog model exactly once; web and offline assets match',()=>{
 const m=JSON.parse(fs.readFileSync('car-art/manifest.json','utf8'));assert.deepEqual(A.manifest,m);assert.deepEqual(Object.keys(m).sort(),C.models.map(v=>v.id).sort());
 const cells=new Set();for(const [id,r] of Object.entries(m)){assert.match(r.sheet,/^[A-E]$/);const bounds=r.sheet==='E'?[640,400]:[1280,600];assert.ok(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=bounds[0]&&r.y+r.h<=bounds[1]);const key=[r.sheet,Math.floor(r.x/320),Math.floor(r.y/200)].join(':');assert.ok(!cells.has(key),id);cells.add(key);}
 for(const file of ['car-art.js','car-art/manifest.json','car-art/A.webp','car-art/B.webp','car-art/C.webp','car-art/D.webp','car-art/E.webp'])assert.deepEqual(fs.readFileSync(file),fs.readFileSync(path.join('fdroid/app/src/main/assets/www',file)),file);
});
test('recoloring preserves alpha and non-blue glass/lights; paint is recolored',()=>{
 const data=new Uint8ClampedArray([45,90,170,255,45,46,48,255,170,30,40,255,0,0,0,0,200,205,207,255]);const original=[...data];A.tintPixels(data,'#dc5030');assert.ok(data[0]>data[2]);assert.equal(data[3],255);assert.deepEqual([...data.slice(4)],original.slice(4));
});
test('catalog photo is enlarged only on overview: center, orientation and geometry remain unchanged',()=>{
 const v={...C.create('vw-golf-8','#345678'),id:'photo',l:5.7,w:2.3};const scene={w:1200,h:800,vehicles:[v]};const original=JSON.stringify(scene);const pose={pose:()=>({x:600,y:400,a:90})};
 const [entry]=V.previewLayout(scene,pose,0,{x:0,y:0,width:330,height:220},{width:330,height:250});assert.ok(entry.enlarged&&entry.l>=64&&entry.w>=24);assert.equal(entry.x,entry.anchorX);assert.equal(entry.y,entry.anchorY);assert.equal(entry.pose.a,90);assert.equal(JSON.stringify(scene),original);
});
