/* SPDX-License-Identifier: GPL-3.0-or-later
 * Local limited-vocabulary scale-bar OCR and geometry. No network or font assets.
 */
(function(root){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function gray(im){if(!im||!Number.isInteger(im.width)||!Number.isInteger(im.height)||im.width<1||im.height<1||im.width>3600||im.height>3600||im.data?.length!==im.width*im.height*4)throw Error('Kartenbild nicht auswertbar.');const data=new Uint8Array(im.width*im.height);for(let i=0;i<data.length;i++){const j=i*4;data[i]=Math.round((.2126*im.data[j]+.7152*im.data[j+1]+.0722*im.data[j+2])*im.data[j+3]/255+255-im.data[j+3]);}return {width:im.width,height:im.height,data};}
function parseLabel(text){const m=String(text).trim().toLowerCase().match(/^(\d{1,6}(?:[.,]\d{1,3})?)\s*(km|m|ft|mi)$/);if(!m)return null;const value=Number(m[1].replace(',','.')),unit=m[2],meters=value*{m:1,km:1000,ft:.3048,mi:1609.344}[unit];return meters>0&&meters<=10000000?{value,unit,meters,text:value+' '+unit}:null;}
function calibration(a,b,meters,sx=1,sy=sx){if(!a||!b||![a.x,a.y,b.x,b.y,meters,sx,sy].every(Number.isFinite)||meters<=0||meters>10000000||sx<=0||sy<=0)throw Error('Positive Referenzstrecke und zwei Messpunkte erforderlich.');const sourceLength=Math.hypot(b.x-a.x,b.y-a.y),pixels=Math.hypot((b.x-a.x)*sx,(b.y-a.y)*sy);if(sourceLength<10||pixels<1)throw Error('Maßstabsbalken zu kurz; mindestens 10 Quellpixel.');const metersPerPixel=meters/pixels;if(metersPerPixel<=0||metersPerPixel>100000)throw Error('Maßstab außerhalb des zulässigen Bereichs.');return {sourceLength,pixels,metersPerPixel,uncertaintyPercent:200/sourceLength};}
function bounds(im,region){const {width:w,height:h}=im;return {x0:clamp(Math.floor(region?.x0??0),0,w-1),x1:clamp(Math.ceil(region?.x1??w),1,w),y0:clamp(Math.floor(region?.y0??h*.57),0,h-1),y1:clamp(Math.ceil(region?.y1??h),1,h)}}
// A Google Maps dual-unit ruler has a common right edge, a downward metric tick
// at one start, and an upward imperial tick at a different start. The lengths
// must never be measured from the two ticks to each other.
function findDualBars(im,region){
 const {width:w,height:h,data:d}=im,r=bounds(im,region),out=[];
 const min=28,max=Math.min(1000,(r.x1-r.x0)*.8);
 const get=(x,y)=>d[clamp(y,0,h-1)*w+x];
 for(let y=Math.max(6,r.y0);y<Math.min(h-6,r.y1);y++)for(const sign of [-1,1]){
  const ink=p=>sign<0?p<=140:p>=224;
  let left=-1,last=-1,inkCount=0;
  function flush(){
   if(left<0)return;const len=last-left+1;
   if(len>=min&&len<=max&&inkCount/len>=.94){
    // A real horizontal stroke is thin compared with its ticks, and contrasts
    // with the immediate surroundings. This also rejects filled UI panels.
    let contrast=0;
    for(const f of [.22,.42,.62,.82]){const x=Math.round(left+len*f),p=get(x,y),above=(get(x,y-4)+get(x,y-6))/2,below=(get(x,y+4)+get(x,y+6))/2;if(sign*(p-above)>18&&sign*(p-below)>18)contrast++}
    if(contrast>=2){
     const ext=(x,dir)=>{let n=0;for(let k=1;k<=Math.min(48,Math.round(len*.35));k++){const yy=y+dir*k;if(yy<0||yy>=h||!ink(get(x,yy)))break;n++;}return n};
     const group=(from,to,dir)=>{
      let best=0,coords=[];
      for(let x=Math.max(left,from);x<=Math.min(last,to);x++){if(!ink(get(x,y)))continue;const a=ext(x,dir),b=ext(x,-dir);if(a<5||a-b<4)continue;const side=Math.max(3,Math.min(8,Math.floor(a/2)));const yy=y+dir*side;
       if(yy<0||yy>=h||x<4||x>=w-4||ink(get(x-4,yy))&&ink(get(x+4,yy)))continue;
       if(a>best){best=a;coords=[x+.5]}else if(a>=best-1)coords.push(x+.5);
      }
      if(!coords.length||coords.at(-1)-coords[0]>7)return null;
      return {x:coords.reduce((n,x)=>n+x,0)/coords.length,extension:best};
     };
     const start=group(left,left+Math.min(12,Math.ceil(len*.12)),1);
     const upper=group(left+Math.max(7,Math.floor(len*.08)),last-Math.max(8,Math.floor(len*.08)),-1);
     if(start&&upper&&upper.x-start.x>=5&&last+1-upper.x>=12){
      const midpoint=Math.round((upper.x+last)/2),up=ext(midpoint,-1),down=ext(midpoint,1),baseY=y+(down-up)/2+.5;
      if(up+down<=10&&start.extension>=down+4&&upper.extension>=up+4){
       out.push({a:{x:start.x,y:baseY},b:{x:last+1,y:baseY},inner:{x:upper.x,y:baseY},sign,ticks:Math.min(start.extension,upper.extension),dual:true,score:145+contrast*4+Math.min(20,Math.min(start.extension,upper.extension))});
      }
     }
    }
   }
   left=last=-1;inkCount=0;
  }
  for(let x=r.x0;x<r.x1;x++){if(ink(d[y*w+x])){if(left<0)left=x;last=x;inkCount++;}else if(left>=0&&x-last>1)flush();}flush();
 }
 out.sort((a,b)=>b.score-a.score);const result=[];
 for(const a of out){if(result.some(b=>Math.abs(a.a.y-b.a.y)<=6&&Math.abs(a.a.x-b.a.x)<=5&&Math.abs(a.b.x-b.b.x)<=5&&Math.abs(a.inner.x-b.inner.x)<=5))continue;result.push(a);if(result.length>=6)break;}return result;
}
function findBars(im,region){
 const {width:w,height:h,data:d}=im,r=bounds(im,region),out=[],min=20,max=Math.min(1000,Math.max(30,(r.x1-r.x0)*.75));
 function value(x,y){return d[clamp(y,0,h-1)*w+clamp(x,0,w-1)]}
 function tick(x,y,tone){let best=0;const matches=[];for(let xx=Math.max(0,x-6);xx<=Math.min(w-1,x+6);xx++){let up=0,down=0;for(const dir of [-1,1]){let n=0;for(let k=1;k<=12;k++){const yy=y+dir*k;if(yy<0||yy>=h||Math.abs(value(xx,yy)-tone)>32)break;n++;}if(dir<0)up=n;else down=n;}const length=up+down+1;if(Math.abs(value(xx,y)-tone)>32)continue;if(length>best){best=length;matches.length=0;matches.push(xx+.5);}else if(length===best)matches.push(xx+.5);}return {length:best,x:matches.length?matches.reduce((a,b)=>a+b,0)/matches.length:x+.5};}

 for(let y=Math.max(5,r.y0);y<Math.min(h-5,r.y1);y++)for(const sign of [-1,1]){
  let first=-1,last=-1,contrast=0,count=0;
  function flush(){if(first<0)return;const length=last-first+1;if(length>=min&&length<=max&&count/length>=.86){const c=contrast/count;if(c>=22){const tone=value(Math.round((first+last)/2),y);let left=first,right=last;while(left>r.x0&&first-left<12&&Math.abs(value(left-1,y)-tone)<=32)left--;while(right+1<r.x1&&right-last<12&&Math.abs(value(right+1,y)-tone)<=32)right++;
 const t0=tick(left,y,tone),t1=tick(right,y,tone),ticks=Math.min(t0.length,t1.length),hasTicks=ticks>=5&&t0.x<t1.x;const score=Math.min(8,ticks)*8+Math.min(10,c/8)+Math.min(8,length/20)+(y/h)*4;out.push({a:{x:hasTicks?t0.x:left,y:y+.5},b:{x:hasTicks?t1.x:right+1,y:y+.5},sign,ticks:hasTicks?ticks:0,contrast:c,score});}}first=last=-1;contrast=count=0;}
  for(let x=r.x0;x<r.x1;x++){const p=d[y*w+x],a=(d[(y-3)*w+x]+d[(y-5)*w+x])/2,b=(d[(y+3)*w+x]+d[(y+5)*w+x])/2,rel=sign*(p-(a+b)/2),hit=(sign===-1?p<175:p>100)&&rel>20&&Math.min(sign*(p-a),sign*(p-b))>12;
   if(hit){if(first<0)first=x;last=x;count++;contrast+=rel;}else if(first>=0&&x-last>1)flush();
  }flush();
 }
 out.sort((a,b)=>b.score-a.score);const result=[];for(const b of out){if(result.some(a=>Math.abs(a.a.y-b.a.y)<=6&&Math.abs(a.a.x-b.a.x)<=5&&Math.abs(a.b.x-b.b.x)<=5))continue;result.push(b);if(result.length===16)break;}return [...findDualBars(im,region),...result];
}
const NW=12,NH=20,alphabet=[...'0123456789.,','m','km','ft','mi'];
function normalize(data,w,h,box){const {x0,y0,x1,y1}=box,bw=x1-x0+1,bh=y1-y0+1,out=new Float32Array(NW*NH);for(let y=0;y<NH;y++)for(let x=0;x<NW;x++){let sum=0;for(let yy=0;yy<3;yy++)for(let xx=0;xx<3;xx++){const sx=clamp(Math.floor(x0+(x+(xx+.5)/3)*bw/NW),0,w-1),sy=clamp(Math.floor(y0+(y+(yy+.5)/3)*bh/NH),0,h-1);sum+=data[sy*w+sx];}out[y*NW+x]=sum/9;}return {data:out,aspect:bw/bh};}
function templateFromMask(mask,w,h,char){let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mask[y*w+x]){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}if(x1<0)return null;return {...normalize(mask,w,h,{x0,y0,x1,y1}),char};}
function templates(makeCanvas){const c=makeCanvas();c.width=64;c.height=64;const g=c.getContext('2d',{willReadFrequently:true}),out=[],seen=new Set();for(const f of ['Arial','Roboto','system-ui','sans-serif'])for(const weight of [400,600])for(const size of [9,10,11,12,14,15,16,18,19,20,22,24,28,30])for(const char of alphabet){g.clearRect(0,0,64,64);g.font=weight+' '+size+'px '+f;g.textBaseline='top';g.fillStyle='black';g.fillText(char,8,5);const d=g.getImageData(0,0,64,64).data;for(const threshold of [90,145,165,200]){const mask=new Uint8Array(4096);for(let i=0;i<mask.length;i++)mask[i]=d[i*4+3]>=threshold?1:0;const t=templateFromMask(mask,64,64,char);if(t){const key=char+'|'+t.aspect.toFixed(3)+'|'+Array.from(t.data,v=>Math.round(v*9)).join('');if(!seen.has(key)){seen.add(key);out.push(t);}}}}return out;}
function classify(shape,refs,allowed){const scores=new Map();for(const t of refs){if(allowed&&!allowed.includes(t.char))continue;const aspect=Math.abs(Math.log(shape.aspect/t.aspect));if(aspect>1.05)continue;let error=0;for(let i=0;i<shape.data.length;i++)error+=Math.abs(shape.data[i]-t.data[i]);const cost=error/shape.data.length+.12*aspect;const old=scores.get(t.char);if(old===undefined||cost<old)scores.set(t.char,cost);}const sorted=[...scores].sort((a,b)=>a[1]-b[1]);return sorted.length?{char:sorted[0][0],error:sorted[0][1],margin:(sorted.find(t=>t[0]!==sorted[0][0]&&!(['.',','].includes(t[0])&&['.',','].includes(sorted[0][0])))?.[1]??1)-sorted[0][1]}:null;}
function components(mask,w,h){const seen=new Uint8Array(w*h),queue=new Int32Array(w*h),all=[];for(let i=0;i<mask.length;i++){if(!mask[i]||seen[i])continue;let first=0,last=0,x0=w,x1=-1,y0=h,y1=-1;queue[last++]=i;seen[i]=1;while(first<last){const j=queue[first++],x=j%w,y=Math.floor(j/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++){const k=yy*w+xx;if(mask[k]&&!seen[k]){seen[k]=1;queue[last++]=k;}}}const bw=x1-x0+1,bh=y1-y0+1;if(bw<=40&&bh<=40&&last>=1&&last<=900&&!(bw>5*bh||bh>12*bw))all.push({x0,x1,y0,y1,bw,bh,n:last});else for(let j=0;j<last;j++)mask[queue[j]]=0;}return all;}
function readBox(im,box,sign,refs){
 const x0=clamp(Math.floor(box.x0),0,im.width-1),x1=clamp(Math.ceil(box.x1),x0+1,im.width),y0=clamp(Math.floor(box.y0),0,im.height-1),y1=clamp(Math.ceil(box.y1),y0+1,im.height),w=x1-x0,h=y1-y0;if(w<8||h<5)return [];
 const results=[];
 for(const threshold of sign===-1?[85,125,165]:[175,215,240]){
  const mask=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=im.data[(y+y0)*im.width+x+x0];mask[y*w+x]=sign<0?v<=threshold:v>=threshold;}
  const parts=components(mask,w,h),used=new Set(),cache=new Map();if(parts.length>90)continue;
  for(const anchor of parts){if(anchor.bh<5||anchor.bh>32)continue;const H=anchor.bh,baseline=anchor.y1,key=Math.round(baseline/2)+':'+Math.round(H/3);if(used.has(key))continue;used.add(key);
   const row=parts.filter(p=>Math.abs(p.y1-baseline)<=Math.max(2,H*.22)&&p.bh<=H*1.6&&p.bh>=1).sort((a,b)=>a.x0-b.x0);
   const groups=[];let group=[];for(const p of row){if(group.length&&p.x0-group.at(-1).x1>Math.max(6,H*1.1)){groups.push(group);group=[];}group.push(p);}if(group.length)groups.push(group);
   for(const group of groups){if(group.length<2||group.length>12)continue;
    const boxes=group.map(p=>{const q={...p};for(const dot of parts)if(dot!==p&&dot.bh<=Math.max(2,H*.28)&&dot.y1<p.y0&&p.y0-dot.y1<=H*.55&&dot.x0<=p.x1+1&&dot.x1>=p.x0-1){q.x0=Math.min(q.x0,dot.x0);q.x1=Math.max(q.x1,dot.x1);q.y0=Math.min(q.y0,dot.y0);}return q;});
    for(let split=Math.max(1,boxes.length-3);split<boxes.length;split++){
     const suffix=boxes.slice(split),u={x0:suffix[0].x0,x1:suffix.at(-1).x1,y0:Math.min(...suffix.map(p=>p.y0)),y1:Math.max(...suffix.map(p=>p.y1))},uk=[u.x0,u.x1,u.y0,u.y1,'unit'].join(':');let unit=cache.get(uk);if(!cache.has(uk)){unit=classify(normalize(mask,w,h,u),refs,['m','km','ft','mi']);cache.set(uk,unit);}if(!unit||unit.error>.30||unit.margin<.012)continue;
     const chars=[];for(const q of boxes.slice(0,split)){const key=[q.x0,q.x1,q.y0,q.y1,'digit'].join(':');let cl=cache.get(key);if(!cache.has(key)){cl=classify(normalize(mask,w,h,q),refs,[...'0123456789.,']);cache.set(key,cl);}if(!cl||cl.error>.34){chars.length=0;break;}if(q.bh<H*.48&&!['.',','].includes(cl.char)){chars.length=0;break;}chars.push(cl);}
     if(!chars.length)continue;const parsed=parseLabel(chars.map(c=>c.char).join('')+unit.char);if(!parsed)continue;
     const boundary=boxes[split].x0-boxes[split-1].x1,spacePenalty=boundary<Math.max(2,H*.23)?.045:0;const cost=(chars.reduce((a,c)=>a+c.error,0)+unit.error)/(chars.length+1)+spacePenalty,margin=Math.min(unit.margin,...chars.map(c=>c.margin));if(cost>.23||margin<.003)continue;
     const left=group[0].x0+x0,right=group.at(-1).x1+x0,top=Math.min(...boxes.map(p=>p.y0))+y0,bottom=Math.max(...boxes.map(p=>p.y1))+y0;
     results.push({...parsed,cost,margin,box:{x0:left,x1:right,y0:top,y1:bottom}});
    }
   }
  }
 }
 results.sort((a,b)=>a.cost-b.cost);return results.filter((r,i)=>!results.slice(0,i).some(q=>q.text===r.text&&Math.abs(q.box.x0-r.box.x0)<4&&Math.abs(q.box.y0-r.box.y0)<4)).slice(0,8);
}
function recognizeDual(im,b,refs){
 const len=b.b.x-b.a.x,y=b.a.y,right=b.b.x,depth=Math.min(75,Math.max(26,len*.48));
 // The two labels are right-aligned next to the shared right end. Exclude
 // the vertical starts from OCR so a tick does not become an extra digit.
 const x0=Math.max(b.inner.x+5,right-Math.max(38,len*.68)),x1=right+Math.max(6,Math.min(14,len*.08));
 const sides=[
  {side:'lower',a:b.a,box:{x0,x1,y0:y+3,y1:y+depth}},
  {side:'upper',a:b.inner,box:{x0,x1,y0:y-depth,y1:y-3}}
 ];
 const results=sides.map(side=>{
  const labels=readBox(im,side.box,b.sign,refs).filter(l=>Math.abs(l.box.x1-right)<=Math.max(12,len*.20)).map(l=>({...l,rank:l.cost+Math.abs(l.box.x1-right)*.002+Math.min(Math.abs(l.box.y1-y),Math.abs(l.box.y0-y))*.002})).sort((a,b)=>a.rank-b.rank);
  const best=labels[0],ambiguous=!!best&&labels.some(l=>l.text!==best.text&&l.rank-best.rank<.045);
  return {...b,a:side.a,side:side.side,label:best&&!ambiguous?best:null,ambiguous,alternatives:labels.slice(0,3),score:b.score+(best&&!ambiguous?35:0)};
 });
 const [lower,upper]=results;
 if(lower.label&&upper.label){
  const one=lower.label.meters/(lower.b.x-lower.a.x),two=upper.label.meters/(upper.b.x-upper.a.x),difference=Math.abs(one-two)/Math.max(one,two),tolerance=Math.max(.035,4/Math.min(lower.b.x-lower.a.x,upper.b.x-upper.a.x));
  if(difference<=tolerance){
   for(const c of results){c.dualAgreement=difference;c.score+=65+(['m','km'].includes(c.label.unit)?12:0);}
  }else{
   // Keep the measurements separate if not consistent. Neither is silently
   // preferred; let the user inspect the respective source length and label.
   for(const c of results){c.dualMismatch=true;c.ambiguous=true;c.label=null;c.score-=20;}
  }
 }
 return results;
}
function recognize(im,bars,refs){
 if(!refs?.length)return bars;return bars.slice(0,10).flatMap(b=>{if(b.dual)return recognizeDual(im,b,refs);const len=b.b.x-b.a.x,pad=Math.min(70,Math.max(20,len*.35)),height=Math.min(55,Math.max(22,len*.42)),x0=b.a.x-pad,x1=b.b.x+pad,y=b.a.y;let labels=[];
  for(const box of [{x0,x1,y0:y-height,y1:y-2},{x0,x1,y0:y+3,y1:y+height},{x0:b.a.x-height*2,x1:b.a.x-2,y0:y-height*.6,y1:y+height*.6},{x0:b.b.x+2,x1:b.b.x+height*2,y0:y-height*.6,y1:y+height*.6}])labels.push(...readBox(im,box,b.sign,refs));
  // Distance and horizontal overlap favor the label closest to the bar.
  labels=labels.map(l=>({...l,rank:l.cost+Math.min(Math.abs(l.box.y1-y),Math.abs(l.box.y0-y))*.002+((l.box.x1<b.a.x||l.box.x0>b.b.x)? .08:0)})).sort((a,b)=>a.rank-b.rank);
  const best=labels[0],ambiguous=!!best&&labels.some(l=>l.text!==best.text&&l.rank-best.rank<.055);
  return {...b,label:best&&!ambiguous?best:null,ambiguous,alternatives:labels.slice(0,3),score:b.score+(best&&!ambiguous?35:0)};
 }).sort((a,b)=>b.score-a.score);
}
function validateEvidence(s){const e=s.scaleEvidence;if(e==null)return;if(!e||!['ocr','manual'].includes(e.labelMethod)||!['auto','manual'].includes(e.barMethod)||!Number.isInteger(e.sourceWidth)||!Number.isInteger(e.sourceHeight)||e.sourceWidth<1||e.sourceHeight<1||e.sourceWidth>3600||e.sourceHeight>3600||!parseLabel(e.value+' '+e.unit)||!e.a||!e.b||[e.a,e.b].some(p=>![p.x,p.y].every(Number.isFinite)||p.x<0||p.y<0||p.x>e.sourceWidth||p.y>e.sourceHeight))throw Error('Ungültiger Maßstabsnachweis.');const r=calibration(e.a,e.b,parseLabel(e.value+' '+e.unit).meters,s.w/e.sourceWidth,s.h/e.sourceHeight);if(!Number.isFinite(s.metersPerPixel)||Math.abs(r.metersPerPixel-s.metersPerPixel)>Math.max(1e-10,s.metersPerPixel*1e-9))throw Error('Maßstabsnachweis stimmt nicht mit dem Projektmaßstab überein.');}
root.UnfallScaleScan={validateEvidence,gray,parseLabel,calibration,findBars,findDualBars,templateFromMask,templates,readBox,recognize};if(typeof module!=='undefined')module.exports=root.UnfallScaleScan;
})(typeof window!=='undefined'?window:globalThis);
