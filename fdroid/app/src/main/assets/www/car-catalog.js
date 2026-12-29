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
['tesla-model-3-fl','Tesla','Model 3','Facelift ab 2023','Limousine',4720,1850,[.33,.28,-.35,-.18,.13,.31,.28,.20,.609],adac+'tesla/model-3/1generation-facelift/347729/'],
['vw-golf-4','Volkswagen','Golf IV','1997–2003 · Schrägheck','Schrägheck',4149,1735,[.40,.33,-.43,-.29,.10,.25,.32,.09,.605],'https://www.volkswagen-newsroom.com/de/fahrzeugdaten-golf-4-steckbrief-19478'],
['vw-golf-5','Volkswagen','Golf V','2003–2008 · Schrägheck','Schrägheck',4204,1759,[.38,.32,-.41,-.27,.09,.26,.33,.13,.613],'https://www.volkswagen-newsroom.com/en/vehicle-data-golf-5-profile-19481'],
['vw-golf-6','Volkswagen','Golf VI','2008–2012 · Schrägheck','Schrägheck',4199,1779,[.42,.34,-.42,-.29,.08,.23,.32,.10,.614],'https://www.volkswagen-newsroom.com/de/fahrzeugdaten-golf-6-steckbrief-19485'],
['vw-golf-7-variant','Volkswagen','Golf VII Variant','Facelift 2017–2020','Kombi',4567,1799,[.44,.34,-.44,-.34,.04,.21,.32,.12,.574],adac+'vw/golf/vii-facelift/309876/'],
['vw-touran-2','Volkswagen','Touran II','2015–2024 · Referenz','Van',4527,1829,[.46,.36,-.46,-.37,.17,.31,.38,.09,.615],adac+'vw/touran/ii/316331/'],
['vw-troc-1','Volkswagen','T-Roc I','2017–2021 · Referenz','SUV',4234,1819,[.39,.38,-.40,-.26,.11,.26,.33,.14,.612],adac+'vw/t-roc/1generation/284313/'],
['vw-multivan-t61','Volkswagen','Multivan T6.1','2019–2020 · kurz','Van',4904,1904,[.48,.44,-.47,-.40,.25,.39,.41,.06,.612],adac+'vw-nutzfahrzeuge/transporter/t61-facelift/306378/'],
['bmw-3-g21','BMW','3er G21 Touring','2022–2024 · Facelift','Kombi',4713,1827,[.43,.34,-.42,-.31,.01,.18,.30,.15,.605],adac+'bmw/3er-reihe/g20-g21-g80-g81-facelift/329471/'],
['bmw-5-g30','BMW','5er G30','2017–2020 · Limousine','Limousine',4936,1868,[.37,.37,-.29,-.15,.04,.21,.31,.10,.603],'https://www.emilfrey.ch/assets/mips/efg-br-live/hcms/v3.3/entity/model_public/960346/storage/MDUxMjgwNS8wL21hc3Rlci8vLzIyNzI4MDc0#page=22'],
['mercedes-a-v177','Mercedes-Benz','A-Klasse V177','2025 · Limousine','Limousine',4558,1796,[.33,.32,-.29,-.18,.09,.27,.31,.16,.599],adac+'mercedes-benz/a-klasse/177-facelift/338416/'],
['mercedes-e-w213','Mercedes-Benz','E-Klasse W213','2016–2020 · Limousine','Limousine',4923,1852,[.36,.32,-.29,-.16,.035,.20,.29,.12,.597],'https://static.oneweb.mercedes-benz.com/css-oom-assets/en-qa/pdf/mercedes-e-class-saloon-2016-september-w213-comand-owners-manual-1.pdf#page=437'],
['audi-a3-8y','Audi','A3 8Y Sportback','Facelift ab 2024','Schrägheck',4352,1816,[.40,.35,-.40,-.28,.06,.24,.31,.17,.605],adac+'audi/a3/8y-facelift/340539/'],
['audi-a6-c8','Audi','A6 C8 Avant','Facelift 2023–2024','Kombi',4939,1886,[.42,.37,-.40,-.30,.025,.21,.31,.14,.592],adac+'audi/a6/c8-facelift/329931/'],
['opel-astra-k','Opel','Astra K','2015–2021 · Schrägheck','Schrägheck',4370,1809,[.37,.34,-.39,-.25,.075,.24,.29,.15,.609],'https://stage2-www.opel.de/content/dam/opel/germany/service/manuals/astra-k/2016/manuals/astra-k-betriebsanleitung-my-17.pdf#page=307'],
['opel-corsa-e','Opel','Corsa E','2014–2019 · Fünftürer','Schrägheck',4021,1746,[.36,.32,-.40,-.25,.14,.29,.32,.11,.624],'https://www.opel-team-niedersachsen.de/media/files/Corsa-E-01-2015-MY15_5.pdf#page=250'],
['ford-fiesta-8','Ford','Fiesta VIII','2018–2019 · ST-Line Dreitürer','Schrägheck',4065,1735,[.35,.30,-.39,-.26,.08,.27,.30,.16,.613],adac+'ford/fiesta/viii/290049/'],
['renault-clio-5','Renault','Clio V','2019–2023 · Referenz','Schrägheck',4050,1798,[.37,.30,-.38,-.25,.10,.25,.31,.17,.638],adac+'renault/clio/v/323458/'],
['renault-megane-4','Renault','Mégane IV Grandtour','2022–2024 · Facelift','Kombi',4626,1814,[.42,.31,-.42,-.31,.045,.23,.30,.18,.586],adac+'renault/megane/iv-facelift/324876/'],
['skoda-fabia-4','Škoda','Fabia IV','2021–2024 · Referenz','Schrägheck',4108,1780,[.44,.34,-.41,-.30,.08,.24,.32,.13,.624],adac+'skoda/fabia/4generation/331841/'],
['skoda-octavia-3','Škoda','Octavia III Combi','2017–2020 · Facelift','Kombi',4667,1814,[.46,.35,-.45,-.35,.045,.21,.32,.10,.575],adac+'skoda/octavia/3generation-facelift/275826/'],
['hyundai-i30-pd','Hyundai','i30 PD','2017–2018 · Referenz','Schrägheck',4340,1795,[.39,.35,-.40,-.27,.075,.24,.30,.15,.611],adac+'hyundai/i30/3generation/266981/'],
['kia-ceed-cd','Kia','Ceed CD','2021–2026 · Facelift','Schrägheck',4315,1800,[.41,.32,-.40,-.26,.07,.25,.30,.17,.614],adac+'kia/ceed/cd-facelift/335166/'],
['toyota-corolla-ts','Toyota','Corolla E210 Touring Sports','2019–2023 · Referenz','Kombi',4653,1790,[.39,.29,-.42,-.30,.07,.25,.28,.19,.580],adac+'toyota/corolla/e21/315559/'],
['peugeot-208-2','Peugeot','208 II','Facelift 2023–2024','Schrägheck',4055,1745,[.38,.34,-.40,-.27,.075,.26,.30,.12,.626],adac+'peugeot/208/2generation-facelift/333373/'],
['citroen-c3-3','Citroën','C3 III','2016–2020 · Referenz','Schrägheck',3996,1749,[.40,.38,-.43,-.31,.14,.30,.35,.08,.635],adac+'citroen/c3/3generation/262473/'],
['dacia-sandero-3','Dacia','Sandero III','2021–2025 · Referenz','Schrägheck',4088,1848,[.43,.38,-.42,-.30,.11,.26,.34,.11,.637],adac+'dacia/sandero/3generation/334756/'],
['nissan-qashqai-j12','Nissan','Qashqai J12','Facelift ab 2024','SUV',4425,1835,[.39,.36,-.42,-.29,.10,.27,.33,.18,.602],adac+'nissan/qashqai/j12-facelift/335793/'],
['smart-fortwo-453','smart','fortwo 453 Coupé','2019–2020 · Facelift','Kleinstwagen',2695,1663,[.45,.36,-.44,-.32,.19,.35,.38,.08,.695],adac+'smart/fortwo/453-facelift/308869/'],
['vw-id3','Volkswagen','ID.3 I','2020–2023 · Referenz','Schrägheck',4261,1809,[.38,.33,-.43,-.29,.18,.33,.34,.16,.650],adac+'vw/id3/1generation/313855/'],
['bmw-x3-g01','BMW','X3 G01','2017–2019 · Referenz','SUV',4708,1891,[.43,.40,-.43,-.31,.07,.23,.33,.11,.608],adac+'bmw/x3/g01-f97/280093/'],
['mercedes-vito-w447','Mercedes-Benz','Vito Tourer W447','2024–2025 · lang','Van',5140,1928,[.47,.40,-.47,-.41,.23,.37,.40,.10,.623],adac+'mercedes-benz/vito/447-facelift-2/339479/'],
['mazda-mx5-nd-rf','Mazda','MX-5 ND RF','2022–2023 · RF','Coupé',3915,1735,[.34,.29,-.25,-.13,.05,.22,.28,.09,.590],adac+'mazda/mx-5/nd/326817/'],
['porsche-911-992','Porsche','911 Carrera 992','2025 · Facelift','Coupé',4542,1852,[.37,.28,-.35,-.18,.035,.22,.27,.08,.539],'https://www.porsche.com/germany/models/911/carrera-models/911-carrera/'],
['seat-leon-kl','SEAT','Leon IV KL','2020–2024 · FR Schrägheck','Schrägheck',4368,1799,[.38,.30,-.38,-.25,.07,.25,.29,.18,.614],adac+'seat/leon/kl/316406/']
];
// The measured wheelbase is independent of the illustrated body contour.
// Optional front overhang is published only where a source provides that value.
// Artwork: front light style / tail light style / front treatment / outline waist.
// These are hand-designed visual approximations, not measured manufacturer paths.
const geometryData={
'vw-golf-7':[2637,null,'blade','block','slot',.46],
'vw-golf-8':[2619,null,'blade','angle','strip',.44],
'vw-polo-6':[2551,null,'block','block','slot',.45],
'vw-passat-b8':[2786,null,'block','block','wide',.46],
'vw-tiguan-2':[2677,null,'block','block','wide',.47],
'vw-tiguan-allspace':[2787,null,'block','angle','wide',.47],
'bmw-3-g20':[2851,799,'double','angle','twin',.43],
'mercedes-c-w206':[2865,null,'angle','blade','oval',.42],
'audi-a4-b9':[2820,null,'angle','blade','wide',.45],
'fiat-500':[2300,null,'round','oval','small',.42],
'opel-corsa-f':[2538,null,'angle','blade','strip',.43],
'opel-astra-l':[2675,null,'blade','blade','visor',.44],
'toyota-yaris-xp21':[2560,null,'angle','angle','small',.40],
'mini-cooper-f56':[2495,null,'oval','block','oval',.45],
'ford-focus-4':[2700,null,'angle','angle','oval',.43],
'skoda-octavia-4':[2686,null,'blade','angle','wide',.46],
'dacia-duster-3':[2657,null,'block','angle','strip',.47],
'tesla-model-3-fl':[2875,null,'blade','angle','closed',.40],
'vw-golf-4':[2511,null,'double','block','slot',.46],
'vw-golf-5':[2578,null,'oval','oval','oval',.43],
'vw-golf-6':[2578,null,'block','block','slot',.46],
'vw-golf-7-variant':[2620,null,'blade','block','slot',.46],
'vw-touran-2':[2786,null,'block','block','wide',.48],
'vw-troc-1':[2590,null,'angle','blade','wide',.44],
'vw-multivan-t61':[3000,null,'block','vertical','wide',.49],
'bmw-3-g21':[2851,null,'double','angle','twin',.44],
'bmw-5-g30':[2975,null,'double','blade','twin',.44],
'mercedes-a-v177':[2729,null,'angle','blade','oval',.42],
'mercedes-e-w213':[2939,null,'double','oval','oval',.43],
'audi-a3-8y':[2635,null,'angle','angle','wide',.45],
'audi-a6-c8':[2924,null,'blade','blade','wide',.46],
'opel-astra-k':[2662,null,'angle','angle','slot',.42],
'opel-corsa-e':[2510,null,'oval','angle','small',.43],
'ford-fiesta-8':[2493,null,'angle','block','oval',.41],
'renault-clio-5':[2583,null,'hook','hook','small',.43],
'renault-megane-4':[2712,null,'hook','bar','small',.45],
'skoda-fabia-4':[2564,null,'angle','angle','wide',.46],
'skoda-octavia-3':[2686,null,'double','block','wide',.47],
'hyundai-i30-pd':[2650,null,'angle','blade','wide',.44],
'kia-ceed-cd':[2650,null,'double','angle','slot',.44],
'toyota-corolla-ts':[2700,null,'hook','angle','small',.42],
'peugeot-208-2':[2540,null,'triple','bar','wide',.43],
'citroen-c3-3':[2539,null,'split','oval','strip',.46],
'dacia-sandero-3':[2604,null,'angle','angle','slot',.46],
'nissan-qashqai-j12':[2665,null,'split','angle','wide',.44],
'smart-fortwo-453':[1873,null,'round','block','small',.48],
'vw-id3':[2770,null,'blade','angle','closed',.44],
'bmw-x3-g01':[2864,null,'double','angle','twin',.46],
'mercedes-vito-w447':[3200,null,'angle','vertical','wide',.49],
'mazda-mx5-nd-rf':[2310,null,'blade','round','small',.39],
'porsche-911-992':[2450,1016,'oval','bar','small',.36],
'seat-leon-kl':[2682,null,'angle','bar','wide',.43]
};
const sourceOverrides={
'vw-golf-7':'https://www.volkswagen-newsroom.com/de/fahrzeugdaten-golf-7-steckbrief-20039',
'vw-polo-6':'https://www.volkswagen.de/idhub/content/dam/onehub_pkw/importers/de/besitzer-und-nutzer/hilfe-und-dialogcenter/downloads/produktbroschueren/polo-%286c%29/polo_technische_daten_preisliste.pdf#page=25',
'vw-tiguan-2':adac+'vw/tiguan/ii/251707/',
'vw-tiguan-allspace':adac+'vw/tiguan/ii/282444/',
'mercedes-c-w206':'https://static.oneweb.mercedes-benz.com/css-oom-assets/en-lk/pdf/mercedes-c-class-sedan-2022-september-w206-mbux-owners-manual-1.pdf#page=459',
'fiat-500':'https://www.fiat-forum.de/attachment/1213-fiat500-1-4-16v-73-5kw-09-07-pdf/#page=2',
'opel-corsa-f':'https://www.opel-niedersachsen.de/media/files/corsa-f-2025-10-10_myj0_alleantriebe_v2.pdf#page=22'
};
const models=Object.freeze(rows.map(([id,brand,model,generation,body,lengthMm,widthMm,profile,source])=>{
 const [wheelbaseMm,frontOverhangMm,headlamp,tailLamp,front,waist]=geometryData[id];
 return Object.freeze({id,brand,model,generation,body,lengthMm,widthMm,wheelbaseMm,frontOverhangMm,profile:Object.freeze(profile),art:Object.freeze({headlamp,tailLamp,front,waist}),source:sourceOverrides[id]||source});
}));
const modelIndex=new Map(models.map(m=>[m.id,m]));
const byId=id=>modelIndex.get(id);
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const search=(query='',brand='',body='')=>{const words=normalize(query).split(' ').filter(Boolean);return models.filter(m=>(!brand||m.brand===brand)&&(!body||m.body===body)&&words.every(q=>{const haystack=normalize([m.brand,m.brand==='Volkswagen'?'VW':'',m.model,m.generation,m.body,m.id].join(' '));return /^[ivxlcdm]{2,}$/.test(q)?haystack.split(' ').includes(q):haystack.includes(q)})).sort((a,b)=>a.brand.localeCompare(b.brand,'de')||a.model.localeCompare(b.model,'de',{numeric:true}));};
function create(id,color){const m=byId(id);if(!m)return null;return {modelId:id,type:m.body==='SUV'?'suv':m.body==='Kombi'?'wagon_black':m.body==='Van'?'van':'car',label:(m.brand==='Volkswagen'?'VW':m.brand)+' '+m.model,color,lengthMeters:m.lengthMm/1000,widthMeters:m.widthMm/1000,l:m.lengthMm*.045,w:m.widthMm*.045};}
function axleGeometry(m){
 const ratio=m.wheelbaseMm/m.lengthMm;
 // If the source provides no front overhang, position the axle pair illustratively.
 const bias=m.body==='Van'?.025:m.body==='Limousine'?.027:m.body==='Coupé'?-.005:.01;
 const front=m.frontOverhangMm==null?ratio/2+bias:.5-m.frontOverhangMm/m.lengthMm;
 return {front,rear:front-ratio,measuredOffset:m.frontOverhangMm!=null};
}
function draw(g,v,p){const m=byId(v.modelId);if(!m)return false;if(typeof UnfallCarArt!=='undefined'&&UnfallCarArt.draw(g,v,p))return true;const [rear,nose,back,roofBack,roofFront,screen,cabin,sweep]=m.profile;
const axles=axleGeometry(m),art=m.art;
g.save();try{g.translate(p.x,p.y);g.rotate(p.a*Math.PI/180);g.scale(v.l,v.w);
const poly=(points,fill,stroke)=>{g.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=.009;g.stroke()}};
const line=(points,col,w=.008)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=col;g.lineWidth=w;g.stroke()};
const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
const color=v.color||'#397d9c',paint=g.createLinearGradient(0,-.5,0,.5);paint.addColorStop(0,'#394d59');paint.addColorStop(.14,color);paint.addColorStop(.55,color);paint.addColorStop(.82,color);paint.addColorStop(1,'#24323b');
const glass=g.createLinearGradient(0,-.32,0,.32);glass.addColorStop(0,'#bdd6df');glass.addColorStop(.30,'#3f657a');glass.addColorStop(1,'#162a39');
// Tires, fender shoulders and a unique longitudinal silhouette; all within L × B.
const tireLength=m.body==='Van'?.13:m.body==='Coupé'?.145:.135;
for(const x of [axles.rear,axles.front])for(const y of [-.50,.415])rect(x-tireLength/2,y,tireLength,.085,'#19232c');
const waist=art.waist,box=m.body==='Van',sport=m.body==='Coupé';
const rearCorner=box?.465:m.body==='Limousine'?.405:.43;
g.beginPath();g.moveTo(-.5,-rear*.70);
g.quadraticCurveTo(-.5,-rear,-rearCorner,-rear);
g.quadraticCurveTo(axles.rear-.04,-.50,axles.rear+.04,-.48);
g.quadraticCurveTo(0,-waist,axles.front-.035,-.48);
g.quadraticCurveTo(.43,-.49,.47,-nose);
g.quadraticCurveTo(.5,-nose*.88,.5,-nose*.54);
g.lineTo(.5,nose*.54);
g.quadraticCurveTo(.5,nose*.88,.47,nose);
g.quadraticCurveTo(.43,.49,axles.front-.035,.48);
g.quadraticCurveTo(0,waist,axles.rear+.04,.48);
g.quadraticCurveTo(axles.rear-.04,.50,-rearCorner,rear);
g.quadraticCurveTo(-.5,rear,-.5,rear*.70);g.closePath();g.fillStyle=paint;g.fill();g.strokeStyle='#1b2b35';g.lineWidth=.010;g.stroke();
// Glazing with separate front/rear glass, sculpted roof and two or three side windows.
const bw=cabin*(box?.96:sport?.64:.84),fw=cabin*(box?.91:.77);
poly([[back,-bw],[roofBack,-cabin],[roofFront,-cabin],[screen,-fw],[screen,fw],[roofFront,cabin],[roofBack,cabin],[back,bw]],glass,'#415564');
const roofInset=box?.009:.019;
poly([[roofBack+.018,-cabin*.76],[roofFront-roofInset,-cabin*.79],[roofFront-roofInset,cabin*.79],[roofBack+.018,cabin*.76]],paint,'#b3c2c7');
for(const s of [-1,1]){
 const flank=(cabin*.93)*s;
 line([[roofBack,flank],[roofFront,flank]],'#1b2e3a',.017);
 if(!sport&&m.id!=='smart-fortwo-453'&&m.id!=='mini-cooper-f56'&&m.id!=='fiat-500'&&m.id!=='ford-fiesta-8'){
  const pillar=roofBack+(roofFront-roofBack)*.55;
  line([[pillar,flank],[pillar,flank*.77]],'#101e28',.014);
  line([[pillar,flank*1.08],[pillar-.008,s*waist*.97]],'#293c45',.006);
 }
 if(box||m.body==='Kombi'||m.body==='SUV'){
  const quarter=roofBack+(roofFront-roofBack)*.20;
  line([[quarter,flank],[quarter,flank*.78]],'#172a35',.012);
 }
 if(!box)line([[screen+.02,s*fw*.85],[.43,s*nose*.61]],'#b8c5c6',.007);
 if(art.front!=='closed')line([[.45,s*nose*.24],[.42,s*nose*.80]],'#263b47',.006);
 // Headlamps: genuine differing drawing styles, not just color variations.
 const light='#e9f4ed',edge='#526975',tip=s*nose, x=.43-sweep*.40;
 const ellipse=(cx,cy,rx,ry,col)=>{g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill();};
 if(art.headlamp==='round'||art.headlamp==='oval'){
  ellipse(.43,tip*.88,art.headlamp==='round'?.035:.055,.077,edge);ellipse(.435,tip*.88,art.headlamp==='round'?.027:.045,.060,light);
 }else if(art.headlamp==='double'){
  poly([[x,tip*1.05],[.48,tip*.88],[.48,tip*.42],[x+.035,tip*.54]],'#354956',edge);ellipse(.454,tip*.83,.018,.037,light);ellipse(.454,tip*.57,.018,.031,light);
 }else if(art.headlamp==='split'){
  poly([[x,tip],[.49,tip*.68],[.475,tip*.48],[x+.01,tip*.8]],light,edge);
  ellipse(.47,tip*.96,.018,.047,'#a5bac3');
 }else if(art.headlamp==='triple'){
  poly([[x,tip],[.48,tip*.79],[.48,tip*.4],[x+.025,tip*.54]],'#263b47',edge);
  for(const f of [.52,.68,.84])line([[.443,tip*f],[.475,tip*f]],light,.012);
 }else if(art.headlamp==='hook'){
  line([[x,tip*1.05],[.48,tip*.84],[.48,tip*.42]],edge,.037);
  line([[x,tip*1.05],[.48,tip*.84],[.48,tip*.42]],light,.021);
 }else{
  const deep=art.headlamp==='block'?.07:art.headlamp==='blade'?.027:.049;
  poly([[x,tip*1.03],[.48,tip*.87],[.48,tip*.42],[.48-deep,tip*.49]],light,edge);
 }
 const tail='#df3848';
 if(art.tailLamp==='round'||art.tailLamp==='oval'){ellipse(-.46,s*rear*.80,.026,art.tailLamp==='round'?.065:.095,tail)}
 else if(art.tailLamp==='vertical'){rect(-.487,s===-1?-rear*.96:rear*.60,.036,rear*.36,tail)}
 else if(art.tailLamp==='bar'){line([[-.475,0],[-.475,s*rear*.89],[-.425,s*rear*.99]],tail,.025)}
 else if(art.tailLamp==='hook'||art.tailLamp==='angle'){line([[-.475,s*rear*.35],[-.475,s*rear*.88],[-.42,s*rear*.96]],tail,.026)}
 else{poly([[-.49,s*rear*.39],[-.49,s*rear*.86],[-.45,s*rear*.96],[-.45,s*rear*.45]],tail,'#6c2d36')}
 // Mirrors are stylized within the reference width, never alter the physical footprint.
 const mx=Math.min(.29,roofFront+.045);
 poly([[mx,s*(waist-.03)],[mx+.065,s*(waist-.045)],[mx+.075,s*.495],[mx+.009,s*.495]],paint,'#263845');
}
// Distinct front treatments; no brand logos or manufacturer artwork.
if(art.front==='twin'){for(const s of [-1,1])line([[.478,s*.035],[.478,s*nose*.35]],'#152a35',.026)}
else if(art.front==='visor'||art.front==='strip')line([[.487,-nose*.60],[.487,nose*.60]],'#182d3a',.024);
else if(art.front!=='closed')line([[.482,-nose*(art.front==='wide'?.53:.30)],[.482,nose*(art.front==='wide'?.53:.30)]],'#202c35',art.front==='oval'?.032:.019);
// Roof detail reflects passenger compartment rather than an arbitrary universal rectangle.
if(m.body==='Kombi'||m.body==='SUV'||box)for(const s of [-1,1])line([[roofBack+.035,s*cabin*.66],[roofFront-.03,s*cabin*.66]],'#a7b8bf',.010);
if(m.id==='tesla-model-3-fl'||m.id==='vw-id3')poly([[roofBack+.025,-cabin*.65],[roofFront-.025,-cabin*.69],[roofFront-.025,cabin*.69],[roofBack+.025,cabin*.65]],glass,'#526975');
if(m.id==='smart-fortwo-453'||m.id==='mini-cooper-f56')poly([[roofBack+.025,-cabin*.70],[roofFront-.025,-cabin*.70],[roofFront-.025,cabin*.70],[roofBack+.025,cabin*.70]],'#263946','#718591');
if(m.id==='mazda-mx5-nd-rf')line([[roofBack+.025,-cabin*.70],[roofBack+.025,cabin*.70]],'#1d313e',.022);
if(m.id==='porsche-911-992')line([[back-.04,-rear*.65],[back-.04,rear*.65]],'#a9b5b7',.009);
return true;}finally{g.restore()}}
const api={models,byId,search,create,draw,axleGeometry};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.UnfallCarCatalog=api;
})(typeof globalThis!=='undefined'?globalThis:this);
