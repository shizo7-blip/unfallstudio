/* SPDX-License-Identifier: GPL-3.0-or-later
 * Focused workspace layout. Existing controls, IDs and handlers are moved, not cloned.
 */
'use strict';
(()=>{
const workspace=document.querySelector('.workspace'),routeBar=document.querySelector('.routebar');
const playbackPanel=uiNode('<section id="playbackPanel" class="playback-panel" aria-label="Wiedergabe und Zeitachse"><div class="playback-heading"><b id="playbackHeading">Szene abspielen</b><span>Gemeinsame Szenenzeit</span></div></section>');
stage.after(playbackPanel);
for(const node of [document.querySelector('.transport'),$('timeline'),$('lightRangeTrack'),document.querySelector('.ticks')])if(node)playbackPanel.append(node);
const timePoints=uiNode('<details id="timelinePoints" class="timeline-points"><summary>Wegpunkte auf der Zeitachse</summary></details>');timePoints.append($('keyframes'));playbackPanel.append(timePoints);
$('start').textContent='Zum Start';$('start').setAttribute('aria-label','Zum Szenenbeginn');$('timeline').setAttribute('aria-label','Szenenzeit unter der Karte');
const contextPanel=uiNode('<section id="sceneContext" class="scene-context" aria-label="Aktiver Beteiligter"></section>');playbackPanel.after(contextPanel);contextPanel.append(document.querySelector('.scene-selection'));contextPanel.append($('waypointSummary'));contextPanel.append($('showWaypoints'));const precisionEntry=uiNode('<button id="precisionRouteOpen" type="button" class="primary">⊕ Fahrweg präzise setzen</button>');stage.after(precisionEntry);precisionEntry.onclick=openPrecisionRoute;precisionRefresh();
const routeTools=uiNode('<section id="routeEditorTools" class="route-editor-tools"><h3>Fahrweg bearbeiten</h3><p class="note">Fahrzeug wählen. Punkte direkt auf der Karte setzen oder verschieben.</p><div class="route-actions"></div></section>');
$('editor').before(routeTools);const routeActions=routeTools.querySelector('.route-actions');
for(const node of [$('routeEdit'),$('routeTool'),$('routeSegment').closest('label'),$('deleteWaypoint'),$('routeInfo')])routeActions.append(node);
const recordingFold=uiNode('<details id="recordingTools" class="setting-fold"><summary>Bewegung mit Finger oder Maus aufnehmen</summary></details>');recordingFold.append($('startTake'));recordingFold.append(document.querySelector('.take-help'));routeTools.append(recordingFold);
// The existing editor has the same recording action. Keep one visible entry point.
$('editorTake').hidden=true;$('deleteVehicle').hidden=true;
const mapTools=uiNode('<details id="sceneTools" class="scene-extra"><summary>Karte, Fotos &amp; Dokumentation</summary><div class="scene-tool-actions"></div></details>');routeBar.before(mapTools);const sceneActions=mapTools.querySelector('.scene-tool-actions');
for(const id of ['driverView','vehicleNotes','scenePhotos','openTraffic','buildingsButton','collisionPlanButton'])sceneActions.append($(id));
const movedLegend=$('mapLegend');if(movedLegend)mapTools.append(movedLegend);const workspaceCloseLegend=closeMapLegend;closeMapLegend=function(){workspaceCloseLegend();mapTools.append($('mapLegend'))};const measures=routeBar.querySelector('.scene-extra');if(measures)mapTools.append(measures);routeBar.hidden=true;
// Project operations are kept together; downloads stay reachable after saving.
const exportFold=document.querySelector('.export-fold');document.querySelector('.exportbar').append($('png'));exportFold.id='projectExport';$('projectPanel').append(exportFold);$('projectPanel').append($('download'));
const movePanel=showPanel;showPanel=function(panel){movePanel(panel);document.body.classList.add('organized-workspace');playbackPanel.dataset.panel=panel;$('playbackHeading').textContent=panel==='properties'?'Bewegung prüfen':panel==='lights'?'Beleuchtung prüfen':'Szene abspielen';timePoints.open=panel==='properties';mapTools.hidden=panel!=='scene';contextPanel.hidden=panel==='project';if(typeof scheduleFit==='function')scheduleFit()};
showPanel(mobilePanel);

})();
