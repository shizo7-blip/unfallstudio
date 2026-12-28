/* SPDX-License-Identifier: GPL-3.0-or-later
 * Display-only connected raster selection, never a surveyed road boundary.
 */
(function(root){'use strict';
function check(im){if(!im||!Number.isInteger(im.width)||!Number.isInteger(im.height)||im.width<1||im.height<1||im.width>2000||im.height>2000||im.data?.length!==im.width*im.height*4)throw Error('Kartenbild nicht auswertbar.');}
function select(im,seeds,tolerance=24){
 check(im);const {width:w,height:h,data}=im,n=w*h;
 if(!Array.isArray(seeds)||seeds.length<1||seeds.length>6||!Number.isFinite(tolerance)||tolerance<4||tolerance>60)throw Error('Eine bis sechs Straßenproben und gültige Farbtoleranz erforderlich.');
 const mask=new Uint8Array(n),visited=new Uint8Array(n),queue=new Int32Array(n);let count=0;const colors=[];
 for(const p of seeds){
  if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.x>=w||p.y<0||p.y>=h)throw Error('Straßenprobe außerhalb der Karte.');
  const start=p.y*w+p.x,offset=start*4,r=data[offset],g=data[offset+1],b=data[offset+2],threshold=3*tolerance*tolerance;
  if(data[offset+3]<200)throw Error('Transparente Straßenprobe.');
  colors.push('#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join(''));visited.fill(0);let head=0,tail=0;
  function add(i){if(visited[i])return;visited[i]=1;const j=i*4;if(data[j+3]<200||(data[j]-r)**2+(data[j+1]-g)**2+(data[j+2]-b)**2>threshold)return;queue[tail++]=i;if(!mask[i]){mask[i]=1;count++;}}
  add(start);
  while(head<tail){const i=queue[head++],x=i%w;if(x>0)add(i-1);if(x<w-1)add(i+1);if(i>=w)add(i-w);if(i<n-w)add(i+w);}
 }
 return {mask,width:w,height:h,coverage:count/n,colors};
}
function paint(im,result,mode='dim'){
 check(im);if(!result||result.width!==im.width||result.height!==im.height||result.mask?.length!==im.width*im.height||!['dim','only'].includes(mode))throw Error('Ungültige Straßenansicht.');
 const out=new Uint8ClampedArray(im.data.length),d=im.data;
 for(let i=0;i<result.mask.length;i++){const j=i*4;if(result.mask[i]){const light=.2126*d[j]+.7152*d[j+1]+.0722*d[j+2],v=Math.round(87+light*.23);out[j]=v;out[j+1]=v+7;out[j+2]=v+11;}else if(mode==='only'){out[j]=out[j+1]=out[j+2]=246;}else {for(let c=0;c<3;c++)out[j+c]=Math.round(246*.82+d[j+c]*.18);}out[j+3]=255;}
 return out;
}
root.UnfallRoadFocus={select,paint};if(typeof module!=='undefined')module.exports=root.UnfallRoadFocus;
})(typeof window!=='undefined'?window:globalThis);
