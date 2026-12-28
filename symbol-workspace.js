/* SPDX-License-Identifier: GPL-3.0-or-later
 * Compact original icon workspace. Existing controls and event handlers are retained.
 */
'use strict';
(()=>{
const paths={
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 ruler:'M3 15 15 3l6 6L9 21zM7 11l3 3m1-7 3 3m1-7 3 3',
 route:'M5 17h7a4 4 0 0 0 0-8h-1a3 3 0 0 1 0-6h5M5 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4M18 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
 undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12',
 redo:'M15 5l5 5-5 5m5-5H10a6 6 0 0 0 0 12',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8z',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 close:'m6 6 12 12M18 6 6 18',
 pan:'M8 13V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v9a5 5 0 0 1-5 5h-3a5 5 0 0 1-4-2l-5-6a2 2 0 0 1 3-2z',
 play:'m9 4 12 8-12 8z',pause:'M8 5v14m8-14v14',
 start:'M5 5v14m14-14L8 12l11 7z',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
 vehicle:'m5 10 2-5h10l2 5M3 10h18v7H3zM5 17v3m14-3v3M6 13h2m8 0h2',
 settings:'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4',
 points:'M5 5h14v14H5zM5 5l14 14m0-14L5 19M3 3h4v4H3zm14 0h4v4h-4zM3 17h4v4H3zm14 0h4v4h-4z',
 traffic:'M9 2h6a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM12 6h.01M12 12h.01M12 18h.01',
 check:'m4 12 5 5 11-11',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6',help:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M9 9a3 3 0 1 1 4 3l-1 1v1m0 3h.01',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 crop:'M4 2v18h18M2 4h18v18',edit:'m4 20 1-6L17 2l5 5L10 19z',
 folder:'M3 5h7l3 3h8v12H3z'
};
function iconURL(name){return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>')+'")';}
function icon(el,name,label){el.classList.add('workspace-icon');el.style.setProperty('--workspace-icon',iconURL(name));el.setAttribute('aria-label',label);el.title=label;return el}
function dynamic(id,name,alternate,label,other,condition){const b=$(id),refresh=()=>icon(b,condition()?alternate:name,condition()?other:label);refresh();new MutationObserver(refresh).observe(b,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});}
const toolbar=document.querySelector('.toolbar'),mapLabel=$('map').closest('label');
toolbar.classList.add('quick-workspace-tools');toolbar.setAttribute('aria-label','Direkte Werkzeuge');
icon(mapLabel,'map','Kartenbild laden');$('map').setAttribute('aria-label','Kartenbild laden');
mapLabel.tabIndex=0;mapLabel.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('map').click()}});
for(const [id,name,label] of [['scaleScanQuick','ruler','Kartenmaßstab erkennen'],['undo','undo','Rückgängig'],['redo','redo','Wiederholen'],['precisionRouteOpen','route','Fahrweg präzise setzen'],['zoomOut','minus','Karte verkleinern'],['zoomIn','plus','Karte vergrößern'],['zoomFit','fit','Ganze Karte anzeigen'],['closeMap','close','Große Karte schließen'],['mapTraffic','traffic','Zeichen und Ampeln'],['mapEditVehicle','settings','Fahrzeug anpassen'],['start','start','Zum Szenenbeginn'],['showVehicles','eye','Fahrzeuge sichtbar machen'],['editVehicle','settings','Fahrzeug anpassen'],['scaleScanClose','close','Maßstabserkennung schließen'],['scaleScanPlus','plus','Maßstabsbild vergrößern'],['scaleScanMinus','minus','Maßstabsbild verkleinern'],['scaleScanFit','fit','Ganzes Maßstabsbild zeigen'],['scaleScanCenter','crop','Balken vergrößern'],['scaleScanSearch','search','Balken unten suchen'],['scaleScanAll','map','Ganzes Bild durchsuchen'],['scaleScanManual','edit','Endpunkte selbst setzen'],['help','help','Anleitung'],['install','download','App installieren']])icon($(id),name,label);
dynamic('play','play','pause','Abspielen','Pause',()=>playing);
dynamic('panView','pan','pan','Karte verschieben','Karte verschieben beenden',()=>pan);
dynamic('mapFullscreen','full','close','Große Karte öffnen','Große Karte schließen',()=>stage.classList.contains('map-expanded'));
dynamic('mapDrawRoute','route','check','Fahrweg zeichnen oder bearbeiten','Fahrweg fertig',()=>routeEditing);
dynamic('showWaypoints','points','points','Bewegungspunkte einblenden','Bewegungspunkte ausblenden',()=>$('showWaypoints').getAttribute('aria-pressed')==='true');
toolbar.append($('precisionRouteOpen'));
const add=document.createElement('button');add.id='quickAddActor';add.type='button';icon(add,'vehicle','Beteiligten hinzufügen');add.onclick=()=>{showPanel('vehicles');$('catalogSearch').scrollIntoView({block:'center'});};toolbar.append(add);
const statusField=document.createElement('span');statusField.className='quick-scale-state';statusField.setAttribute('role','status');toolbar.append(statusField);
const previousSync=sync;
sync=function(){previousSync();refreshScale()};
function refreshScale(){const has=Number.isFinite(state.metersPerPixel)&&state.metersPerPixel>0;statusField.textContent=has?(state.metersPerPixel*100).toLocaleString('de-DE',{maximumFractionDigits:2})+' m / 100 px':'Maßstab offen';statusField.classList.toggle('calibrated',has);add.disabled=recording;}
refreshScale();
const timeSettings=uiNode('<details class="compact-time-settings"><summary>Zeit &amp; Tempo</summary><div></div></details>');
for(const id of ['duration','playbackRate'])timeSettings.lastElementChild.append($(id).closest('label'));
$('playbackPanel').append(timeSettings);
const d=$('scaleScanDialog'),confirm=$('scaleScanConfirmed').closest('label'),apply=$('scaleScanApply'),foot=uiNode('<div class="scale-scan-footer"></div>'),head=d.querySelector('.sight-head'),body=uiNode('<div class="scale-scan-body"></div>');
for(const node of [...d.children])if(![head,confirm,apply].includes(node))body.append(node);
d.append(body,foot);foot.append(confirm,apply);confirm.lastChild.textContent=' Balken, Wert und Einheit geprüft';apply.textContent='✓ Maßstab übernehmen';
const options=uiNode('<details class="scale-scan-options" open><summary>Erkennung &amp; Korrektur</summary></details>');
// Controls remain reachable without scrolling past the fixed confirmation.
const status=$('scaleScanStatus');status.after(options);
for(const node of [$('scaleScanSearch').parentElement,$('scaleScanCandidates').closest('label'),$('scaleScanManual').parentElement,$('scaleScanAdjust'),$('scaleScanValue').closest('.sight-settings')])options.append(node);
const hints=uiNode('<details class="scale-scan-hint"><summary>Hinweise zur Prüfung</summary></details>');
body.querySelectorAll('.sight-note').forEach(p=>{if(p!==status)hints.append(p)});body.append(hints);
const opened=new MutationObserver(()=>{if(d.open){body.scrollTop=0;options.open=true}});opened.observe(d,{attributes:true,attributeFilter:['open']});
document.body.classList.add('symbol-workspace-ready');
})();
