/* Schematic overhead actors. Dimensions/masses are editable illustration defaults. */
(function(root){'use strict';
const catalog={stroller:['Kinderwagen',1.1,.65,20,'#665b91'],pedestrian:['Fußgänger',.65,.6,80,'#367b98'],child:['Kind',.5,.45,30,'#d19d22'],deer:['Reh',1.25,.5,35,'#9a6137'],stag:['Hirsch',2,.7,180,'#815334'],boar:['Wildschwein',1.5,.65,100,'#51483e'],fox:['Fuchs',1.2,.35,8,'#c97427'],hare:['Hase',.65,.3,4,'#93775a'],badger:['Dachs',.85,.4,12,'#68675e'],dog:['Hund',1,.4,25,'#ad7e49'],cat:['Katze',.7,.25,4,'#606770'],horse:['Pferd',2.5,.85,550,'#885938'],cattle:['Rind',2.7,1,700,'#d2c6b3'],sheep:['Schaf',1.3,.6,70,'#d8d1bd'],goose:['Gans',.9,.45,5,'#e1e1d8'],duck:['Ente',.6,.3,2,'#756347']};
function isActor(v){return Object.hasOwn(catalog,v.type)}
function gait(type,t,moving){if(!moving||type==='stroller')return 0;return Math.sin(t*Math.PI*2*(['pedestrian','child'].includes(type)?1.6:['hare','deer','stag'].includes(type)?2.2:1.8))}
function draw(g,v,p,t=0,moving=false,impact=false){const data=catalog[v.type];if(!data)return;const l=v.l,w=v.w,s=gait(v.type,t,moving);g.save();g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.lineWidth=Math.max(.6,w*.035);g.strokeStyle='#29302b';g.lineCap='round';
 const oval=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();g.stroke()};const line=(x1,y1,x2,y2,color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle='#29302b';g.lineWidth=Math.max(.6,w*.035)};
 const color=v.color||data[4];
 if(v.type==='stroller'){
  // Front faces +X; closed canopy, four wheels and rear push handle.
  for(const x of [-.3,.3])for(const y of [-.42,.42]){g.fillStyle='#263239';g.beginPath();g.roundRect(x*l-l*.09,y*w-w*.075,l*.18,w*.15,w*.04);g.fill();g.stroke()}
  line(-l*.33,-w*.3,l*.31,-w*.3,'#a5b1b7',w*.065);line(-l*.33,w*.3,l*.31,w*.3,'#a5b1b7',w*.065);
  g.fillStyle=color;g.beginPath();g.roundRect(-l*.3,-w*.34,l*.64,w*.68,w*.16);g.fill();g.stroke();
  g.fillStyle='#dce1e1';g.beginPath();g.roundRect(-l*.23,-w*.26,l*.49,w*.52,w*.11);g.fill();g.stroke();
  g.fillStyle=color;g.beginPath();g.roundRect(-l*.29,-w*.33,l*.32,w*.66,w*.13);g.fill();g.stroke();
  line(-l*.12,-w*.29,-l*.12,w*.29,'#a7a0c0',w*.025);
  line(-l*.27,-w*.27,-l*.45,-w*.3,'#72818a',w*.045);line(-l*.27,w*.27,-l*.45,w*.3,'#72818a',w*.045);line(-l*.45,-w*.3,-l*.45,w*.3,'#263239',w*.08);
  line(l*.28,-w*.15,l*.39,-w*.15,'#72818a',w*.04);line(l*.28,w*.15,l*.39,w*.15,'#72818a',w*.04);line(l*.39,-w*.15,l*.39,w*.15,'#263239',w*.04);
 }else if(['pedestrian','child'].includes(v.type)){
  for(const side of [-1,1]){oval(-l*.23+s*side*l*.14,side*w*.19,l*.15,w*.1,'#283942');line(-l*.1-s*side*l*.17,side*w*.3,l*.12-s*side*l*.16,side*w*.43,color,w*.13);oval(l*.12-s*side*l*.16,side*w*.43,l*.07,w*.07,'#dcb08a')}
  oval(-l*.03,0,l*.24,w*.32,color);oval(l*.22,0,l*.19,w*.21,'#e0b68f');oval(l*.18,0,l*.12,w*.17,'#55443c');oval(l*.41,0,l*.05,w*.055,'#dcb08a');
 }else if(['goose','duck'].includes(v.type)){
  line(-l*.1,0,-l*.27-s*l*.1,w*.3,'#cc7c25',w*.08);line(-l*.1,0,-l*.27+s*l*.1,-w*.3,'#cc7c25',w*.08);oval(-l*.13,0,l*.32,w*.42,color);oval(l*.2,0,l*.15,w*.16,v.type==='duck'?'#365a43':color);oval(l*.42,0,l*.1,w*.1,'#d98e26');
 }else{
  const hoof=['deer','stag','horse','cattle','sheep'].includes(v.type);for(const front of [-1,1])for(const side of [-1,1]){const stride=s*front*side*l*.1;line(front*l*.21,side*w*.19,front*l*.23+stride,side*w*.43,color,w*.13);oval(front*l*.23+stride,side*w*.43,l*.065,w*.07,hoof?'#302d29':'#40382f')}
  if(['fox','dog','cat'].includes(v.type))line(-l*.22,0,-l*.46,-s*w*.15,color,v.type==='fox'?w*.2:w*.08);
  oval(-l*.06,0,l*.31,w*.36,color);if(v.type==='cattle'){oval(-l*.13,w*.14,l*.13,w*.16,'#403b34');oval(l*.04,-w*.16,l*.1,w*.14,'#403b34')}
  oval(l*.25,0,l*.19,w*.23,color);oval(l*.44,0,l*.06,w*.1,v.type==='boar'?'#9d8470':'#36322d');
  for(const side of [-1,1]){if(v.type==='hare')oval(l*.1,side*w*.26,l*.18,w*.075,color);else oval(l*.2,side*w*.27,l*.065,w*.1,color)}
  if(v.type==='stag'){for(const side of [-1,1]){line(l*.18,side*w*.15,-l*.01,side*w*.47,'#d3b385',w*.055);line(l*.1,side*w*.31,l*.19,side*w*.45,'#d3b385',w*.04)}}
  if(v.type==='badger'){line(l*.15,-w*.09,l*.39,-w*.09,'#ddd7c7',w*.08);line(l*.15,w*.09,l*.39,w*.09,'#ddd7c7',w*.08)}
 }
 if(impact){g.strokeStyle='#ed9e19';g.lineWidth=Math.max(1,w*.08);g.beginPath();g.ellipse(0,0,l*.58,w*.65,0,0,Math.PI*2);g.stroke()}
 g.restore();
}
root.UnfallActors={catalog,isActor,gait,draw};if(typeof module!=='undefined')module.exports=root.UnfallActors;
})(typeof window!=='undefined'?window:globalThis);
