'use strict';
let pointVehicleId=null,pointNumber=1,pointDraft=null,pointMapEditing=null;
const pointEditor=uiNode('<details id="pointEditor" class="setting-fold" open><summary>Gespeicherte Bewegungspunkte ändern</summary><label>Wegpunkt<select id="pointSelect"></select></label><input id="pointAngle" type="hidden"><button id="openAngleEditor" type="button" class="full">Winkel auf Karte drehen · <output id="pointAngleDisplay">0°</output></button><div class="pair"><button id="rotatePointLeft">↶ −5°</button><button id="rotatePointRight">↷ +5°</button></div><p class="note">Winkel direkt auf der Karte einstellen oder mit ±5° drehen. Die Fahrtrichtung bleibt davon unabhängig.</p><div class="pair"><label>Position X (Bildpixel)<input id="pointX" type="text" inputmode="decimal" autocomplete="off"></label><label>Position Y (Bildpixel)<input id="pointY" type="text" inputmode="decimal" autocomplete="off"></label></div><label>Zeitpunkt (s)<input id="pointTime" type="text" inputmode="decimal" autocomplete="off"></label><label>Ausrichtung<select id="pointHeadingMode"><option value="path">Automatisch der Fahrspur folgen</option><option value="manual">Winkel je Wegpunkt vorgeben</option></select></label><button id="applyPoint" class="primary full">Punktänderung übernehmen</button><button id="movePointOnMap" class="full">Punkt auf Karte verschieben</button><p id="pointFeedback" class="note" role="status"></p><p class="note">Position und Winkel gelten verbindlich, auch nach einer Kollision. Ändert nur diesen Punkt. Zeitpunkte von Zwischenpunkten ergeben sich aus dem Fahrweg. Bei manueller Ausrichtung werden die vorgegebenen Winkel zwischen den Punkten interpoliert.</p></details>');
$('editorTake').after(pointEditor);
const headingControl=$('pointHeadingMode').closest('label');headingControl.firstChild.textContent='Fahrzeugausrichtung';$('pointHeadingMode').options[0].textContent='Kurven automatisch folgen';pointEditor.before(headingControl);headingControl.classList.add('heading-control');

