/* SPDX-License-Identifier: GPL-3.0-or-later */
(function(root){'use strict';
const LIMIT=1500000,TOTAL=12000000,MAX=512,cache=new Map();
function typeOf(b){
 const ascii=(i,n)=>String.fromCharCode(...b.slice(i,i+n));
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
 if(b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 if(ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP')return 'image/webp';
 if(ascii(0,2)==='BM')return 'image/bmp';
 if(['GIF87a','GIF89a'].includes(ascii(0,6)))return 'image/gif';
 if(ascii(4,4)==='ftyp'&&['avif','avis'].includes(ascii(8,4)))return 'image/avif';
 if(b[0]===0&&b[1]===0&&b[2]===1&&b[3]===0)return 'image/x-icon';
 return null;
}
function validateImage(data){
 if(typeof data!=='string'||data.length>LIMIT||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Ungültiges Fahrzeugbild.');
 const b=Uint8Array.from(atob(data.slice(22,62)),x=>x.charCodeAt(0));
 if(typeOf(b)!=='image/png'||String.fromCharCode(...b.slice(12,16))!=='IHDR')throw Error('Ungültiges PNG-Fahrzeugbild.');
 const d=new DataView(b.buffer),w=d.getUint32(16),h=d.getUint32(20);
 if(!w||!h||w>MAX||h>MAX)throw Error('Fahrzeugbild zu groß.');
}
function validate(scene){
 let total=0;for(const v of scene.vehicles||[]){if(v.customImage!=null){validateImage(v.customImage);total+=v.customImage.length;}}
 if(total>TOTAL)throw Error('Fahrzeugbilder überschreiten das Projektlimit (12 MB).');
}
function decode(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Bildformat kann nicht gelesen werden.'));im.src=src;});}
async function remember(data){if(cache.has(data)){const im=cache.get(data);cache.delete(data);cache.set(data,im);return im;}const im=await decode(data);if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(data,im);return im;}
async function prepare(scene){validate(scene);for(const data of new Set((scene.vehicles||[]).map(v=>v.customImage).filter(Boolean)))await remember(data);}
async function importRaster(file,front='right'){
 if(!file||file.size<4||file.size>15000000)throw Error('Bilddatei muss kleiner als 15 MB sein.');
 const b=new Uint8Array(await file.slice(0,64).arrayBuffer()),type=typeOf(b);
 if(!type)throw Error('Nicht unterstütztes Bildformat. JPG, PNG, WebP, BMP, GIF, AVIF oder ICO verwenden.');
 const blob=new Blob([file],{type});let im=null,url=null;
 try{
  if(typeof createImageBitmap==='function'){try{im=await createImageBitmap(blob);}catch(_){}}
  if(!im){url=URL.createObjectURL(blob);im=await decode(url);}
  const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
  if(!w||!h||w*h>40000000)throw Error('Bildauflösung zu groß (maximal 40 Megapixel).');
  const angle={right:0,left:Math.PI,up:Math.PI/2,down:-Math.PI/2}[front];
  if(angle===undefined)throw Error('Ungültige Bildausrichtung.');
  const k=Math.min(1,MAX/Math.max(w,h)),x=Math.max(1,Math.round(w*k)),y=Math.max(1,Math.round(h*k)),turn=front==='up'||front==='down';
  const c=document.createElement('canvas');c.width=turn?y:x;c.height=turn?x:y;
  const g=c.getContext('2d');g.translate(c.width/2,c.height/2);g.rotate(angle);g.drawImage(im,-x/2,-y/2,x,y);
  const data=c.toDataURL('image/png');validateImage(data);await remember(data);return data;
 }finally{if(url)URL.revokeObjectURL(url);if(im&&typeof im.close==='function')im.close();}
}
function draw(g,v,p){const im=cache.get(v.customImage);if(!im)return false;g.save();try{g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.drawImage(im,-v.l/2,-v.w/2,v.l,v.w);return true;}finally{g.restore();}}
const api={typeOf,validate,validateImage,prepare,importRaster,draw};
root.UnfallVehicleImages=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
