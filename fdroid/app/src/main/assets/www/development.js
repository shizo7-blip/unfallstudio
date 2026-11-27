/* SPDX-License-Identifier: GPL-3.0-or-later
 * Unfallstudio — IN ENTWICKLUNG / DEVELOPMENT BUILD
 * This source marker and the visible export watermark identify development builds.
 * They are informational, not copy protection or an additional license condition.
 */
'use strict';
const UnfallDevelopment=Object.freeze({version:'4.3-dev',status:'IN ENTWICKLUNG',watermark:'IN ENTWICKLUNG · Unfallstudio'});
function developmentWatermark(g){const W=g.canvas.width,H=g.canvas.height,size=Math.max(10,Math.min(18,W/48));g.save();g.setTransform(1,0,0,1,0,0);g.font='bold '+size+'px system-ui';g.textAlign='right';g.textBaseline='bottom';const width=Math.min(W-16,g.measureText(UnfallDevelopment.watermark).width+18);g.fillStyle='#142c35df';g.fillRect(W-width-8,H-size-19,width,size+13);g.fillStyle='#ffe5ab';g.fillText(UnfallDevelopment.watermark,W-16,H-12,Math.max(1,W-32));g.restore()}
const developmentRender=render;render=function(g=ctx,t=time,edit=true){developmentRender(g,t,edit);developmentWatermark(g)};
const developmentDriverDraw=UnfallDriver.draw;UnfallDriver.draw=function(g,...args){const result=developmentDriverDraw(g,...args);developmentWatermark(g);return result};
const badge=document.createElement('span');badge.className='development-badge';badge.textContent='IN ENTWICKLUNG';document.querySelector('.brand').append(badge);
const note=document.createElement('p');note.className='development-note';note.textContent='Entwicklungsfassung: Eingaben, Maßstab und Ergebnisse prüfen. Regelmäßig eine eigene Projektdatei sichern. Keine automatische sachverständige Unfallberechnung.';document.querySelector('.intro').after(note);
document.title='Unfallstudio · In Entwicklung';render();