const pushOption=uiNode('<label><input id="collisionPush" type="checkbox"> Automatische Kollisionsverschiebung zulassen</label>');pushOption.hidden=true;$('collisions').closest('label').after(pushOption);
const collisionInfo=uiNode('<p class="note">Kontakte werden markiert. Positionen und Winkel bleiben immer wie von dir festgelegt – auch bei Projekten aus älteren Versionen.</p>');pushOption.after(collisionInfo);
$('auto').closest('label').hidden=true;$('angle').closest('label').hidden=true;
function selectedPoint(){const v=current();return v&&!v.parentId?getMotion().waypoints(v).find(p=>p.number===pointNumber):null}
function syncPointEditor(){
 const v=current(),enabled=!!v&&!v.parentId&&!recording;pointEditor.hidden=!!v?.parentId;headingControl.hidden=!!v?.parentId;if(v?.id!==pointVehicleId){pointVehicleId=v?.id;pointNumber=1}
 const points=v&&!v.parentId?getMotion().waypoints(v):[];if(!points.some(p=>p.number===pointNumber))pointNumber=points[0]?.number||1;
 fillOptions($('pointSelect'),points.map(p=>[String(p.number),'WP '+p.number+' · '+p.t.toFixed(2)+' s']),String(pointNumber));const p=points.find(p=>p.number===pointNumber);
 for(const id of ['pointSelect','pointX','pointY','pointTime','pointHeadingMode','pointAngle','applyPoint','movePointOnMap','rotatePointLeft','rotatePointRight'])$(id).disabled=!enabled||!p;
 if(p&&!(pointDraft?.id===v.id&&pointDraft.number===pointNumber&&pointDraft.scene===state)){$('pointX').value=Number(p.p.x.toFixed(3));$('pointY').value=Number(p.p.y.toFixed(3));$('pointTime').value=Number(p.t.toFixed(6));$('pointTime').disabled=!enabled||p.kind==='via'||(typeof UnfallFlow!=='undefined'&&UnfallFlow.has(v));$('pointHeadingMode').value=v.orientationMode==='manual'?'manual':'path';const pose=(getMotion().basePose||getMotion().pose)(v,p.t);$('pointAngle').value=Number(((((pose.a%360+540)%360)-180)).toFixed(3));$('pointAngle').disabled=!enabled}
 if(p){$('pointTime').title=typeof UnfallFlow!=='undefined'&&UnfallFlow.has(v)?'Automatisch aus Fahrweg und Geschwindigkeit berechnet.':'';$('pointTime').disabled=!enabled||p.kind==='via'||(typeof UnfallFlow!=='undefined'&&UnfallFlow.has(v));$('pointAngle').disabled=!enabled}
 $('collisionPush').checked=state.collisionResponse==='push';$('collisionPush').disabled=recording;
}
function choosePoint(){const p=selectedPoint();if(!p)return;routeIndex=p.segment;routeEditing=true;routeTool='move';chosenPoint=p.kind==='via'?{kind:'via',index:p.index}:p.keyIndex===routeIndex?{kind:'start'}:{kind:'end'};seek(p.t)}
$('pointSelect').onchange=()=>{pointDraft=null;pointNumber=+$('pointSelect').value;choosePoint();$('pointFeedback').textContent='WP '+pointNumber+' ausgewählt.'};
function enableManualHeading(v){const m=getMotion(),base=m.basePose||m.pose,angles=m.waypoints(v).map(p=>[p.p,base(v,p.t).a]);for(const [p,a]of angles)p.a=a;v.orientationMode='manual';v.auto=false;}
$('pointHeadingMode').onchange=()=>{const v=current();if(!v||recording)return;const mode=$('pointHeadingMode').value;if(mode==='manual'&&v.orientationMode!=='manual'){enableManualHeading(v)}v.orientationMode=mode;v.auto=mode==='path';seek(time);persist();$('pointFeedback').textContent=mode==='manual'?'Winkel können jetzt je Wegpunkt geändert werden.':'Ausrichtung folgt wieder der Fahrspur.'};
for(const id of ['pointX','pointY','pointTime','pointAngle'])$(id).oninput=()=>{pointDraft={id:current()?.id,number:pointNumber,scene:state}};
function commitPoint(values){const v=current();if(!v||recording)return false;try{state=UnfallPointEdit.formEdit(state,v.id,pointNumber,values,validate);pointDraft=null;const p=selectedPoint();seek(p.t);persist();$('pointFeedback').textContent='WP '+pointNumber+' gespeichert.';return true}catch(e){$('pointFeedback').textContent=e.message;status(e.message);return false}}
$('applyPoint').onclick=()=>commitPoint({x:$('pointX').value,y:$('pointY').value,t:$('pointTime').value,a:$('pointAngle').value});
function rotateSavedPoint(step){const p=selectedPoint();if(!p)return;const a=(getMotion().basePose||getMotion().pose)(current(),p.t).a;commitPoint({x:p.p.x,y:p.p.y,a:a+step})}
for(const [id,step]of [['rotatePointLeft',-5],['rotatePointRight',5]])$(id).onclick=()=>rotateSavedPoint(step);
const pointMapTools=uiNode('<div class="point-map-tools" hidden><b id="pointMapTitle"></b><div><button id="pointMapPrevious" aria-label="Voriger Wegpunkt">◀ WP</button><button id="pointMapNext" aria-label="Nächster Wegpunkt">WP ▶</button><button id="pointMapLeft">↶ −5°</button><button id="pointMapRight">↷ +5°</button><button id="pointMapDone" class="primary">✓ Fertig</button></div><span>Ausgewählten Punkt ziehen oder seine neue Position antippen.</span></div>');stage.append(pointMapTools);
function updatePointMapTools(){const v=current(),p=selectedPoint();pointMapTools.hidden=!pointMapEditing||!p;if(!pointMapTools.hidden){$('pointMapTitle').textContent=v.label+' · WP '+pointNumber+' · '+p.t.toFixed(2)+' s';$('pointMapPrevious').disabled=pointNumber<=1;$('pointMapNext').disabled=pointNumber>=getMotion().waypoints(v).length}}
function moveSelectedPointTo(x,y){if(!pointMapEditing)return false;const v=current();if(!v||v.id!==pointMapEditing.id)return false;const p=selectedPoint();if(!p)return false;try{state=UnfallPointEdit.edit(state,v.id,pointNumber,{x:clamp(x,0,state.w),y:clamp(y,0,state.h)},validate);pointDraft=null;return true}catch(e){status(e.message);return false}}
$('movePointOnMap').onclick=()=>{if(pointDraft&&!$('applyPoint').onclick())return;choosePoint();endPanMode();rulerActive=false;measureMode=false;$('rulerOverlay').hidden=true;$('paths').checked=true;showPanel('scene');if(!stage.classList.contains('map-expanded'))$('mapFullscreen').click();pointMapEditing={id:current().id};updatePointMapTools();status('WP '+pointNumber+': ziehen oder die neue Position antippen. Andere Punkte bleiben erhalten.')};
for(const [id,step]of [['pointMapPrevious',-1],['pointMapNext',1]])$(id).onclick=()=>{pointDraft=null;pointNumber=clamp(pointNumber+step,1,getMotion().waypoints(current()).length);choosePoint();updatePointMapTools()};
$('pointMapLeft').onclick=()=>{rotateSavedPoint(-5);updatePointMapTools()};$('pointMapRight').onclick=()=>{rotateSavedPoint(5);updatePointMapTools()};
$('pointMapDone').onclick=async()=>{pointMapEditing=null;pointMapTools.hidden=true;await leaveMap();showPanel('properties');pointEditor.open=true;syncPointEditor()};
$('collisionPush').onchange=()=>{if(recording)return;state.collisionResponse=$('collisionPush').checked?'push':'manual';if(state.collisionResponse==='push')state.collisions=true;seek(time);persist();status(state.collisionResponse==='push'?'Automatische Verschiebung ausdrücklich aktiviert.':'Vorgegebene Positionen und Winkel sind verbindlich. Keine automatische Verschiebung.')};
syncPointEditor();

