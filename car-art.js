/* SPDX-License-Identifier: GPL-3.0-or-later
 * Original generated photographic-style vehicle illustrations. Not actual measured photos.
 * The renderer never alters vehicle geometry or model identifiers.
 */
(function(root){'use strict';
const atlasManifest={"vw-golf-4":{"sheet":"A","x":9,"y":12,"w":301,"h":176},"vw-golf-5":{"sheet":"A","x":323,"y":11,"w":314,"h":177},"vw-golf-6":{"sheet":"A","x":643,"y":12,"w":314,"h":175},"vw-golf-7":{"sheet":"A","x":963,"y":15,"w":314,"h":170},"vw-golf-8":{"sheet":"A","x":3,"y":212,"w":314,"h":176},"vw-golf-7-variant":{"sheet":"A","x":323,"y":218,"w":314,"h":163},"vw-polo-6":{"sheet":"A","x":653,"y":215,"w":294,"h":169},"vw-passat-b8":{"sheet":"A","x":963,"y":225,"w":314,"h":150},"vw-touran-2":{"sheet":"A","x":3,"y":409,"w":314,"h":182},"vw-troc-1":{"sheet":"A","x":323,"y":408,"w":314,"h":184},"vw-tiguan-2":{"sheet":"A","x":643,"y":408,"w":314,"h":183},"vw-tiguan-allspace":{"sheet":"A","x":963,"y":421,"w":314,"h":158},"vw-multivan-t61":{"sheet":"B","x":3,"y":12,"w":314,"h":175},"vw-id3":{"sheet":"B","x":332,"y":21,"w":295,"h":157},"bmw-3-g20":{"sheet":"B","x":644,"y":24,"w":312,"h":152},"bmw-3-g21":{"sheet":"B","x":963,"y":23,"w":314,"h":153},"bmw-5-g30":{"sheet":"B","x":3,"y":225,"w":314,"h":150},"bmw-x3-g01":{"sheet":"B","x":323,"y":220,"w":314,"h":160},"mercedes-c-w206":{"sheet":"B","x":643,"y":222,"w":314,"h":155},"mercedes-a-v177":{"sheet":"B","x":963,"y":226,"w":314,"h":147},"mercedes-e-w213":{"sheet":"B","x":3,"y":423,"w":314,"h":153},"mercedes-vito-w447":{"sheet":"B","x":323,"y":419,"w":314,"h":162},"audi-a4-b9":{"sheet":"B","x":643,"y":423,"w":314,"h":153},"audi-a3-8y":{"sheet":"B","x":967,"y":420,"w":306,"h":159},"audi-a6-c8":{"sheet":"C","x":3,"y":22,"w":314,"h":155},"fiat-500":{"sheet":"C","x":340,"y":14,"w":279,"h":171},"opel-corsa-f":{"sheet":"C","x":647,"y":16,"w":306,"h":167},"opel-astra-l":{"sheet":"C","x":963,"y":19,"w":314,"h":162},"opel-astra-k":{"sheet":"C","x":3,"y":219,"w":314,"h":162},"opel-corsa-e":{"sheet":"C","x":329,"y":213,"w":301,"h":173},"toyota-yaris-xp21":{"sheet":"C","x":645,"y":212,"w":309,"h":176},"mini-cooper-f56":{"sheet":"C","x":970,"y":214,"w":300,"h":172},"ford-focus-4":{"sheet":"C","x":3,"y":421,"w":314,"h":158},"ford-fiesta-8":{"sheet":"C","x":327,"y":417,"w":306,"h":165},"skoda-octavia-4":{"sheet":"C","x":643,"y":421,"w":314,"h":157},"skoda-octavia-3":{"sheet":"C","x":963,"y":421,"w":314,"h":157},"dacia-duster-3":{"sheet":"D","x":3,"y":12,"w":314,"h":176},"tesla-model-3-fl":{"sheet":"D","x":323,"y":18,"w":314,"h":163},"renault-clio-5":{"sheet":"D","x":643,"y":17,"w":314,"h":165},"renault-megane-4":{"sheet":"D","x":963,"y":21,"w":314,"h":157},"skoda-fabia-4":{"sheet":"D","x":3,"y":218,"w":314,"h":164},"hyundai-i30-pd":{"sheet":"D","x":323,"y":216,"w":314,"h":168},"kia-ceed-cd":{"sheet":"D","x":643,"y":217,"w":314,"h":166},"toyota-corolla-ts":{"sheet":"D","x":963,"y":219,"w":314,"h":161},"peugeot-208-2":{"sheet":"D","x":3,"y":413,"w":314,"h":173},"citroen-c3-3":{"sheet":"D","x":323,"y":413,"w":314,"h":173},"dacia-sandero-3":{"sheet":"D","x":643,"y":415,"w":314,"h":169},"nissan-qashqai-j12":{"sheet":"D","x":963,"y":416,"w":314,"h":168},"smart-fortwo-453":{"sheet":"E","x":37,"y":3,"w":246,"h":194},"mazda-mx5-nd-rf":{"sheet":"E","x":323,"y":14,"w":314,"h":171},"porsche-911-992":{"sheet":"E","x":3,"y":223,"w":314,"h":154},"seat-leon-kl":{"sheet":"E","x":323,"y":224,"w":314,"h":151}};
const sheets=new Map(),variants=new Map(),limit=128;
function tintPixels(data,color){
 const match=/^#([0-9a-f]{6})$/i.exec(color||'');if(!match)return data;
 const target=[0,2,4].map(i=>parseInt(match[1].slice(i,i+2),16));
 for(let k=0;k<data.length;k+=4){
  const r=data[k],g=data[k+1],b=data[k+2],a=data[k+3];if(!a||b-r<=14||b-g<=7||g-r<=2)continue;
  const weight=Math.min(1,(b-r-14)/27,(b-g-7)/15,(g-r-2)/18);
  const lum=.2126*r+.7152*g+.0722*b,tone=lum/96;
  const gleam=Math.max(0,lum-130)*.28;
  for(let c=0;c<3;c++)data[k+c]=Math.max(0,Math.min(255,Math.round(data[k+c]*(1-weight)+(target[c]*tone+gleam)*weight)));
 }
 return data;
}
function makeVariant(id,color){
 const rect=atlasManifest[id],source=rect&&sheets.get(rect.sheet);if(!source||!source.complete||!source.naturalWidth)return null;
 const key=id+':'+color.toLowerCase();if(variants.has(key)){const hit=variants.get(key);variants.delete(key);variants.set(key,hit);return hit}
 const canvas=root.document.createElement('canvas');canvas.width=rect.w;canvas.height=rect.h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
 ctx.drawImage(source,rect.x,rect.y,rect.w,rect.h,0,0,rect.w,rect.h);
 try{const img=ctx.getImageData(0,0,rect.w,rect.h);tintPixels(img.data,color);ctx.putImageData(img,0,0)}catch(_){/* local canvas security restriction: retain the original artwork */}
 variants.set(key,canvas);if(variants.size>limit)variants.delete(variants.keys().next().value);return canvas;
}
function draw(g,v,p){
 if(!Object.hasOwn(atlasManifest,v.modelId)||!root.document)return false;
 const color=typeof v.color==='string'?v.color:'#3c80ac',sprite=makeVariant(v.modelId,color);if(!sprite)return false;
 g.save();try{g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(sprite,-v.l/2,-v.w/2,v.l,v.w);return true;}finally{g.restore()}
}
const keys=[...new Set(Object.values(atlasManifest).map(r=>r.sheet))];
const ready=typeof root.Image==='function'&&root.document?Promise.all(keys.map(key=>new Promise(resolve=>{
 const img=new root.Image();sheets.set(key,img);img.onload=()=>resolve({key,loaded:true});img.onerror=()=>resolve({key,loaded:false});img.src='car-art/'+key+'.webp?v=1';
}))):Promise.resolve([]);
function has(id){const rect=atlasManifest[id],img=rect&&sheets.get(rect.sheet);return !!(img?.complete&&img.naturalWidth)}
const api={manifest:Object.freeze(atlasManifest),ready,has,draw,tintPixels};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.UnfallCarArt=api;
})(typeof globalThis!=='undefined'?globalThis:this);
