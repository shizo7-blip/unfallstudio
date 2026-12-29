/* SPDX-License-Identifier: GPL-3.0-or-later
 * Build-time packing of generated transparent artwork into offline WebP atlases.
 * Source images remain untouched. Crop isolated alpha components, not fixed grid cells.
 * Run with node + sharp: node tools/prepare-car-art.cjs A=file.png B=file.png ...
 */
const sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const groups={
 A:{cols:4,rows:3,ids:['vw-golf-4','vw-golf-5','vw-golf-6','vw-golf-7','vw-golf-8','vw-golf-7-variant','vw-polo-6','vw-passat-b8','vw-touran-2','vw-troc-1','vw-tiguan-2','vw-tiguan-allspace']},
 B:{cols:4,rows:3,ids:['vw-multivan-t61','vw-id3','bmw-3-g20','bmw-3-g21','bmw-5-g30','bmw-x3-g01','mercedes-c-w206','mercedes-a-v177','mercedes-e-w213','mercedes-vito-w447','audi-a4-b9','audi-a3-8y']},
 C:{cols:4,rows:3,ids:['audi-a6-c8','fiat-500','opel-corsa-f','opel-astra-l','opel-astra-k','opel-corsa-e','toyota-yaris-xp21','mini-cooper-f56','ford-focus-4','ford-fiesta-8','skoda-octavia-4','skoda-octavia-3']},
 D:{cols:4,rows:3,ids:['dacia-duster-3','tesla-model-3-fl','renault-clio-5','renault-megane-4','skoda-fabia-4','hyundai-i30-pd','kia-ceed-cd','toyota-corolla-ts','peugeot-208-2','citroen-c3-3','dacia-sandero-3','nissan-qashqai-j12']},
 E:{cols:2,rows:2,ids:['smart-fortwo-453','mazda-mx5-nd-rf','porsche-911-992','seat-leon-kl']}
};
const output=path.resolve(__dirname,'..','car-art');
function components(data,w,h,threshold=192){
 const total=w*h,labels=new Int32Array(total),queue=new Int32Array(total);let next=0;const found=[];
 for(let i=0;i<total;i++){
  if(labels[i]||data[i*4+3]<threshold)continue;
  const label=++next;labels[i]=label;queue[0]=i;let end=1,start=0,left=w,top=h,right=0,bottom=0;
  while(start<end){
   const u=queue[start++],x=u%w,y=(u/w)|0;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
   for(const v of [x>0?u-1:-1,x<w-1?u+1:-1,y>0?u-w:-1,y<h-1?u+w:-1]){
    if(v>=0&&!labels[v]&&data[v*4+3]>=threshold){labels[v]=label;queue[end++]=v;}
   }
  }
  found.push({label,area:end,left,top,right,bottom,x:(left+right)/2,y:(top+bottom)/2});
 }
 return {labels,found};
}
async function pack(key,input){
 const g=groups[key];if(!g)throw Error('Unknown group '+key);
 const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true}),{width:w,height:h}=info;
 const {found,labels}=components(data,w,h);
 const candidates=found.filter(c=>c.area>w*h*.008).sort((a,b)=>a.y-b.y);
 if(candidates.length!==g.ids.length)throw Error(key+': expected '+g.ids.length+' vehicles, detected '+candidates.length+' '+JSON.stringify(candidates));
 const sorted=[];
 for(let row=0;row<g.rows;row++)sorted.push(...candidates.slice(row*g.cols,(row+1)*g.cols).sort((a,b)=>a.x-b.x));
 const cellW=320,cellH=200,atlasW=g.cols*cellW,atlasH=g.rows*cellH,composite=[],entries={};
 for(let i=0;i<sorted.length;i++){
  const c=sorted[i],left=Math.max(0,c.left-2),top=Math.max(0,c.top-2),cw=Math.min(w,c.right+3)-left,ch=Math.min(h,c.bottom+3)-top;
  // Copy the opaque connected component plus a 2px antialiased edge. Remove stray background pixels.
  const cropped=Buffer.alloc(cw*ch*4);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
   const ix=x+left,iy=y+top,src=(iy*w+ix)*4,dst=(y*cw+x)*4;
   if(data[src+3]===0)continue;
   let own=labels[iy*w+ix]===c.label;
   if(!own)for(let dy=-2;dy<=2&&!own;dy++)for(let dx=-2;dx<=2&&!own;dx++)if(ix+dx>=0&&ix+dx<w&&iy+dy>=0&&iy+dy<h&&labels[(iy+dy)*w+ix+dx]===c.label)own=true;
   if(own){data.copy(cropped,dst,src,src+4);if(!labels[iy*w+ix]||labels[iy*w+ix]!==c.label)cropped[dst+3]=Math.round(Math.max(0,data[src+3]-100)*255/155);}
  }
  const image=await sharp(cropped,{raw:{width:cw,height:ch,channels:4}}).resize({width:cellW-6,height:cellH-6,fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
  const col=i%g.cols,row=(i/g.cols)|0,x=col*cellW+Math.floor((cellW-image.info.width)/2),y=row*cellH+Math.floor((cellH-image.info.height)/2);
  composite.push({input:image.data,left:x,top:y});entries[g.ids[i]]={sheet:key,x,y,w:image.info.width,h:image.info.height};console.log(key,g.ids[i],cw,ch,'=>',image.info.width,image.info.height);
 }
 fs.mkdirSync(output,{recursive:true});
 await sharp({create:{width:atlasW,height:atlasH,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(composite).webp({quality:90,alphaQuality:100,effort:6}).toFile(path.join(output,key+'.webp'));
 return entries;
}
(async()=>{let entries={};for(const arg of process.argv.slice(2)){const i=arg.indexOf('=');Object.assign(entries,await pack(arg.slice(0,i),arg.slice(i+1)));}console.log(JSON.stringify(entries)); if(Object.keys(entries).length===Object.values(groups).reduce((n,g)=>n+g.ids.length,0))fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(entries,null,2)+'\n');})().catch(e=>{console.error(e);process.exit(1)});