// Dedicated map-first angle editor. Never focuses a text or number input.
const angleMapTools=uiNode('<section id="angleMapTools" class="angle-map-tools" hidden aria-label="Fahrzeugwinkel bearbeiten"><div class="angle-map-heading"><button id="anglePrevious" type="button" aria-label="Voriger Wegpunkt">◀ WP</button><b id="angleMapTitle"></b><button id="angleNext" type="button" aria-label="Nächster Wegpunkt">WP ▶</button></div><div class="angle-map-value"><label for="angleSlider">Fahrzeugwinkel</label><output id="angleMapValue" for="angleSlider">0°</output></div><input id="angleSlider" type="range" min="-180" max="180" step="1" value="0" aria-label="Fahrzeugwinkel"><div class="angle-map-actions"><button type="button" data-angle-step="-15">−15°</button><button type="button" data-angle-step="-5">−5°</button><button type="button" id="angleZero">0°</button><button type="button" data-angle-step="5">+5°</button><button type="button" data-angle-step="15">+15°</button></div><button id="angleDone" type="button" class="primary full">✓ Fertig</button></section>');
stage.append(angleMapTools);
let angleEditing=null,angleDirty=false;
const normalAngle=a=>((a%360)+540)%360-180;
function anglePoint(){const v=current();return selectedPoint()||(v&&!v.parentId&&v.keys.length===1?{p:v.keys[0],t:v.keys[0].t,unplaced:true}:null);}
function updateAngleEditor(){
 const v=current(),p=anglePoint();if(!angleEditing||!v||v.id!==angleEditing||!p)return;
 const m=getMotion(),a=normalAngle((m.basePose||m.pose)(v,p.t).a);
 $('angleSlider').value=String(Math.round(a));$('angleMapValue').textContent=Number(a.toFixed(2))+'°';
 $('angleMapTitle').textContent=v.label+(p.unplaced?' · Startposition':' · WP '+pointNumber);$('anglePrevious').disabled=pointNumber<=1;$('angleNext').disabled=pointNumber>=m.waypoints(v).length;
}
function saveAngleGesture(){if(angleDirty){angleDirty=false;persist();}}
function closeAngleEditor(){saveAngleGesture();angleEditing=null;angleMapTools.hidden=true;stage.classList.remove('angle-editing');}
function centerAngleVehicle(){if(!angleEditing)return;const v=current(),p=anglePoint();if(v&&p)centerMapVehicle(v,p.t,angleMapTools);}
function centerMapVehicle(v,t,tools){
 const {w,h,cw,ch}=bounds();if(!w||!h||!cw||!ch)return;
 const poseNow=pose(v,t),scale=cw/state.w,side=matchMedia('(orientation:landscape) and (max-height:500px)').matches;
 const aw=side?Math.max(80,w-tools.offsetWidth-16):w,ah=side?h:Math.max(80,h-tools.offsetHeight-60);
 const z=Math.min(view.min*V.MAX_ZOOM,Math.max(view.z,Math.min(aw*.40,ah*.42)/(Math.max(v.l,v.w)*scale)));
 view={...view,z,x:aw/2-poseNow.x*scale*z,y:(side?ah*.58:ah*.55)-poseNow.y*(ch/state.h)*z};paintView();
}
function openAngleEditor(){
 if(recording||!current()||current().parentId)return;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 pointDraft=null;syncPointEditor();const p=anglePoint();if(!p)return;
 clearMapGesture();endPanMode();routeEditing=false;chosenPoint=null;rulerActive=false;measureMode=false;$('rulerOverlay').hidden=true;
 if(!UnfallPhotos.layer(state,'vehicles')){state.layers={...(state.layers||{}),vehicles:true};persist();}
 showPanel('scene');stage.classList.add('map-expanded','angle-editing');document.body.classList.add('map-open');
 angleEditing=current().id;angleMapTools.hidden=false;seek(p.t);updateAngleEditor();updateMapExit();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(angleEditing){fitView();centerAngleVehicle();}}));
}
function changeAngle(value){
 if(!angleEditing||recording||current()?.id!==angleEditing)return;
 const v=current(),p=anglePoint();if(!p)return;
 try{
  const a=normalAngle(Number(value)),m=getMotion(),old=normalAngle((m.basePose||m.pose)(v,p.t).a);
  if(!Number.isFinite(a)||Math.abs(UnfallMotion.delta(old,a))<1e-8)return;
  if(p.unplaced){const next={...state,vehicles:state.vehicles.map(x=>x.id===v.id?{...x,auto:false,orientationMode:'manual',keys:[{...x.keys[0],a}]}:x)};validate(next);state=next;}else state=UnfallPointEdit.edit(state,v.id,pointNumber,{x:p.p.x,y:p.p.y,a},validate);
  angleDirty=true;pointDraft=null;seek(p.t);$('angleMapValue').textContent=Number(a.toFixed(2))+'°';
 }catch(e){status(e.message);updateAngleEditor();}
}
$('angleSlider').oninput=e=>changeAngle(e.target.value);
$('angleSlider').onchange=()=>{saveAngleGesture();updateAngleEditor();};
for(const b of angleMapTools.querySelectorAll('[data-angle-step]'))b.onclick=()=>{const v=current(),p=anglePoint();if(!v||!p)return;const m=getMotion();changeAngle((m.basePose||m.pose)(v,p.t).a+Number(b.dataset.angleStep));saveAngleGesture();updateAngleEditor();};
$('angleZero').onclick=()=>{changeAngle(0);saveAngleGesture();updateAngleEditor();};
for(const [id,d]of [['anglePrevious',-1],['angleNext',1]])$(id).onclick=()=>{saveAngleGesture();const v=current();if(!v)return;pointNumber=clamp(pointNumber+d,1,getMotion().waypoints(v).length);pointDraft=null;const p=selectedPoint();if(p){seek(p.t);updateAngleEditor();centerAngleVehicle();}};
$('angleDone').onclick=()=>leaveMap();
$('openAngleEditor').onclick=openAngleEditor;
const originalPointSync=syncPointEditor;
syncPointEditor=function(){originalPointSync();$('openAngleEditor').disabled=$('pointAngle').disabled;$('pointAngleDisplay').textContent=($('pointAngle').value||'0')+'°';};
syncPointEditor();

