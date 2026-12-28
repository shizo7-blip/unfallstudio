'use strict';
// Responsive application shell. Scene/project data continue to use the same storage.
const mobileMedia=matchMedia('(max-width: 900px)');
let mobilePanel='scene',installationPrompt=null;
function showPanel(panel){
 mobilePanel=panel;document.body.dataset.mobilePanel=panel;$('undo').textContent=mobileMedia.matches?'↶ Zurück':'↶ Rückgängig';$('redo').textContent=mobileMedia.matches?'↷ Vor':'↷ Wiederholen';
 document.querySelectorAll('#mobileNav button,#sideTabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===panel)));
 const aside=document.querySelector('aside');aside.setAttribute('aria-label',panel==='lights'?'Beleuchtung bearbeiten':panel==='properties'?'Bewegung bearbeiten':panel==='vehicles'?'Fahrzeuge auswählen':'Projekt verwalten');
 if(mobileMedia.matches&&panel!=='scene'){aside.scrollTop=0;window.scrollTo(0,0)}
}
showPanel('scene');document.querySelectorAll('#mobileNav button,#sideTabs button').forEach(b=>b.onclick=()=>showPanel(b.dataset.panel));
// Catalog selection returns to the map through revealNewVehicle().
$('vehicleList').addEventListener('click',e=>{if(e.target.closest('button')&&mobileMedia.matches)showPanel('properties')});
$('routeEdit').addEventListener('click',()=>{if(routeEditing){endPanMode();showPanel('properties');stage.scrollIntoView({block:'start',behavior:'smooth'})}});
$('measureScale').addEventListener('click',()=>{if(measureMode){endPanMode();showPanel('scene')}updateMapExit()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installationPrompt=e});
$('install').onclick=async()=>{if(installationPrompt){const prompt=installationPrompt;installationPrompt=null;await prompt.prompt();await prompt.userChoice}else $('installGuide').showModal()};
window.addEventListener('appinstalled',()=>{$('install').hidden=true;status('Unfallstudio wurde zum Startbildschirm hinzugefügt.')});
if(matchMedia('(display-mode: standalone)').matches)$('install').hidden=true;
// Viewport only changes presentation. Canvas exports always contain the entire scene.
const stage=c.parentElement,V=UnfallViewport;
let view={z:1,x:0,y:0,min:1},pan=false,activePointers=new Map(),gesture=null,gestureConsumed=false,preGestureVehicles=null,preGestureRoadObjects=null,precisionRoute=null;
function bounds(){return {w:stage.clientWidth,h:stage.clientHeight,cw:c.offsetWidth,ch:c.offsetHeight}}
function paintView(){const {w,h,cw,ch}=bounds();if(!cw||!ch||!w||!h)return;if(precisionRoute){const z=clamp(view.z,view.min,view.min*V.MAX_ZOOM);view={...view,z,x:clamp(view.x,w/2-cw*z,w/2),y:clamp(view.y,h/2-ch*z,h/2)};precisionRoute.anchor={x:(w/2-view.x)/(cw*z),y:(h/2-view.y)/(ch*z)};precisionRoute.factor=z/view.min;}else if(stage.classList.contains('angle-editing')){const z=clamp(view.z,view.min,view.min*V.MAX_ZOOM);view={...view,z,x:clamp(view.x,-cw*z+w*.15,w*.85),y:clamp(view.y,-ch*z+h*.10,h*.65)};}else view=V.constrain(view,w,h,cw,ch);c.style.transformOrigin='0 0';c.style.transform=`translate(${view.x}px,${view.y}px) scale(${view.z})`;$('zoomFit').textContent=precisionRoute?'Übersicht':'Einpassen';$('zoomFit').title=precisionRoute?'Auf Übersicht zoomen, Fadenkreuzposition behalten':'Ansicht zurücksetzen';updateMapExit();render()}
function fitView(){const {w,h,cw,ch}=bounds();if(w&&h&&cw&&ch){view=V.fit(w,h,cw,ch);if(precisionRoute){const {anchor,factor}=precisionRoute;view.z*=factor;view.x=w/2-anchor.x*cw*view.z;view.y=h/2-anchor.y*ch*view.z;}paintView()}}
function localPoint(e){const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
// A separate device-resolution canvas keeps small vehicles legible without touching the map raster or export.
const previewCanvas=document.createElement('canvas');previewCanvas.id='vehiclePreviewCanvas';previewCanvas.setAttribute('aria-hidden','true');stage.append(previewCanvas);
const previewNotice=document.createElement('span');previewNotice.id='vehiclePreviewNotice';previewNotice.hidden=true;previewNotice.textContent='Vergrößerte Fahrzeugsymbole · nicht maßstäblich';stage.append(previewNotice);
let previewLayout=[];
function drawVehiclePreview(model,t,edit){const r=stage.getBoundingClientRect(),map=c.getBoundingClientRect(),w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(3,window.devicePixelRatio||1);if(!w||!h)return;
 const W=Math.round(w*dpr),H=Math.round(h*dpr);if(previewCanvas.width!==W||previewCanvas.height!==H){previewCanvas.width=W;previewCanvas.height=H;}const g=previewCanvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);previewLayout=[];previewCanvas.dataset.count='0';previewNotice.hidden=true;
 if(!UnfallPhotos.layer(state,'vehicles')||!UnfallPhotos.layer(state,'vehicleSymbols'))return;
 const rect={x:map.left-r.left-stage.clientLeft,y:map.top-r.top-stage.clientTop,width:map.width,height:map.height};previewLayout=UnfallVisibility.previewLayout(state,model,t,rect,{width:w,height:h});previewNotice.hidden=!previewLayout.some(p=>p.enlarged);previewNotice.textContent=previewLayout.some(p=>Math.hypot(p.x-p.anchorX,p.y-p.anchorY)>=1)?'Vergrößerte Symbole · Linie zeigt tatsächliche Position':'Vergrößerte Fahrzeugsymbole · nicht maßstäblich';previewCanvas.dataset.count=String(previewLayout.length);
 // Leaders point to true positions. Actual geometry remains on the original map canvas.
 for(const p of previewLayout){if(Math.hypot(p.x-p.anchorX,p.y-p.anchorY)<1)continue;g.lineWidth=3;g.strokeStyle='#fffffff0';g.beginPath();g.moveTo(p.anchorX,p.anchorY);g.lineTo(p.x,p.y);g.stroke();g.lineWidth=1.5;g.strokeStyle='#173b49';g.stroke();g.fillStyle='#173b49';g.beginPath();g.arc(p.anchorX,p.anchorY,2.5,0,7);g.fill();}
 for(const p of previewLayout){const v={...p.vehicle,l:p.l,w:p.w},at={x:p.x,y:p.y,a:p.pose.a};if(p.enlarged){g.save();g.translate(at.x,at.y);g.rotate(at.a*Math.PI/180);g.fillStyle='#ffffffed';g.strokeStyle=edit&&v.id===selected?'#176d5b':'#5c797e';g.lineWidth=edit&&v.id===selected?2:1;g.beginPath();g.roundRect(-v.l/2-3,-v.w/2-3,v.l+6,v.w+6,4);g.fill();g.stroke();g.restore();}vehicle(g,v,at,t);if(UnfallPhotos.layer(state,'vehicleLights'))UnfallTraffic.drawLights(g,v,at,t);}
}
function pickPreviewVehicle(e){const r=stage.getBoundingClientRect();return UnfallVisibility.pickPreview(previewLayout,e.clientX-r.left-stage.clientLeft,e.clientY-r.top-stage.clientTop);}
function revealNewVehicle(id){showPanel('scene');stage.scrollIntoView({block:'center'});requestAnimationFrame(()=>requestAnimationFrame(()=>{if(current()?.id!==id||recording)return;fitView();status('Fahrzeuge in der Kartenübersicht sichtbar. Mit „Fahrweg präzise setzen“ die Startposition und den Fahrweg festlegen. Vergrößerte Symbole sind nur eine Anzeigehilfe.');}));}
function zoomAt(factor){const {w,h}=bounds();view=V.zoom(view,view.z*factor,{x:w/2,y:h/2});paintView()}
$('zoomIn').onclick=()=>zoomAt(1.4);$('zoomOut').onclick=()=>zoomAt(1/1.4);$('zoomFit').onclick=fitView;
$('panView').onclick=()=>{pan=!pan;$('panView').setAttribute('aria-pressed',String(pan));$('panView').textContent=pan?'✓ Verschieben':'✋ Verschieben';stage.classList.toggle('pan-mode',pan);updateMapExit()};
function updateMapExit(){
 const expanded=stage.classList.contains('map-expanded')||document.fullscreenElement===stage;
 $('closeMap').hidden=!(expanded||view.z>view.min*1.01||pan||routeEditing||measureMode||rulerActive);
 $('closeMap').textContent=expanded?'← Karte schließen':'↶ Ansicht zurücksetzen';
 $('mapFullscreen').textContent=expanded?'✕':'⛶';$('mapFullscreen').setAttribute('aria-label',expanded?'Karte schließen':'Große Karte öffnen');
}
function clearMapGesture(){
 if(drag&&!gestureConsumed){if(drag.kind==='newPoint')drag=null;else finish()}
 for(const id of activePointers.keys()){for(const target of [stage,c])try{if(target.hasPointerCapture(id))target.releasePointerCapture(id)}catch(_){}}
 activePointers.clear();gesture=null;gestureConsumed=false;preGestureVehicles=null;drag=null;
}
async function leaveMap(){
 if(precisionRoute){precisionRoute=null;stage.classList.remove('precision-route');$('precisionRouteTools').hidden=true;$('precisionCrosshair').hidden=true;}
 if(typeof closeAngleEditor==='function')closeAngleEditor();
 if(typeof closeSizeEditor==='function')closeSizeEditor();
 if(typeof collisionPlacement!=='undefined'){collisionPlacement=false;collisionPlaceTools.hidden=true}
 if(typeof closeMapLegend==='function')closeMapLegend();
 if(typeof photoPlacement!=='undefined'){photoPlacement=null;photoPlaceTools.hidden=true}
 if(typeof pointMapEditing!=='undefined'){pointMapEditing=null;pointMapTools.hidden=true}
 if(touchTake&&typeof discardTake==='function')discardTake('Aufnahme verworfen. Kartenansicht geschlossen.',false);
 clearMapGesture();stage.classList.remove('map-expanded','pan-mode');document.body.classList.remove('map-open');
 rulerActive=false;rulerPoints=[];$('rulerOverlay').hidden=true;$('rulerStart').textContent='Auf Karte messen';pan=false;routeEditing=false;measureMode=false;measurePoints=[];chosenPoint=null;
 $('panView').setAttribute('aria-pressed','false');$('panView').textContent='✋ Verschieben';
 try{if(document.fullscreenElement===stage&&document.exitFullscreen)await document.exitFullscreen()}catch(_){status('Zum Verlassen des Browser-Vollbilds die Zurück-Taste verwenden.');}
 showPanel('scene');if(!recording)seek(time);requestAnimationFrame(()=>{fitView();updateMapExit();stage.scrollIntoView({block:'center'})});
}
$('closeMap').onclick=leaveMap;
$('mapFullscreen').onclick=()=>{if(stage.classList.contains('map-expanded')||document.fullscreenElement===stage){leaveMap();return}clearMapGesture();showPanel('scene');stage.classList.add('map-expanded');document.body.classList.add('map-open');updateMapExit();requestAnimationFrame(fitView)};
$('zoomFit').onclick=()=>{if(precisionRoute)precisionRoute.factor=1;fitView()};
stage.addEventListener('wheel',e=>{if(recording||e.target.closest('button,select,input,label'))return;e.preventDefault();view=V.zoom(view,view.z*Math.exp(clamp(-e.deltaY*.002,-.5,.5)),precisionRoute?{x:stage.clientWidth/2,y:stage.clientHeight/2}:localPoint(e));paintView()},{passive:false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(stage.classList.contains('map-expanded')||view.z>view.min*1.01||pan)){e.preventDefault();leaveMap()}});
document.addEventListener('fullscreenchange',()=>{updateMapExit();requestAnimationFrame(fitView)});
new MutationObserver(updateMapExit).observe(stage,{attributes:true,attributeFilter:['class']});
function stop(e){e.preventDefault();e.stopImmediatePropagation()}
function pinchState(){const p=[...activePointers.values()],a=p[0],b=p[1];return {point:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}}
stage.addEventListener('pointerdown',e=>{
 if(e.target.closest('.viewport-tools,.map-exit-control,.map-edit-tools,.point-map-tools,.angle-map-tools,.photo-place-tools,.collision-place-tools,.map-legend,#rulerOverlay,.precision-tools')||recording)return;
 activePointers.set(e.pointerId,localPoint(e));
 if(activePointers.size===1){preGestureVehicles=precisionRoute?null:JSON.stringify(state.vehicles);preGestureRoadObjects=precisionRoute?null:JSON.stringify(state.roadObjects||[]);gestureConsumed=pan;gesture={kind:'pan',point:localPoint(e),view:{...view}};if(pan){stage.setPointerCapture(e.pointerId);stop(e)}}
 else if(activePointers.size===2){if(preGestureVehicles){state.vehicles=JSON.parse(preGestureVehicles);state.roadObjects=JSON.parse(preGestureRoadObjects||'[]');drag=null;chosenPoint=null}gestureConsumed=true;const start=pinchState();gesture={kind:'pinch',...start,view:{...view}};stage.setPointerCapture(e.pointerId);stop(e);sync();render()}
 else if(gestureConsumed)stop(e);
},{capture:true});
stage.addEventListener('pointermove',e=>{
 if(!activePointers.has(e.pointerId))return;activePointers.set(e.pointerId,localPoint(e));if(!gestureConsumed)return;stop(e);
 if(activePointers.size>=2&&gesture?.kind==='pinch'){const now=pinchState(),base=gesture.view;view=V.zoom(base,base.z*now.distance/gesture.distance,gesture.point);view.x+=now.point.x-gesture.point.x;view.y+=now.point.y-gesture.point.y}
 else if(gesture?.kind==='pan'){const now=localPoint(e);view={...gesture.view,x:gesture.view.x+now.x-gesture.point.x,y:gesture.view.y+now.y-gesture.point.y}}paintView();
},{capture:true});
function releasePointer(e){if(e.target.closest('.precision-tools,.viewport-tools')){activePointers.delete(e.pointerId);if(!activePointers.size){gesture=null;gestureConsumed=false;preGestureVehicles=null;drag=null}return}if(!activePointers.has(e.pointerId))return;activePointers.delete(e.pointerId);if(gestureConsumed){stop(e);if(activePointers.size===1){const point=[...activePointers.values()][0];gesture={kind:'pan',point,view:{...view}}}if(!activePointers.size){gesture=null;preGestureVehicles=null;gestureConsumed=false;drag=null;sync();render()}}else if(!activePointers.size){gesture=null;preGestureVehicles=null}}
stage.addEventListener('lostpointercapture',e=>{if(activePointers.has(e.pointerId))releasePointer(e)},{capture:true});
stage.addEventListener('pointerup',releasePointer,{capture:true});stage.addEventListener('pointercancel',releasePointer,{capture:true});
// Fit after a map, a responsive layout or a fullscreen change. No viewport state is saved in the project.
let fitting=false;const scheduleFit=()=>{if(fitting)return;fitting=true;requestAnimationFrame(()=>{fitting=false;fitView()})};
new ResizeObserver(scheduleFit).observe(stage);new MutationObserver(scheduleFit).observe(c,{attributes:true,attributeFilter:['width','height']});mobileMedia.addEventListener('change',()=>{showPanel('scene');scheduleFit()});scheduleFit();
// Best-effort screen wake lock during exports; lack of browser support does not block saving.
for(const id of ['video','gif']){const original=$(id).onclick;$(id).onclick=async function(e){let lock=null;try{if(navigator.wakeLock&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}catch(_){}try{await original.call(this,e)}finally{if(lock)try{await lock.release()}catch(_){}}}}

const openProjectOnChange=$('open').onchange;$('open').onchange=async e=>{const before=state;await openProjectOnChange(e);if(state!==before){showPanel('scene');scheduleFit()}};
const openMapOnChange=$('map').onchange;$('map').onchange=async e=>{const before=state.map;await openMapOnChange(e);if(state.map!==before){showPanel('scene');scheduleFit()}};
$('save').addEventListener('click',()=>{if(mobileMedia.matches){showPanel('project');$('download').scrollIntoView({block:'nearest',behavior:'smooth'})}});

function endPanMode(){pan=false;stage.classList.remove('pan-mode');$('panView').setAttribute('aria-pressed','false');$('panView').textContent='✋ Verschieben';updateMapExit()}
async function openVehicleEditor(){if(!current()||recording)return;await leaveMap();showPanel('properties');if(!mobileMedia.matches)$('propertiesPanel').scrollIntoView({block:'start'})}
$('editVehicle').onclick=openVehicleEditor;$('mapEditVehicle').onclick=openVehicleEditor;
$('mapDrawRoute').onclick=()=>{if(!current()||current().parentId)return;endPanMode();$('routeEdit').click()};

$('rulerStart').addEventListener('click',()=>{if(rulerActive){endPanMode();showPanel('scene')}updateMapExit()});

$('rulerStart').addEventListener('click',()=>{if(!state.metersPerPixel&&$('rulerMode').value!=='angle'){showPanel('project');const d=$('measureMeters').closest('details');if(d)d.open=true;$('measureMeters').focus();status('Maßstabsbalken im Screenshot: Länge in Metern eintragen, dann Strecke auf Karte messen.')}});

// Precision placement: the map moves, the crosshair stays fixed. No drag edits project data.
const precisionTools=document.createElement('div');
precisionTools.id='precisionRouteTools';precisionTools.className='precision-tools';precisionTools.hidden=true;
precisionTools.innerHTML='<div class="precision-heading"><strong id="precisionVehicle"></strong><button id="precisionDone" type="button">✓ Fertig</button></div><div class="precision-bottom"><label for="precisionPoint">Bewegungspunkt</label><select id="precisionPoint"></select><span class="precision-explanation">Fadenkreuz = Fahrzeugmitte. Symbole ggf. vergrößert.</span><p id="precisionHint" role="status">Karte unter das Fadenkreuz schieben.</p><div class="precision-actions"><button id="precisionAlign" type="button" hidden>Front folgt Weg</button><button id="precisionSet" type="button" class="primary">Punkt setzen</button></div></div>';
stage.append(precisionTools);
const precisionCrosshair=document.createElement('div');precisionCrosshair.id='precisionCrosshair';precisionCrosshair.hidden=true;precisionCrosshair.setAttribute('aria-hidden','true');stage.append(precisionCrosshair);
function precisionRefresh(){
 const v=current(),entry=$('precisionRouteOpen');if(entry)entry.disabled=!v||!!v.parentId||recording;
 $('precisionRouteMap').disabled=!v||!!v.parentId||recording;
 if(!precisionRoute||v?.id!==precisionRoute.id)return;
 const points=getMotion().waypoints(v),select=$('precisionPoint'),value=precisionRoute.point;
 select.replaceChildren(new Option(v.routeStarted===false?'Startpunkt (neu)':'Nächsten Punkt anhängen','append'));
 if(v.routeStarted!==false)for(const p of points)select.add(new Option('WP '+p.number+(p.number===1?' · Start':p.number===points.length?' · Ziel':''),String(p.number)));
 select.value=[...select.options].some(o=>o.value===value)?value:'append';precisionRoute.point=select.value;
 $('precisionVehicle').textContent=v.label;
 $('precisionSet').textContent=v.routeStarted===false?'Startpunkt setzen':select.value==='append'?'Punkt hinzufügen':'WP '+select.value+' übernehmen';
 $('precisionAlign').hidden=v.orientationMode!=='manual'||points.length<2;
}
const precisionSyncRoute=sync;
sync=function(){precisionSyncRoute();precisionRefresh()};
function precisionCenter(p,factor=precisionRoute.factor){precisionRoute.anchor={x:clamp(p.x/state.w,0,1),y:clamp(p.y/state.h,0,1)};precisionRoute.factor=factor;fitView()}
function openPrecisionRoute(){
 const v=current();if(!v||v.parentId||recording||touchTake)return;
 clearMapGesture();showPanel('scene');seek(time);rulerActive=false;rulerPoints=[];$('rulerOverlay').hidden=true;$('rulerStart').textContent='Auf Karte messen';measureMode=false;measurePoints=[];
 if(typeof pointMapEditing!=='undefined')pointMapEditing=null;
 routeEditing=true;routeTool='append';routeIndex=Math.max(0,v.keys.length-2);chosenPoint=null;
 const p=getMotion().waypoints(v).at(-1)?.p||v.keys[0];
 precisionRoute={id:v.id,point:v.routeStarted!==false&&v.keys.length===1?'1':'append',anchor:{x:p.x/state.w,y:p.y/state.h},factor:2.5};
 stage.classList.add('map-expanded','precision-route','pan-mode');document.body.classList.add('map-open');pan=true;
 $('panView').setAttribute('aria-pressed','true');$('panView').textContent='✓ Verschieben';
 precisionTools.hidden=false;precisionCrosshair.hidden=false;$('precisionHint').textContent='Karte unter das Fadenkreuz schieben. Mit zwei Fingern zoomen.';
 seek(getMotion().waypoints(v).at(-1)?.t??time);requestAnimationFrame(()=>{if(precisionRoute){fitView();$('precisionSet').focus({preventScroll:true})}});
}
function precisionCommit(){
 const v=current();if(!precisionRoute||v?.id!==precisionRoute.id||recording)return;
 const {cw,ch,w,h}=bounds();if(!cw||!ch||!w||!h)return;
 const x=clamp((w/2-view.x)/(cw*view.z)*state.w,0,state.w),y=clamp((h/2-view.y)/(ch*view.z)*state.h,0,state.h);
 try{
  if(precisionRoute.point==='append'){
   const points=getMotion().waypoints(v),last=points.at(-1)?.p;
   if(v.routeStarted!==false&&last&&Math.hypot(last.x-x,last.y-y)<.01){$('precisionHint').textContent='Karte verschieben, um einen anderen Punkt zu setzen.';return}
   const next={...state,vehicles:JSON.parse(JSON.stringify(state.vehicles))},nv=next.vehicles.find(a=>a.id===v.id);
   routeIndex=Math.max(0,nv.keys.length-2);
   UnfallMotion.appendRoutePoint(nv,routeIndex,{x,y},next.duration);if(typeof UnfallFlow!=='undefined')UnfallFlow.reflow(next);validate(next);state=next;
   routeIndex=Math.max(0,nv.keys.length-2);const end=getMotion().waypoints(nv).at(-1);seek(end.t);persist();$('precisionHint').textContent='WP '+end.number+' gespeichert. Weiter zur nächsten Position.';
  }else{
   const number=Number(precisionRoute.point);state=UnfallPointEdit.edit(state,v.id,number,{x,y},validate);const p=getMotion().waypoints(current()).find(a=>a.number===number);routeIndex=p.segment;seek(p.t);persist();$('precisionHint').textContent='WP '+number+' korrigiert.';
  }
 }catch(e){$('precisionHint').textContent=e.message}
}
$('precisionPoint').onchange=()=>{
 if(!precisionRoute)return;precisionRoute.point=$('precisionPoint').value;const v=current(),points=getMotion().waypoints(v),p=precisionRoute.point==='append'?points.at(-1):points.find(a=>a.number===Number(precisionRoute.point));if(p){routeIndex=p.segment;seek(p.t);precisionCenter(p.p)}precisionRefresh();
};
let precisionTouchCommitAt=-Infinity,precisionTouchDown=null;
$('precisionSet').addEventListener('pointerdown',e=>{if(e.pointerType==='touch')precisionTouchDown={id:e.pointerId,x:e.clientX,y:e.clientY}});
$('precisionSet').addEventListener('pointercancel',()=>{precisionTouchDown=null});
$('precisionSet').addEventListener('pointerup',e=>{if(e.pointerType!=='touch'||!precisionRoute)return;const start=precisionTouchDown,r=$('precisionSet').getBoundingClientRect();precisionTouchDown=null;e.preventDefault();precisionTouchCommitAt=performance.now();if(start?.id===e.pointerId&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=16&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)precisionCommit()});
$('precisionSet').onclick=e=>{if(e.detail!==0&&performance.now()-precisionTouchCommitAt<700)return;precisionCommit()};
$('precisionDone').onclick=leaveMap;
$('precisionAlign').onclick=()=>{if(!precisionRoute||!current())return;const v=current();delete v.orientationMode;v.auto=true;seek(time);persist();$('precisionHint').textContent='Fahrzeugfront folgt jetzt automatisch dem Fahrweg.'};
const precisionMapEntry=document.createElement('button');precisionMapEntry.id='precisionRouteMap';precisionMapEntry.type='button';precisionMapEntry.textContent='⊕ Fahrweg präzise';document.querySelector('.map-edit-tools').append(precisionMapEntry);precisionMapEntry.onclick=openPrecisionRoute;precisionMapEntry.disabled=true;
