/* SPDX-License-Identifier: GPL-3.0-or-later
 * Reference dimensions from linked public technical data; original schematic artwork.
 * Profiles are illustrative, not measured body contours or vehicle identification evidence.
 */
(function(root){'use strict';
const adac='https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/';
const pdf='https://assets.adac.de/image/upload/Autodatenbank/GWInfo/';
// Profile: rear shoulder, nose shoulder, rear glass end, roof rear, roof front,
// windscreen front, cabin half-width, lamp sweep, wheelbase proportion.
const rows=[
['vw-golf-7','Volkswagen','Golf VII','2012–2020','Schrägheck',4255,1799,[.42,.34,-.43,-.30,.09,.24,.31,.10,.62],pdf+'gw0259-vw-golf-vii-2012-2020-benziner-bericht.pdf#page=4'],
['vw-golf-8','Volkswagen','Golf VIII','ab 2020 · vor Facelift','Schrägheck',4284,1789,[.40,.33,-.40,-.28,.07,.23,.30,.15,.61],adac+'vw/golf/viii/306840/'],
['vw-polo-6','Volkswagen','Polo VI','ab 2017 · vor Facelift','Schrägheck',4053,1751,[.42,.32,-.42,-.30,.08,.23,.32,.11,.63],adac+'vw/polo/vi/285001/'],
['vw-passat-b8','Volkswagen','Passat B8 Variant','vor Facelift','Kombi',4767,1832,[.45,.34,-.45,-.35,.03,.20,.31,.09,.59],adac+'vw/passat/b8/284187/'],
['vw-tiguan-2','Volkswagen','Tiguan II','2016–2024 · Referenz','SUV',4486,1839,[.43,.39,-.44,-.32,.10,.26,.35,.08,.60],pdf+'gw0370-vw-tiguan-2016-2024-benziner-bericht.pdf#page=4'],
['vw-tiguan-allspace','Volkswagen','Tiguan Allspace','II · Referenz','SUV',4701,1839,[.45,.39,-.45,-.35,.08,.24,.35,.08,.59],pdf+'gw0370-vw-tiguan-2016-2024-benziner-bericht.pdf#page=4'],
['bmw-3-g20','BMW','3er G20','Limousine · 2021','Limousine',4709,1827,[.35,.35,-.28,-.15,.04,.22,.29,.12,.60],'https://www.rhein-bmw.de/fileadmin/user_upload/preislisten_2021/preisliste_g20_ii_28_05.pdf.asset.1632238707781.pdf#page=37'],
['mercedes-c-w206','Mercedes-Benz','C-Klasse W206','Limousine · 2024','Limousine',4751,1820,[.33,.32,-.29,-.16,.03,.20,.28,.16,.60],'https://www.mercedes-benz.ie/services/manuals/c-class-saloon-2024-09-w206-mbux/vehicle-data/vehicle-dimensions/'],
['audi-a4-b9','Audi','A4 B9 Avant','Facelift 2019','Kombi',4725,1842,[.42,.36,-.42,-.31,.04,.21,.30,.13,.60],adac+'audi/a4/b9-facelift/296881/'],
['fiat-500','Fiat','500','ab 2007','Kleinstwagen',3546,1627,[.28,.27,-.38,-.24,.14,.29,.35,.07,.65],pdf+'gw0143-fiat-500-ab-2007-bericht.pdf#page=4'],
['opel-corsa-f','Opel','Corsa F','Facelift','Schrägheck',4061,1765,[.36,.33,-.39,-.27,.09,.26,.30,.17,.63],adac+'opel/opel-corsa/'],
['opel-astra-l','Opel','Astra L','ab 2022 · Schrägheck','Schrägheck',4374,1860,[.38,.36,-.39,-.25,.04,.22,.29,.18,.61],adac+'opel/astra/l/339823/'],
['toyota-yaris-xp21','Toyota','Yaris XP21','ab 2020 · Referenz','Schrägheck',3940,1745,[.34,.29,-.38,-.24,.12,.30,.30,.19,.64],adac+'toyota/yaris/xp21/351894/'],
['mini-cooper-f56','MINI','Cooper F56','Dreitürer · Referenz','Kleinwagen',3821,1727,[.39,.30,-.45,-.34,.12,.24,.34,.06,.65],'https://www.mini-f56-forum.de/docs/Betriebsanleitung_MINI-F56-Forum.pdf#page=208'],
['ford-focus-4','Ford','Focus IV','2018 · vor Facelift','Schrägheck',4378,1825,[.36,.32,-.37,-.24,.08,.24,.31,.16,.617],adac+'ford/focus/iv/288777/'],
['skoda-octavia-4','Škoda','Octavia IV Combi','2020–2024 · vor Facelift','Kombi',4689,1829,[.44,.35,-.43,-.33,.06,.22,.32,.14,.57],adac+'skoda/octavia/4generation/329388/'],
['dacia-duster-3','Dacia','Duster III','ab 2024 · Referenz','SUV',4343,1813,[.46,.41,-.46,-.34,.12,.27,.34,.07,.612],adac+'dacia/duster/3generation/345066/'],
['tesla-model-3-fl','Tesla','Model 3','Facelift ab 2023','Limousine',4720,1850,[.33,.28,-.35,-.18,.13,.31,.28,.20,.609],adac+'tesla/model-3/1generation-facelift/347729/']
];
const models=Object.freeze(rows.map(([id,brand,model,generation,body,lengthMm,widthMm,profile,source])=>Object.freeze({id,brand,model,generation,body,lengthMm,widthMm,profile:Object.freeze(profile),source})));
const byId=id=>models.find(m=>m.id===id);
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const search=(query='',brand='')=>{const words=normalize(query).split(' ').filter(Boolean);return models.filter(m=>(!brand||m.brand===brand)&&words.every(q=>normalize([m.brand,m.brand==='Volkswagen'?'VW':'',m.model,m.generation,m.body,m.id].join(' ')).includes(q)));};
function create(id,color){const m=byId(id);if(!m)return null;return {modelId:id,type:m.body==='SUV'?'suv':m.body==='Kombi'?'wagon_black':'car',label:(m.brand==='Volkswagen'?'VW':m.brand)+' '+m.model,color,lengthMeters:m.lengthMm/1000,widthMeters:m.widthMm/1000,l:m.lengthMm*.045,w:m.widthMm*.045};}
function draw(g,v,p){const m=byId(v.modelId);if(!m)return false;const [rear,nose,back,roofBack,roofFront,screen,cabin,sweep,wb]=m.profile;
g.save();try{g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.scale(v.l,v.w);
const poly=(points,fill,stroke)=>{g.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.009;g.stroke()}};
const line=(points,col,w=.008)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.stroke()};
const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
const color=v.color||'#397d9c',paint=g.createLinearGradient(0,-.5,0,.5);paint.addColorStop(0,'#394d59');paint.addColorStop(.14,color);paint.addColorStop(.55,color);paint.addColorStop(.82,color);paint.addColorStop(1,'#24323b');
const glass=g.createLinearGradient(0,-.32,0,.32);glass.addColorStop(0,'#bdd6df');glass.addColorStop(.30,'#3f657a');glass.addColorStop(1,'#162a39');
for(const x of [-wb/2,wb/2])for(const y of [-.50,.42])rect(x-.073,y,.146,.08,'#19232c');
g.beginPath();g.moveTo(-.5,-rear*.74);g.quadraticCurveTo(-.5,-rear,-.42,-rear);g.quadraticCurveTo(-.19,-.49,.18,-.46);g.quadraticCurveTo(.47,-nose,.5,-nose*.72);g.lineTo(.5,nose*.72);g.quadraticCurveTo(.47,nose,.18,.46);g.quadraticCurveTo(-.19,.49,-.42,rear);g.quadraticCurveTo(-.5,rear,-.5,rear*.74);g.closePath();g.fillStyle=paint;g.fill();g.strokeStyle='#1b2b35';g.lineWidth=.012;g.stroke();
poly([[back,-cabin*.83],[roofBack,-cabin],[roofFront,-cabin],[screen,-cabin*.83],[screen,cabin*.83],[roofFront,cabin],[roofBack,cabin],[back,cabin*.83]],glass,'#415564');
poly([[roofBack+.018,-cabin*.78],[roofFront-.018,-cabin*.78],[roofFront-.018,cabin*.78],[roofBack+.018,cabin*.78]],paint,'#b3c2c7');
for(const s of [-1,1]){line([[roofBack,(cabin*.9)*s],[roofFront,(cabin*.9)*s]],'#1b2e3a',.017);line([[screen+.02,s*cabin*.69],[.43,s*nose*.63]],'#b8c5c6',.007);poly([[.39-sweep*.40,s*(nose*.98)],[.48,s*nose*.66],[.46,s*nose*.36],[.40,s*nose*.57]],'#dce8df','#4c5961');poly([[-.49,s*rear*.39],[-.49,s*rear*.81],[-.42+sweep*.10,s*rear*.95],[-.44,s*rear*.52]],'#d53343');rect(roofFront+.045,s===-1?-.50:.437,.075,.063,paint);}
line([[.48,-nose*.30],[.48,nose*.30]],'#202c35',.018);
if(m.body==='Kombi'||m.body==='SUV')for(const s of [-1,1])line([[roofBack+.035,s*cabin*.65],[roofFront-.03,s*cabin*.65]],'#a7b8bf',.012);
return true;}finally{g.restore()}}
const api={models,byId,search,create,draw};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.UnfallCarCatalog=api;
})(typeof globalThis!=='undefined'?globalThis:this);
