/* Camera projection in map pixels; no changes to recorded trajectories. */
(function(root){'use strict';
const rad=Math.PI/180;
const heights={car:1.5,wagon_black:1.5,suv:1.8,van:2.4,truck:3.5,semi:3.8,bus:3.2,tractor:2.8,tractor_jd6m155:2.9,trailer:2.4,motorcycle:1.5,bicycle:1.7,pedestrian:1.75,scooter:1.7,tram:3.4,emergency:2.7};
function scale(scene,v){return Number.isFinite(scene.metersPerPixel)&&scene.metersPerPixel>0?scene.metersPerPixel:(v.lengthMeters>0?v.lengthMeters:({tractor:4.5,tractor_jd6m155:4.5,truck:8,semi:16,bus:12,bicycle:1.8,pedestrian:.6}[v.type]||4.8))/v.l}
function camera(scene,v,pose,width,height,settings={}){
 const mpp=scale(scene,v),a=pose.a*rad,look=(settings.look||0)*rad,heading=a+look;
 // Left-hand drive seat, slightly ahead of vehicle centre.
 const x=pose.x+Math.cos(a)*v.l*.12+Math.sin(a)*v.w*.25,y=pose.y+Math.sin(a)*v.l*.12-Math.cos(a)*v.w*.25;
 return {x,y,a:heading,mpp,z:(settings.eye||1.2)/mpp,fx:Math.cos(heading),fy:Math.sin(heading),rx:-Math.sin(heading),ry:Math.cos(heading),f:width/(2*Math.tan((settings.fov||85)*rad/2)),cx:width/2,cy:height*.43,near:.15/mpp,far:250/mpp,width,height};
}
function view(c,p){const x=p.x-c.x,y=p.y-c.y;return {x:x*c.rx+y*c.ry,y:(p.z||0)-c.z,d:x*c.fx+y*c.fy}}
function projectView(c,p){return {x:c.cx+c.f*p.x/p.d,y:c.cy-c.f*p.y/p.d,d:p.d}}
function project(c,p){const q=view(c,p);return q.d<c.near||q.d>c.far?null:projectView(c,q)}
function clip(c,points){let out=points.map(p=>view(c,p));for(const [bound,keep]of [[c.near,d=>d>=c.near],[c.far,d=>d<=c.far]]){const input=out;out=[];if(!input.length)break;for(let i=0;i<input.length;i++){const a=input[i],b=input[(i+1)%input.length],ia=keep(a.d),ib=keep(b.d);if(ia)out.push(a);if(ia!==ib){const t=(bound-a.d)/(b.d-a.d);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,d:bound})}}}return out.map(p=>projectView(c,p))}
function body(c,v,p){const a=p.a*rad,co=Math.cos(a),si=Math.sin(a),h=(heights[v.type]||1.7)/c.mpp;let vertices=[];for(const z of [0,h])for(const [x,y]of [[-v.l/2,-v.w/2],[v.l/2,-v.w/2],[v.l/2,v.w/2],[-v.l/2,v.w/2]])vertices.push({x:p.x+x*co-y*si,y:p.y+x*si+y*co,z});return {vertices,faces:[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]],height:h}}
function parts(c,v,p){
 const h=heights[v.type]||1.7,m=c.mpp,tractor=['tractor','tractor_jd6m155'].includes(v.type),car=['car','wagon_black','suv','van','emergency'].includes(v.type),out=[];
 const box=(x,y,l,w,z,top,color)=>{const a=p.a*rad,co=Math.cos(a),si=Math.sin(a),vertices=[];for(const height of [z/m,top/m])for(const [u,q]of [[x-l/2,y-w/2],[x+l/2,y-w/2],[x+l/2,y+w/2],[x-l/2,y+w/2]])vertices.push({x:p.x+u*co-q*si,y:p.y+u*si+q*co,z:height});out.push({vertices,faces:[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]],color})};
 if(tractor){box(0,0,v.l*.9,v.w*.6,.5,1.25,v.color);box(v.l*.22,0,v.l*.5,v.w*.55,1.1,1.65,v.color);box(-v.l*.2,0,v.l*.35,v.w*.65,1.3,h,'#a0c5d0');box(-v.l*.2,0,v.l*.41,v.w*.7,h-.12,h+.05,v.color)}
 else if(car){box(0,0,v.l,v.w,.3,h*.57,v.color);box(-v.l*.07,0,v.l*.52,v.w*.82,h*.57,h*.93,'#93b8c5');box(-v.l*.09,0,v.l*.38,v.w*.84,h*.91,h,v.color)}
 else{const b=body(c,v,p);out.push({...b,color:v.color})}
 if(car||tractor){for(const x of [-v.l*.3,v.l*.31])for(const y of [-v.w*.46,v.w*.46]){const tire=tractor?(x<0?1.55:.95):.62;box(x,y,Math.min(v.l*.25,tire/m),v.w*.18,.04,tire,'#202629')}}return out;
}
// Schematic lamp faces on the visible front or rear of the 3D model.
function lampFaces(c,v,q,t){
 if(typeof UnfallTraffic==='undefined')return [];
 const {lamps}=UnfallTraffic.lampGeometry(v,t),a=q.a*rad,co=Math.cos(a),si=Math.sin(a),h=(heights[v.type]||1.7)/c.mpp,faces=[];
 for(const lamp of lamps){
  const front=lamp.end>0,x=lamp.end*v.l*.501,y=lamp.y,z=h*(front?.40:.36),r=Math.max(v.w*.03,lamp.r),dz=Math.min(h*.10,r);
  const local=(u,zz)=>({x:q.x+x*co-u*si,y:q.y+x*si+u*co,z:zz});
  const center=local(y,z);
  if(lamp.end*((c.x-center.x)*co+(c.y-center.y)*si)<=0)continue;
  const verts=[local(y-r,z-dz),local(y+r,z-dz),local(y+r,z+dz),local(y-r,z+dz)],points=clip(c,verts);
  if(points.length>=3)faces.push({points,d:verts.reduce((sum,p)=>sum+view(c,p).d,0)/4,color:lamp.color,shade:0,curved:true,lamp:true});
 }
 return faces;
}
function draw(g,scene,model,vehicle,t,settings={},mapImage=null,ground=null){
 const W=g.canvas.width,H=g.canvas.height,p=model.pose(vehicle,t),c=camera(scene,vehicle,p,W,H,settings);
 const sky=g.createLinearGradient(0,0,0,H*.5);sky.addColorStop(0,'#8aaec4');sky.addColorStop(1,'#e5eef0');g.fillStyle=sky;g.fillRect(0,0,W,H);g.fillStyle='#8c9d87';g.fillRect(0,c.cy,W,H-c.cy);
 if(mapImage&&ground){const size=ground.width,span=c.far*3,k=size/span,cx=size/2,cy=size*.8,gg=ground.getContext('2d');gg.setTransform(1,0,0,1,0,0);gg.fillStyle='#8c9d87';gg.fillRect(0,0,size,size);gg.setTransform(k*c.rx,-k*c.fx,k*c.ry,-k*c.fy,cx-k*(c.x*c.rx+c.y*c.ry),cy+k*(c.x*c.fx+c.y*c.fy));gg.drawImage(mapImage,0,0,scene.w,scene.h);gg.setTransform(1,0,0,1,0,0);
  const step=Math.max(2,Math.ceil(H/250));for(let y=Math.ceil(c.cy)+1;y<H;y+=step){const d=c.f*c.z/(y-c.cy),bottom=c.f*c.z/(y+step-c.cy);if(d>c.far||d<c.near)continue;const half=W*d/(2*c.f);g.drawImage(ground,cx-half*k,cy-d*k,half*2*k,Math.max(.1,(d-bottom)*k),0,y,W,step+1)}
 }
 // Grid gives a ground reference when no map has been loaded.
 if(!mapImage){g.strokeStyle='#6d816d';g.lineWidth=1;for(let m=5;m<=200;m+=5){const d=m/c.mpp,y=c.cy+c.f*c.z/d;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}}
 const faces=[],labels=[];
 const hasBuildings=typeof UnfallBuildings!=='undefined'&&UnfallBuildings.visible(scene);
 if(hasBuildings)for(const b of scene.buildings||[])for(const surface of b.surfaces){if(surface.kind==='ground')continue;const rings=surface.rings.map(r=>clip(c,r.map(p=>({...p,z:p.z/c.mpp})))).filter(r=>r.length>=3);if(!rings.length)continue;const verts=surface.rings[0];faces.push({points:rings[0],rings,d:verts.reduce((sum,p)=>sum+view(c,{...p,z:p.z/c.mpp}).d,0)/verts.length,color:surface.kind==='roof'?'#a2604d':'#d4c4ad',shade:surface.kind==='roof'?.05:.18,building:true})}

 for(const v of scene.vehicles){if(v.id===vehicle.id)continue;const q=model.pose(v,t),before=model.pose(v,Math.max(0,t-.025)),after=model.pose(v,Math.min(scene.duration||10,t+.025)),actor=typeof UnfallDriverActors!=='undefined'?UnfallDriverActors.create(v,q,c.mpp,t,Math.hypot(after.x-before.x,after.y-before.y)>1e-5):null,b=actor||body(c,v,q),center=view(c,{...q,z:b.height*.6});
  for(const piece of (actor?actor.pieces:parts(c,v,q)))for(let i=0;i<piece.faces.length;i++){const verts=piece.faces[i].map(j=>piece.vertices[j]),points=clip(c,verts);if(points.length<3)continue;const u=verts[0],a=verts[1],b=verts[2],nx=(a.y-u.y)*(b.z-u.z)-(a.z-u.z)*(b.y-u.y),ny=(a.z-u.z)*(b.x-u.x)-(a.x-u.x)*(b.z-u.z),nz=(a.x-u.x)*(b.y-u.y)-(a.y-u.y)*(b.x-u.x),norm=Math.hypot(nx,ny,nz);if(piece.curved&&norm<1e-10)continue;if(piece.curved&&nx*(c.x-u.x)+ny*(c.y-u.y)+nz*(c.z-u.z)<=0)continue;const light=norm?Math.max(0,(nx*-.3+ny*-.4+nz*.866)/norm):1;faces.push({points,d:verts.reduce((s,p)=>s+view(c,p).d,0)/verts.length,color:piece.color||'#456b69',curved:piece.curved,shade:piece.curved?.35*(1-light):[.16,.30,.05,.23,0][i]})}
  if(scene.layers?.vehicleLights!==false&&!actor)faces.push(...lampFaces(c,v,q,t));
  const anchor=project(c,{x:q.x,y:q.y,z:b.height+.25/c.mpp});if(anchor&&center.d>c.near&&anchor.x>-100&&anchor.x<W+100&&(!hasBuildings||!UnfallBuildings.occluded(scene,{x:c.x,y:c.y,z:c.z*c.mpp},{x:q.x,y:q.y,z:(b.height+.25/c.mpp)*c.mpp})))labels.push({v,p:anchor,d:center.d});
 }
 faces.sort((a,b)=>b.d-a.d);for(const f of faces){g.beginPath();for(const ring of f.rings||[f.points]){ring.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath()}g.fillStyle=f.color;g.fill('evenodd');g.fillStyle=`rgba(0,0,0,${f.shade})`;g.fill('evenodd');if(!f.curved){g.strokeStyle='#24383f';g.lineWidth=1;g.stroke()}}
 labels.sort((a,b)=>b.d-a.d);g.font=Math.max(12,Math.round(W/55))+'px system-ui';g.textAlign='center';for(const l of labels){const text=(l.v.label||'Fahrzeug')+' · '+(l.d*c.mpp).toFixed(1)+' m';g.lineWidth=4;g.strokeStyle='#ffffffdd';g.strokeText(text,l.p.x,l.p.y);g.fillStyle='#152e39';g.fillText(text,l.p.x,l.p.y)}
 // Dashboard is a schematic frame, not a vehicle-specific interior.
 g.fillStyle='#182b34';g.beginPath();g.moveTo(0,H);g.lineTo(0,H*.985);g.quadraticCurveTo(W*.5,H*.96,W,H*.985);g.lineTo(W,H);g.closePath();g.fill();g.fillStyle='#fff';g.font=Math.max(13,Math.round(W/55))+'px system-ui';g.textAlign='left';g.fillText('SCHEMATISCHE FAHRERANSICHT · '+t.toFixed(2)+' s',16,28);if((hasBuildings&&scene.buildings?.length)||(typeof UnfallBuildings!=='undefined'&&scene.layers?.orthophoto&&scene.buildingOrthophoto)){g.font='11px system-ui';g.strokeStyle='white';g.lineWidth=3;g.strokeText(UnfallBuildings.credit,16,H-18);g.fillStyle='#183541';g.fillText(UnfallBuildings.credit,16,H-18)}return c;
}
root.UnfallDriver={scale,camera,view,project,clip,body,lampFaces,draw};if(typeof module!=='undefined')module.exports=root.UnfallDriver;
})(typeof window!=='undefined'?window:globalThis);
