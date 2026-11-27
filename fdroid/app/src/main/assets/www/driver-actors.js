/* Procedural spatial figures, dimensions in map pixels, heights in metres. */
(function(root){'use strict';
const heights={stroller:1.05,pedestrian:1.75,child:1.15,deer:1.1,stag:1.65,boar:.85,fox:.65,hare:.5,badger:.38,dog:.75,cat:.4,horse:1.95,cattle:1.7,sheep:.95,goose:.9,duck:.43};
function create(v,p,mpp,t=0,moving=false){if(!Object.hasOwn(heights,v.type))return null;const pieces=[],L=v.l,W=v.w,H=heights[v.type]/mpp,color=v.color||'#93775a',a=p.a*Math.PI/180,co=Math.cos(a),si=Math.sin(a),step=moving?Math.sin(t*Math.PI*4):0;
 const world=q=>({x:p.x+q.x*co-q.y*si,y:p.y+q.x*si+q.y*co,z:q.z});
 function mesh(vertices,faces,col,center){for(const f of faces){const u=vertices[f[0]],b=vertices[f[1]],c=vertices[f[2]],nx=(b.y-u.y)*(c.z-u.z)-(b.z-u.z)*(c.y-u.y),ny=(b.z-u.z)*(c.x-u.x)-(b.x-u.x)*(c.z-u.z),nz=(b.x-u.x)*(c.y-u.y)-(b.y-u.y)*(c.x-u.x);if(nx*(u.x-center.x)+ny*(u.y-center.y)+nz*(u.z-center.z)<0)f.reverse()}pieces.push({vertices:vertices.map(world),faces,color:col,curved:true})}
 function oval(x,y,z,rx,ry,rz,col){const vertices=[],faces=[],n=12,r=8;for(let i=0;i<=r;i++){const phi=Math.PI*i/r;for(let j=0;j<n;j++){const th=2*Math.PI*j/n;vertices.push({x:x+rx*Math.sin(phi)*Math.cos(th),y:y+ry*Math.sin(phi)*Math.sin(th),z:z+rz*Math.cos(phi)})}}for(let i=0;i<r;i++)for(let j=0;j<n;j++)faces.push([i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j]);mesh(vertices,faces,col,{x,y,z})}
 function limb(a,b,r,col){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);if(len<1e-8)return;const d=[dx/len,dy/len,dz/len],ref=Math.abs(d[2])<.9?[0,0,1]:[0,1,0];let u=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]],ul=Math.hypot(...u);u=u.map(v=>v/ul);const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],vertices=[],faces=[],n=10;for(const end of [a,b])for(let j=0;j<n;j++){const th=j*2*Math.PI/n;vertices.push({x:end[0]+r*(u[0]*Math.cos(th)+v[0]*Math.sin(th)),y:end[1]+r*(u[1]*Math.cos(th)+v[1]*Math.sin(th)),z:end[2]+r*(u[2]*Math.cos(th)+v[2]*Math.sin(th))})}for(let j=0;j<n;j++)faces.push([j,(j+1)%n,(j+1)%n+n,j+n]);faces.push(Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>i+n));mesh(vertices,faces,col,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:(a[2]+b[2])/2})}
 const eye=(x,y,z,r)=>oval(x,y,z,r,r,r,'#11171a');
 if(['duck','goose'].includes(v.type)){
  const goose=v.type==='goose',feather=goose?'#eeeee5':'#806447',neck=goose?'#f3f2e9':'#315b44',orange='#e99222';
  oval(-L*.1,0,H*.4,L*.32,W*.44,H*.24,feather);oval(-L*.37,0,H*.49,L*.13,W*.29,H*.09,goose?'#dcdcd3':'#4b4233');
  for(const side of [-1,1]){oval(-L*.13,side*W*.36,H*.46,L*.22,W*.1,H*.12,goose?'#d3d5cc':'#64513d');const swing=step*side*L*.07;limb([-L*.08,side*W*.22,H*.26],[-L*.1+swing,side*W*.22,H*.045],W*.035,orange);oval(-L*.05+swing,side*W*.22,H*.035,L*.10,W*.15,H*.025,orange)}
  const headZ=goose?H*.88:H*.70;limb([L*.13,0,H*.48],[L*.23,0,headZ],W*.12,neck);oval(L*.25,0,headZ,L*.115,W*.24,H*.105,neck);oval(L*.415,0,headZ-H*.025,L*.105,W*.17,H*.035,orange);for(const side of [-1,1])eye(L*.29,side*W*.215,headZ+H*.035,W*.026);
 }else if(['pedestrian','child'].includes(v.type)){
  oval(0,0,H*.63,L*.27,W*.36,H*.23,color);oval(0,0,H*.90,L*.20,W*.24,H*.10,'#d6aa83');for(const side of [-1,1]){const swing=step*side*L*.25;limb([0,side*W*.16,H*.45],[swing,side*W*.17,H*.09],W*.12,'#34485b');oval(swing+L*.06,side*W*.17,H*.06,L*.20,W*.14,H*.045,'#272b30');limb([0,side*W*.35,H*.76],[-swing,side*W*.42,H*.44],W*.085,color);oval(-swing,side*W*.42,H*.43,L*.07,W*.08,H*.04,'#d6aa83')}oval(L*.19,0,H*.9,L*.06,W*.07,H*.025,'#d6aa83');
 }else if(v.type==='stroller'){
  oval(0,0,H*.42,L*.4,W*.45,H*.18,color);oval(L*.1,0,H*.67,L*.27,W*.48,H*.28,color);for(const x of [-L*.33,L*.33])for(const y of [-W*.44,W*.44])oval(x,y,H*.12,L*.10,W*.075,H*.12,'#232a30');for(const y of [-W*.35,W*.35]){limb([-L*.38,y,H*.25],[-L*.42,y,H*.95],W*.035,'#647580')}limb([-L*.42,-W*.35,H*.95],[-L*.42,W*.35,H*.95],W*.04,'#303e45');
 }else{
  const long=['horse','cattle','deer','stag'].includes(v.type),low=['boar','badger'].includes(v.type),z=long?.61:low?.47:.5;oval(-L*.08,0,H*z,L*.30,W*.42,H*(low?.28:.23),color);
  for(const x of [-L*.26,L*.18])for(const side of [-1,1]){const swing=step*side*(x<0?-1:1)*L*.07;limb([x,side*W*.27,H*(z-.1)],[x+swing,side*W*.28,H*.06],W*(long?.065:.09),color);oval(x+swing+L*.025,side*W*.28,H*.045,L*.065,W*.09,H*.045,'#39342d')}
  const headZ=long?H*.82:low?H*.50:H*.68;limb([L*.12,0,H*z],[L*.26,0,headZ],W*.17,color);oval(L*.30,0,headZ,L*.16,W*.25,H*.15,color);oval(L*.44,0,headZ-H*.04,L*.08,W*.18,H*.065,v.type==='boar'?'#8b6a59':color);for(const side of [-1,1]){eye(L*.35,side*W*.23,headZ+H*.04,W*.025);oval(L*.23,side*W*.19,headZ+H*.17,L*.045,W*.075,H*(v.type==='hare'?.23:.10),color)}
  limb([-L*.32,0,H*z],[-L*.48,step*W*.12,H*(v.type==='cat'?.85:z-.06)],W*(v.type==='fox'?.12:.05),color);
  if(v.type==='stag')for(const side of [-1,1]){const y=side*W*.14;limb([L*.24,y,H*.94],[L*.18,side*W*.36,H*1.2],W*.028,'#756046');for(const f of [.35,.65])limb([L*.24-L*.06*f,y+(side*W*.36-y)*f,H*(.94+.26*f)],[L*.32,side*W*.38,H*(1+.25*f)],W*.018,'#756046')}
  if(v.type==='sheep')for(const x of [-.22,0,.2])oval(L*x,0,H*.69,L*.15,W*.45,H*.22,'#e6e1d2');if(v.type==='badger'){oval(L*.28,0,headZ+H*.09,L*.14,W*.11,H*.065,'#e7e6db')}
 }
 return {pieces,height:H};
}
root.UnfallDriverActors={create,heights};if(typeof module!=='undefined')module.exports=root.UnfallDriverActors;
})(typeof window!=='undefined'?window:globalThis);