const sizeMapTools=uiNode('<section id="sizeMapTools" class="angle-map-tools size-map-tools" hidden aria-label="Fahrzeuggröße bearbeiten"><b id="sizeMapTitle"></b><div class="angle-map-value"><label for="lengthSlider">Länge</label><output id="lengthDisplay" for="lengthSlider"></output></div><div class="size-control"><button type="button" data-size="length" data-step="-1">−</button><input id="lengthSlider" type="range" aria-label="Fahrzeuglänge"><button type="button" data-size="length" data-step="1">+</button></div><div class="angle-map-value"><label for="widthSlider">Breite</label><output id="widthDisplay" for="widthSlider"></output></div><div class="size-control"><button type="button" data-size="width" data-step="-1">−</button><input id="widthSlider" type="range" aria-label="Fahrzeugbreite"><button type="button" data-size="width" data-step="1">+</button></div><button id="sizeDone" type="button" class="primary full">✓ Fertig</button></section>');
stage.append(sizeMapTools);
let sizeEditing=null,sizeDirty=false;
function sizeSpec(axis,v){
 const metric=!!state.metersPerPixel,value=metric?v[axis+'Meters']:v[axis==='length'?'l':'w'];
 const min=metric?.1:axis==='length'?12:8,max=metric?60:axis==='length'?500:220,step=metric?.01:1;
 return {value,min,max,step,unit:metric?' m':' px'};
}
function updateSizeEditor(boundsToo=false){
 const v=current();if(!sizeEditing||v?.id!==sizeEditing)return;
 $('sizeMapTitle').textContent=v.label+' · Fahrzeuggröße';
 for(const axis of ['length','width']){const spec=sizeSpec(axis,v),el=$(axis+'Slider');if(boundsToo){el.min=spec.min;el.max=spec.max;el.step=spec.step;}el.value=String(spec.value);$(axis+'Display').textContent=Number(spec.value.toFixed(2)).toLocaleString('de-DE')+spec.unit;}
}
function saveSizeGesture(){if(sizeDirty){sizeDirty=false;persist();}}
function closeSizeEditor(){saveSizeGesture();sizeEditing=null;sizeMapTools.hidden=true;stage.classList.remove('angle-editing');}
function changeSize(axis,value){
 const v=current();if(!sizeEditing||recording||v?.id!==sizeEditing)return;
 const spec=sizeSpec(axis,v),n=Number(value);if(!Number.isFinite(n))return;
 const valueNext=clamp(Math.round(n/spec.step)*spec.step,spec.min,spec.max);
 if(Math.abs(valueNext-spec.value)<1e-8)return;
 if(state.metersPerPixel)v[axis+'Meters']=valueNext;else v[axis==='length'?'l':'w']=valueNext;
 sizeDirty=true;seek(time);updateSizeEditor();
}
function openSizeEditor(){
 if(recording||!current())return;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 clearMapGesture();endPanMode();routeEditing=false;chosenPoint=null;rulerActive=false;measureMode=false;$('rulerOverlay').hidden=true;
 if(!UnfallPhotos.layer(state,'vehicles')){state.layers={...(state.layers||{}),vehicles:true};persist();}
 showPanel('scene');stage.classList.add('map-expanded','angle-editing');document.body.classList.add('map-open');
 sizeEditing=current().id;sizeMapTools.hidden=false;seek(time);updateSizeEditor(true);updateMapExit();
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(sizeEditing){fitView();centerMapVehicle(current(),time,sizeMapTools);}}));
}
for(const axis of ['length','width']){const el=$(axis+'Slider');el.oninput=()=>changeSize(axis,el.value);el.onchange=()=>{saveSizeGesture();updateSizeEditor();};}
for(const b of sizeMapTools.querySelectorAll('[data-size]'))b.onclick=()=>{const axis=b.dataset.size,v=current();if(!v)return;const spec=sizeSpec(axis,v);changeSize(axis,spec.value+Number(b.dataset.step)*spec.step);saveSizeGesture();};
$('sizeDone').onclick=()=>leaveMap();
