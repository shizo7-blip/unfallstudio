/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
(()=>{
const nav=document.createElement('nav');nav.id='classicMenu';nav.className='classic-menu';nav.setAttribute('aria-label','Hauptmenü');
const panel=document.createElement('section');panel.id='classicMenuDropdown';panel.className='classic-menu-dropdown';panel.hidden=true;panel.setAttribute('aria-labelledby','tileMenuTitle');
const shade=document.createElement('div');shade.className='tile-menu-shade';shade.hidden=true;
const buttons=new Map();let active=null,clip=null,projectName='Unfallstudio-Projekt.json',changing=false;
const hasVehicle=()=>!!current(),hasRoute=()=>hasVehicle()&&!current().parentId;
const click=id=>()=>{const el=$(id);if(!el||el.disabled){status('Funktion momentan nicht verfügbar. Voraussetzungen prüfen.');return}el.click()};
function focusField(section,id){return ()=>{showPanel(section);const el=$(id);if(!el)return;for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;el.scrollIntoView({block:'center'});if(!mobileMedia.matches||!el.matches('input:not([type=range]):not([type=checkbox]),textarea,[contenteditable=true]'))el.focus({preventScroll:true});}}
function routeMode(mode){return ()=>{if(!hasRoute())return;if(!routeEditing)$('routeEdit').click();$('routeTool').value=mode;$('routeTool').dispatchEvent(new Event('change',{bubbles:true}));endPanMode();showPanel('scene');stage.scrollIntoView({block:'center'});status(mode==='move'?'Wegpunkte auf der Karte ziehen.':mode==='insert'?'Auf die Strecke tippen, um einen Punkt einzufügen.':'Nächsten Punkt auf der Karte setzen.');}}
function deletePoint(){if(routeEditing&&chosenPoint&&!$('deleteWaypoint').disabled){$('deleteWaypoint').click();return}routeMode('move')();status('Wegpunkt auf der Karte auswählen, danach Strecke → Punkt löschen.');}
function saveProject(as=false){
 let n=projectName;if(as){const value=prompt('Projektdateiname',n);if(value===null)return;n=value.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-');if(!n){status('Dateiname fehlt.');return}if(!/\.json$/i.test(n))n+='.json';}
 projectName=n;download(new Blob([JSON.stringify(state)],{type:'application/json'}),n);status('Projektdatei zum Download bereit: '+n+'. Der Browser bestimmt den Speicherort.');
}
function hasContent(){return !!(state.map||state.vehicles.length||state.photos?.length||state.roadObjects?.length||state.buildings?.length);}
async function clearProject(close=false){
 if(changing)return;if(hasContent()&&!confirm('Aktuelles Projekt '+(close?'schließen':'durch ein neues ersetzen')+'? Nicht als Datei gesicherte Daten gehen dabei verloren.'))return;
 changing=true;projectOpened=true;
 try{await leaveMap();if(!await load({version:1,duration:10,w:1200,h:800,map:null,vehicles:[],collisions:true}))return;clip=null;projectName='Unfallstudio-Projekt.json';history.reset(state);persist(null,false);sync();render();showPanel('scene');fitView();status(close?'Projekt geschlossen. Neues Projekt oder Laden wählen.':'Neues leeres Projekt geöffnet.');}finally{changing=false;}
}
function openProject(){if(hasContent()&&!confirm('Anderes Projekt laden? Aktuelles Projekt bei Bedarf vorher als Datei sichern.'))return;$('open').click();}
const oldOpen=$('open').onchange;$('open').onchange=async e=>{const before=state,n=e.target.files?.[0]?.name;await oldOpen(e);if(before!==state){clip=null;projectName=n||'Unfallstudio-Projekt.json';history.reset(state);historyButtons();}};
function exit(){status('Projekt speichern und Browser-Tab bzw. App schließen.');alert('Zum Beenden nach dem Speichern den Browser-Tab bzw. die App schließen. Eine Webseite kann fremde Tabs nicht selbst schließen.');}
function copyVehicle(cut=false){
 const v=current();if(!v)return;if(v.parentId||state.vehicles.some(x=>x.parentId===v.id)){status('Gekoppelte Fahrzeuge bitte zuerst entkoppeln.');return;}
 if(cut&&(Object.values(v.caseNotes||{}).some(Boolean)||state.photos?.some(p=>p.vehicleIds.includes(v.id))||state.collisionPlan?.participants?.some(p=>p.vehicleId===v.id)||[state.sideImpact?.pusherId,state.sideImpact?.targetId].includes(v.id))){status('Ausschneiden bei Beweiszuordnungen oder Kollisionsplänen gesperrt. Zuordnungen zuerst prüfen.');return;}
 const data=JSON.parse(JSON.stringify(v));delete data.caseNotes;clip={data,map:state.map,w:state.w,h:state.h,scale:state.metersPerPixel,cut};
 if(cut){$('remove').click();status('Fahrzeug ausgeschnitten. Mit Einfügen wieder einsetzen.');}else status('Fahrzeug und Fahrweg kopiert (ohne Fahrzeugakte und Fotozuordnungen).');
}
async function pasteVehicle(){
 if(!clip||state.vehicles.length>=100)return;
 if(clip.map!==state.map||clip.w!==state.w||clip.h!==state.h||clip.scale!==state.metersPerPixel){status('Zwischenablage gehört zu einer anderen Karte oder einem anderen Maßstab.');return;}
 const v=JSON.parse(JSON.stringify(clip.data));v.id=uuid();if(!clip.cut)v.label+=' (Kopie)';
 const scene=state,next={...state,vehicles:[...state.vehicles,v]};validate(next);await UnfallVehicleImages.prepare(next);if(scene!==state||recording)throw Error('Projekt geändert. Einfügen erneut starten.');state=next;selected=v.id;routeEditing=false;chosenPoint=null;routeIndex=0;seek(time);persist();showPanel('scene');if(clip.cut)clip=null;status('Fahrzeug eingefügt. Position und mögliche Überlappungen prüfen.');
}
const imageDialog=uiNode('<dialog id="vehicleImageDialog" class="collision-plan-dialog"><div class="plan-header"><b>Eigenes Fahrzeugbild importieren</b><button type="button" id="vehicleImageClose">Schließen</button></div><p class="note">Draufsicht verwenden. Transparentes PNG empfohlen. Das Bild wird lokal als PNG eingebettet und auf die Fahrzeugmaße skaliert. Keine automatische Hintergrundentfernung. Fahreransicht bleibt ein schematisches 3D-Modell.</p><label>Verwendung<select id="vehicleImageTarget"></select></label><label>Bilddatei<input id="vehicleImageFile" type="file" accept=".jpg,.jpeg,.png,.webp,.bmp,.gif,.avif,.ico,image/jpeg,image/png,image/webp,image/bmp,image/gif,image/avif,image/x-icon"></label><label>Wo zeigt die Fahrzeugfront im Bild hin?<select id="vehicleImageFront"><option value="right">Nach rechts</option><option value="left">Nach links</option><option value="up">Nach oben</option><option value="down">Nach unten</option></select></label><button type="button" id="vehicleImageApply" class="primary full">Bild übernehmen</button><button type="button" id="vehicleImageRemove">Eigenes Bild entfernen</button><p class="note">Max. 15 MB und 40 Megapixel je Eingabedatei. GIF nur als Standbild; AVIF und ICO abhängig vom Browser. Intern maximal 512 Pixel je Bildseite. Eigene Fahrzeugbilder sind keine Original-Beweisfotos.</p><p id="vehicleImageStatus" role="status" class="note"></p></dialog>');
document.body.append(imageDialog);let imageBusy=false;
function openImage(){const target=$('vehicleImageTarget');target.replaceChildren(new Option('Neues Fahrzeug','new'));for(const v of state.vehicles)target.add(new Option(v.label,v.id));target.value=current()?.id||'new';$('vehicleImageFile').value='';$('vehicleImageFront').value='right';$('vehicleImageStatus').textContent='';$('vehicleImageRemove').disabled=!current()?.customImage;imageDialog.showModal();}
$('vehicleImageTarget').onchange=()=>{$('vehicleImageRemove').disabled=!state.vehicles.find(v=>v.id===$('vehicleImageTarget').value)?.customImage;};
$('vehicleImageClose').onclick=()=>{if(!imageBusy)imageDialog.close()};imageDialog.addEventListener('cancel',e=>{if(imageBusy)e.preventDefault()});
$('vehicleImageApply').onclick=async()=>{if(imageBusy||recording)return;const file=$('vehicleImageFile').files[0],target=$('vehicleImageTarget').value,scene=state;if(!file){$('vehicleImageStatus').textContent='Bitte Bilddatei auswählen.';return;}imageBusy=true;$('vehicleImageApply').disabled=true;$('vehicleImageRemove').disabled=true;
 try{const data=await UnfallVehicleImages.importRaster(file,$('vehicleImageFront').value);if(state!==scene||recording)throw Error('Projekt geändert. Import erneut starten.');let v=state.vehicles.find(v=>v.id===target);let list;
  if(target==='new'){if(state.vehicles.length>=100)throw Error('Maximal 100 Beteiligte.');v={id:uuid(),type:'car',label:file.name.replace(/\.[^.]+$/,'').slice(0,160)||'Eigenes Fahrzeug',l:64,w:30,lengthMeters:4.5,widthMeters:1.8,color:'#456d7b',auto:false,pathMode:'linear',routeStarted:false,keys:[{t:0,x:state.w/2,y:state.h/2,a:0}],customImage:data};placeNewVehicle(v);list=[...state.vehicles,v];}
  else {if(!v)throw Error('Fahrzeug nicht mehr vorhanden.');v={...v,customImage:data};list=state.vehicles.map(x=>x.id===v.id?v:x);}
  const next={...state,vehicles:list};validate(next);await UnfallVehicleImages.prepare(next);if(scene!==state||recording)throw Error('Projekt geändert. Import erneut starten.');state=next;state.layers={...(state.layers||{}),vehicles:true,vehicleSymbols:true,positionMarkers:false};selected=v.id;routeEditing=false;chosenPoint=null;routeIndex=0;seek(time);persist();imageDialog.close();showPanel('scene');if(target==='new')revealNewVehicle(v.id);else status('Fahrzeugbild eingebettet. Größe unter Fahrzeug → Größe einstellen.');
 }catch(e){$('vehicleImageStatus').textContent=e.message;}finally{imageBusy=false;$('vehicleImageApply').disabled=false;$('vehicleImageTarget').onchange();}};
$('vehicleImageRemove').onclick=()=>{const v=state.vehicles.find(v=>v.id===$('vehicleImageTarget').value);if(!v||imageBusy)return;delete v.customImage;seek(time);persist();imageDialog.close();status('Eigenes Bild entfernt. Standardmodell wieder aktiv.');};
const item=(id,label,run,enabled=()=>true)=>({id,label,run,enabled});
const field=(id,label,section,target,enabled=hasVehicle)=>item(id,label,focusField(section,target),enabled);
const action=(id,label,target,enabled=()=>true)=>item(id,label,click(target),enabled);
const groups=[
 ['start','Start',[
 item('new','Projekt neu',()=>clearProject()),item('load','Projekt laden …',openProject),item('close','Projekt schließen',()=>clearProject(true)),item('save','Speichern',()=>saveProject()),item('save-as','Speichern unter …',()=>saveProject(true)),action('demo','Beispiel laden','demo'),item('exit','Beenden',exit)]],
 ['route','Strecke',[
 item('precision','Fahrweg präzise setzen',openPrecisionRoute,hasRoute),item('append','Punkte hinzufügen / anhängen',routeMode('append'),hasRoute),item('move','Punkte verschieben',routeMode('move'),hasRoute),item('insert','Punkt dazwischen einfügen',routeMode('insert'),hasRoute),item('delete-point','Punkt löschen',deletePoint,hasRoute),field('point','Wegpunkt exakt bearbeiten','properties','pointSelect',hasRoute),field('curve','Kurvenform / Radius','properties','pathMode',hasRoute),action('road','Streckenerkennung','roadFollowButton',()=>hasRoute()&&!!state.map&&current().keys.length>=2),field('speed','Geschwindigkeit / Tempoabschnitte','properties','speedValue',hasRoute),field('time','Zeitpunkt / Standphasen','properties','key',hasRoute),action('waypoints','Wegpunkte ein- / ausblenden','showWaypoints',hasRoute),action('record','Fahrweg aufnehmen','startTake',hasRoute),item('finish','Streckenbearbeitung beenden',()=>{$('routeEdit').click();showPanel('scene')},()=>routeEditing&&hasRoute())]],
 ['edit','Bearbeiten',[
 item('copy','Kopieren (Fahrzeug + Fahrweg)',()=>copyVehicle(),hasVehicle),item('paste','Einfügen',pasteVehicle,()=>!!clip&&state.vehicles.length<100),item('cut','Ausschneiden',()=>copyVehicle(true),hasVehicle),action('undo','Rückgängig','undo',()=>history.canUndo),action('redo','Wiederholen','redo',()=>history.canRedo)]],
 ['vehicle','Fahrzeug',[
 field('choose','Fahrzeug auswählen','scene','sceneVehicle',()=>state.vehicles.length>0),action('models','Pkw-Katalog','carCatalogOpen',()=>state.vehicles.length<100),field('add','Fahrzeug / Beteiligten hinzufügen','vehicles','catalogSearch',()=>state.vehicles.length<100),action('delete','Fahrzeug löschen','remove',hasVehicle),item('image','Fahrzeugbild importieren …',openImage),item('size','Größe (Länge und Breite)',openSizeEditor,hasVehicle),item('angle','Winkel je Wegpunkt',openAngleEditor,hasRoute),field('heading','Automatische Ausrichtung','properties','pointHeadingMode',hasRoute),field('label','Bezeichnung / Farbe','properties','label'),field('mass','Masse / Kollisionsbeteiligung','properties','massKg'),field('couple','Anhänger / Kopplung','properties','parentId'),item('lights','Beleuchtung / Blinker',()=>showPanel('lights'),hasVehicle),item('lights-visible','Beleuchtung anzeigen / ausblenden',()=>{state.layers={...(state.layers||{}),vehicleLights:!UnfallPhotos.layer(state,'vehicleLights')};persist();sync();render();status(state.layers.vehicleLights?'Fahrzeugbeleuchtung in Vorschau und Export sichtbar.':'Fahrzeugbeleuchtung ausgeblendet. Lichtprogramme bleiben gespeichert.');}),action('notes','Fahrzeugakte','vehicleNotes',hasVehicle)]],
 ['map','Karte',[
 action('map-load','Karte laden …','map'),action('road-focus','Straßenfokus / Karte reduzieren','roadFocusButton',()=>!!bg&&!recording),action('lane-network','Fahrstreifennetz','laneNetworkButton',()=>!recording),action('map-3d','3D-Kartenansicht','crashSceneButton',hasVehicle),action('scale-scan','Maßstab aus Screenshot erkennen','scaleScanButton',()=>!!bg&&!recording),field('scale','Kartenmaßstab festlegen','project','scaleRatio',()=>true),field('measure-scale','Maßstab anhand Strecke messen','project','measureMeters',()=>true),action('zoom-in','Vergrößern','zoomIn'),action('zoom-out','Verkleinern','zoomOut'),action('fit','Ganze Karte / Einpassen','zoomFit'),action('pan','Karte verschieben','panView'),action('fullscreen','Vollbild / große Karte','mapFullscreen'),action('visibility','Fahrzeuge sichtbar machen','showVehicles'),item('legend','Kartenlegende / Ebenen',()=>{showPanel('scene');$('sceneTools').open=true;$('mapLegend').open=true;$('mapLegend').scrollIntoView({block:'center'})}),field('measure','Strecke / Winkel / Radius messen','scene','rulerMode',()=>true),action('buildings','Gebäude / Luftbild','buildingsButton'),action('traffic','Verkehrszeichen / Ampeln','openTraffic')]],
 ['analysis','Analyse',[action('time-distance','Zeit-Weg-Diagramm','timeDistanceButton',hasVehicle),action('sight-analysis','Sichtfeldanalyse','sightAnalysisButton',()=>state.vehicles.filter(v=>!v.parentId).length>=2),action('avoidance','Vermeidbarkeitsanalyse','avoidanceAnalysisButton',()=>state.vehicles.filter(v=>UnfallAvoidance.eligible(state,v)).length>=2),action('end-3d','3D-Endbild & Schadenzonen','crashEndButton',hasVehicle),action('inverse','Crash rückwärts berechnen','inverseCrashButton'),action('physics','Physik & Bremsweg','physicsLabButton'),action('collision','Kollisionsort & Startpunkte','collisionPlanButton'),field('side','Seitlichen Anstoß darstellen','properties','sidePusher',()=>state.vehicles.length>=2),action('driver','Fahrerperspektive','driverView',()=>state.vehicles.length>0)]],
 ['docs','Dokumentation',[action('photos','Fotos & Zuordnung','scenePhotos'),action('records','Fahrzeugakte','vehicleNotes',hasVehicle)]],
 ['export','Export',[action('png','Standbild (PNG)','png'),action('gif','Animation (GIF)','gif'),action('video','Video','video'),item('project','Projektdatei (JSON)',()=>saveProject(true)),field('tempo','Abspieltempo / Exporttempo','scene','playbackRate',()=>true)]],
 ['view','Ansicht',[item('scene','Szene / Karte',()=>showPanel('scene')),item('vehicles','Beteiligtenkatalog',()=>showPanel('vehicles')),item('properties','Fahrzeugdetails / Bewegung',()=>showPanel('properties')),item('project-panel','Projekteinstellungen',()=>showPanel('project')),action('play','Abspielen / Pause','play'),action('begin','Zum Szenenbeginn','start'),action('help','Anleitung','help'),action('install','App installieren','install')]]
];
// A compact dock keeps the scene clear. Secondary categories are one tap away.
const primary=['start','vehicle','route'];
const secondary=groups.filter(g=>!primary.includes(g[0]));
const icons={
 scene:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 15 5-5 5 5 3-3 5 5"/><circle cx="16" cy="8" r="1"/>',
 start:'<path d="M3 7V5a2 2 0 0 1 2-2h5l3 3h7a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M3 9h18"/>',
 vehicle:'<path d="m5 10 2-5h10l2 5M3 15v4h3v-2m15-2v4h-3v-2M3 10h18v7H3zM6 13h2m8 0h2"/>',
 route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h6a4 4 0 0 0 0-8H9a3 3 0 0 1 0-6h5"/>',
 more:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 edit:'<path d="m14 5 5 5M4 20l5-1 12-12-5-5L4 14z"/>',
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
 analysis:'<path d="M3 3v18h18M6 15l4-5 4 2 5-6"/><path d="M16 6h3v3"/>',
 docs:'<path d="M5 3h10l4 4v14H5zM15 3v5h4M8 12h8m-8 4h8"/>',
 export:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 view:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 add:'<path d="M12 4v16M4 12h16"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7"/>',
 save:'<path d="M4 3h13l4 4v14H3V3zM7 3v7h10V3M7 21v-7h10v7"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',play:'<path d="m8 4 12 8-12 8z"/>',
 size:'<path d="M4 4h16v16H4zM4 10l6-6m4 16 6-6M4 4h5M4 4v5m16 11h-5m5 0v-5"/>',
 angle:'<path d="M4 4v16h16M4 12a8 8 0 0 1 8 8M4 20l13-13"/>',
 lights:'<path d="M10 5 4 8v8l6 3zM14 7l6-2m-6 7h7m-7 5 6 2"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H4v13h4"/>',
 undo:'<path d="m8 5-5 5 5 5m-5-5h11a6 6 0 0 1 0 12"/>',
 redo:'<path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12"/>',
 zoom:'<circle cx="10" cy="10" r="6"/><path d="m14 14 7 7M7 10h6"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 1-1 1-1 3m0 3h.01"/>'
};
const commandIcons={new:'add',load:'start',close:'close',save:'save','save-as':'save',demo:'scene',exit:'close',append:'add',insert:'add','delete-point':'trash',finish:'close',choose:'vehicle',models:'vehicle',add:'add',delete:'trash',image:'scene',size:'size',angle:'angle',lights:'lights','lights-visible':'lights',notes:'docs',copy:'copy',paste:'copy',cut:'edit',undo:'undo',redo:'redo','map-load':'start','zoom-in':'zoom','zoom-out':'zoom',fit:'size',fullscreen:'size',photos:'scene',png:'export',gif:'play',video:'play',project:'save',play:'play',begin:'back',help:'help',install:'export'};
function icon(id){const el=document.createElement('span');el.className='tile-icon';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+(icons[id]||icons.arrow)+'</svg>';return el;}
function labelButton(b,label,symbol){const text=document.createElement('span');text.className='tile-label';text.textContent=label;b.append(icon(symbol),text);return b;}
const triggerFor=id=>buttons.get(id)||buttons.get('more');
function refreshDock(){for(const [id,b] of buttons){if(id==='scene'){b.setAttribute('aria-pressed',String(!active&&mobilePanel==='scene'));continue;}const open=!!active&&triggerFor(active)===b;b.setAttribute('aria-expanded',String(open));b.classList.toggle('is-current',!active&&((id==='vehicle'&&['vehicles','properties','lights'].includes(mobilePanel))||(id==='start'&&mobilePanel==='project')));}}
function closeMenu(focus=false){const trigger=active&&triggerFor(active);active=null;panel.hidden=true;shade.hidden=true;panel.replaceChildren();refreshDock();if(focus&&trigger)trigger.focus({preventScroll:true});}
async function run(command){closeMenu(true);if(recording||changing||!command.enabled())return;try{await command.run();}catch(e){status(e.message);}}
function menuHeader(label,back=false){const head=document.createElement('div');head.className='tile-menu-head';if(back){const b=document.createElement('button');b.type='button';b.className='tile-menu-back';b.setAttribute('aria-label','Zurück zu Werkzeuge');b.append(icon('back'));b.onclick=()=>openHub(true);head.append(b);}const title=document.createElement('h2');title.id='tileMenuTitle';title.textContent=label;const close=document.createElement('button');close.type='button';close.className='tile-menu-close';close.setAttribute('aria-label','Menü schließen');close.append(icon('close'));close.onclick=()=>closeMenu(true);head.append(title,close);return head;}
function displayMenu(id,label,tiles,focus=false,back=false){active=id;panel.replaceChildren(menuHeader(label,back),tiles);panel.hidden=false;shade.hidden=false;tiles.scrollTop=0;refreshDock();if(focus)(tiles.querySelector('button:not(:disabled)')||panel.querySelector('.tile-menu-close')).focus({preventScroll:true});}
function makeGrid(){const el=document.createElement('div');el.className='tile-menu-grid';return el;}
function openMenu(group,focus=false){const [id,label,commands]=group;if(active===id){closeMenu(true);return;}const tiles=makeGrid();for(const command of commands){const b=document.createElement('button');b.type='button';b.dataset.command=command.id;labelButton(b,command.label,commandIcons[command.id]||id);b.disabled=recording||changing||!command.enabled();b.onclick=()=>run(command);tiles.append(b);}displayMenu(id,id==='start'?'Projekt / Datei':label,tiles,focus,!primary.includes(id));}
function openHub(focus=false){const tiles=makeGrid();for(const group of secondary){const [id,label]=group;const b=document.createElement('button');b.type='button';b.dataset.menu=id;labelButton(b,label,id);b.onclick=e=>openMenu(group,e.detail===0);tiles.append(b);}displayMenu('more','Werkzeuge',tiles,focus);}
function dock(id,label,symbol,run){const b=document.createElement('button');b.type='button';b.dataset.menu=id;labelButton(b,label,symbol);if(id==='scene')b.setAttribute('aria-pressed','true');else {b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',panel.id);}b.onclick=run;buttons.set(id,b);nav.append(b);}
dock('scene','Szene','scene',()=>{closeMenu();if(!recording){showPanel('scene');stage.scrollIntoView({block:'center'});}});
for(const id of ['start','vehicle','route']){const group=groups.find(g=>g[0]===id);dock(id,id==='start'?'Projekt':group[1],id,e=>openMenu(group,e.detail===0));}
dock('more','Werkzeuge','more',e=>{if(active&&triggerFor(active)===buttons.get('more'))closeMenu(true);else openHub(e.detail===0);});
document.body.append(shade,panel,nav);document.body.classList.add('classic-menu-ready');refreshDock();
shade.onclick=()=>closeMenu(true);
new MutationObserver(()=>{if(document.body.classList.contains('map-open')&&active)closeMenu();refreshDock();}).observe(document.body,{attributes:true,attributeFilter:['data-mobile-panel','class']});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();e.stopImmediatePropagation();closeMenu(true);}},true);
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||recording||document.querySelector('dialog[open]')||e.target.matches('input,textarea,select,[contenteditable=true]'))return;const key=e.key.toLowerCase(),id={c:'copy',x:'cut',v:'paste',s:e.shiftKey?'save-as':'save',o:'load'}[key];if(id){const command=groups.flatMap(g=>g[2]).find(c=>c.id===id);if(command&&command.enabled()){e.preventDefault();run(command);}}});
})();
