/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 const server=http.createServer(async(req,res)=>{
  try{const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'
   ?'/index.html':new URL(req.url,'http://localhost').pathname));if(!p.startsWith(root+path.sep))throw Error('invalid path');
   const data=await fs.readFile(p);res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});res.end(data);
  }catch(e){res.writeHead(404);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  for(const viewport of [{width:1280,height:900},{width:393,height:851}]){
   const context=await browser.newContext({viewport,hasTouch:viewport.width<500,isMobile:viewport.width<500,deviceScaleFactor:viewport.width<500?2.75:1});const page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});
   const menu=async(group,command)=>{const direct=page.locator('#classicMenu [data-menu="'+group+'"]');if(await direct.count())await direct.click();else {await page.locator('#classicMenu [data-menu="more"]').click();await page.locator('#classicMenuDropdown [data-menu="'+group+'"]').click();}await page.locator('#classicMenuDropdown [data-command="'+command+'"]').click();};
   // Every generated alpha-isolated sprite must load and render from local assets.
   const artwork=await page.evaluate(async()=>{const loaded=await UnfallCarArt.ready;const result=[];for(const m of UnfallCarCatalog.models){const canvas=document.createElement('canvas');canvas.width=360;canvas.height=240;const g=canvas.getContext('2d');const v={...UnfallCarCatalog.create(m.id,'#d76a46'),l:240,w:240*m.widthMm/m.lengthMm};const draw=UnfallCarArt.draw(g,v,{x:180,y:120,a:0});result.push({id:m.id,draw,visible:g.getImageData(180,120,1,1).data[3]>0,transparent:g.getImageData(2,2,1,1).data[3]===0});}return {loaded,result};});
   assert.equal(artwork.loaded.length,5);assert.ok(artwork.loaded.every(x=>x.loaded));assert.equal(artwork.result.length,52);assert.ok(artwork.result.every(x=>x.draw&&x.visible&&x.transparent));
   // All previous menus remain reachable via the five-destination dock.
   const dock=page.locator('#classicMenu'),sheet=page.locator('#classicMenuDropdown');
   assert.equal(await dock.locator('> button').count(),5);
   assert.ok(await page.locator('body').evaluate(el=>el.classList.contains('symbol-workspace-ready')),'compact workspace must initialize');
   for(const id of ['scaleScanQuick','quickAddActor','precisionRouteOpen','zoomIn','zoomOut','play','start']){
    const b=page.locator('#'+id);assert.ok(await b.isVisible(),id+' must be visible');assert.ok(await b.getAttribute('aria-label'),id+' accessible name');const r=await b.boundingBox();assert.ok(r.width>=43&&r.height>=43,id+' touch target');
   }
   const dockBox=await dock.boundingBox();assert.ok(dockBox.y+dockBox.height<=viewport.height+1&&dockBox.y>viewport.height-100);
   await dock.locator('[data-menu="start"]').click();assert.ok(await sheet.locator('[data-command="save"]').isVisible());
   await page.keyboard.press('Escape');assert.ok(await sheet.isHidden());
   assert.equal(await dock.locator('[data-menu="start"]').evaluate(el=>document.activeElement===el),true);
   await dock.locator('[data-menu="route"]').click();assert.ok(await sheet.locator('[data-command="append"]').isDisabled());
   await dock.locator('[data-menu="more"]').click();assert.deepEqual(await sheet.locator('[data-menu]').evaluateAll(els=>els.map(e=>e.dataset.menu)),['edit','map','analysis','docs','export','view']);
   for(const g of ['edit','map','analysis','docs','export','view']){await sheet.locator('[data-menu="'+g+'"]').click();assert.ok(await sheet.locator('[data-command]').count()>0);await sheet.locator('.tile-menu-back').click();}
   await sheet.locator('.tile-menu-close').click();assert.ok(await sheet.isHidden());
   await dock.locator('[data-menu="vehicle"]').click();const panelBox=await sheet.boundingBox();assert.ok(panelBox.x>=0&&panelBox.y>=0&&panelBox.x+panelBox.width<=viewport.width+1&&panelBox.y+panelBox.height<=dockBox.y);
   await sheet.locator('[data-command="notes"]').scrollIntoViewIfNeeded();assert.ok(await sheet.locator('[data-command="notes"]').isDisabled());
   await dock.locator('[data-menu="scene"]').click();assert.ok(await sheet.isHidden());
   await page.locator('#mapFullscreen').click();assert.ok(await dock.isHidden());await page.locator('#closeMap').click();assert.ok(await dock.isVisible());
   console.log('Tile navigation passed: all categories, disabled commands, scrolling, keyboard and fullscreen');
   await menu('analysis','inverse');
   const dialog=page.locator('#inverseCrashDialog');
   assert.ok(await dialog.isVisible(),'inverse dialog must be visible');
   await dialog.locator('[data-search]').click();
   await dialog.locator('[data-results] fieldset').first().waitFor({state:'visible',timeout:15000});
   assert.ok(await dialog.locator('[data-sketch]').isVisible(),'collision sketch must be visible');
   assert.match(await dialog.locator('[data-status]').innerText(),/Rasterpositionen/);
   await dialog.locator('[data-i="da"]').fill('0');
   await dialog.locator('[data-search]').click();
   assert.match(await dialog.locator('[data-status]').innerText(),/Bereich/);
   await dialog.locator('[data-close]').click();
   // Raster sources: transparent PNG, JPEG, WebP and a minimal 24-bit BMP.
   const raster=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=12;c.height=6;const g=c.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,6,6);g.fillStyle='#0000ff';g.fillRect(6,0,6,6);return ['image/png','image/jpeg','image/webp'].map(type=>c.toDataURL(type).split(',')[1]);});
   const bmp=Buffer.alloc(62);bmp.write('BM');bmp.writeUInt32LE(62,2);bmp.writeUInt32LE(54,10);bmp.writeUInt32LE(40,14);bmp.writeInt32LE(2,18);bmp.writeInt32LE(1,22);bmp.writeUInt16LE(1,26);bmp.writeUInt16LE(24,28);bmp.writeUInt32LE(8,34);bmp.set([0,0,255,255,0,0,0,0],54);
   const files=[{name:'car.png',mimeType:'image/png',buffer:Buffer.from(raster[0],'base64')},{name:'car.jpg',mimeType:'image/jpeg',buffer:Buffer.from(raster[1],'base64')},{name:'car.webp',mimeType:'image/webp',buffer:Buffer.from(raster[2],'base64')},{name:'car.bmp',mimeType:'image/bmp',buffer:bmp},{name:'car.gif',mimeType:'image/gif',buffer:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')}];
   for(const [i,file] of files.entries()){
    await menu('vehicle','image');await page.locator('#vehicleImageFile').setInputFiles(file);
    await page.locator('#vehicleImageTarget').selectOption('new');
    if(i===0)await page.locator('#vehicleImageFront').selectOption('up');
    await page.locator('#vehicleImageApply').click();
    await page.locator('#vehicleImageDialog').waitFor({state:'hidden',timeout:15000});
    assert.equal(await page.evaluate(()=>state.vehicles.length),i+1);
   }
   const imageCheck=await page.evaluate(async()=>{const v=state.vehicles[0],im=await imageLoad(v.customImage);const c=document.createElement('canvas');c.width=120;c.height=100;const g=c.getContext('2d');const ok=UnfallVehicleImages.draw(g,{...v,l:40,w:20},{x:60,y:50,a:90});return {w:im.width,h:im.height,ok,inside:g.getImageData(60,60,1,1).data[3],outside:g.getImageData(75,50,1,1).data[3]};});
   assert.deepEqual(imageCheck,{w:6,h:12,ok:true,inside:255,outside:0});
   await menu('vehicle','size');await page.locator('#sizeMapTools').waitFor({state:'visible'});
   const touch=viewport.width<500,press=async locator=>{if(touch)await locator.tap();else await locator.click();};
   const safe=async panel=>{await page.waitForFunction(id=>{const p=document.getElementById(id).getBoundingClientRect(),r=c.getBoundingClientRect(),v=current(),q=pose(v,time),x=r.left+q.x*r.width/state.w,y=r.top+q.y*r.height/state.h;return p.top>=0&&p.bottom<=innerHeight+1&&x>=0&&x<=innerWidth&&y>=0&&y<p.top&&!(document.activeElement?.matches('input:not([type=range]):not([type=hidden]),textarea'));},panel);};
   await safe('sizeMapTools');
   const original=await page.evaluate(()=>[current().l,current().w]);
   await press(page.locator('#sizeMapTools [data-size="length"][data-step="1"]'));
   assert.deepEqual(await page.evaluate(()=>[current().l,current().w]),[original[0]+1,original[1]]);
   await press(page.locator('#sizeMapTools [data-size="width"][data-step="-1"]'));
   assert.deepEqual(await page.evaluate(()=>[current().l,current().w]),[original[0]+1,original[1]-1]);
   await press(page.locator('#sizeDone'));await page.locator('#sizeMapTools').waitFor({state:'hidden'});
   await menu('vehicle','angle');await page.locator('#angleMapTools').waitFor({state:'visible'});await safe('angleMapTools');
   assert.equal(await page.locator('#pointAngle').getAttribute('type'),'hidden');
   await press(page.locator('#angleMapTools [data-angle-step="15"]'));
   assert.equal(await page.evaluate(()=>current().keys[0].a),15);
   const slider=page.locator('#angleSlider'),box=await slider.boundingBox();
   if(touch)await page.touchscreen.tap(box.x+box.width*.72,box.y+box.height/2);else await slider.click({position:{x:box.width*.72,y:box.height/2}});
   assert.ok(await page.evaluate(()=>current().keys[0].a>30));
   assert.ok(await page.evaluate(()=>!document.activeElement?.matches('input:not([type=range]):not([type=hidden]),textarea')));
   await press(page.locator('#angleDone'));await page.locator('#angleMapTools').waitFor({state:'hidden'});
   if(touch){
    for(const small of [{width:320,height:568},{width:851,height:393}]){
     await page.setViewportSize(small);await dock.locator('[data-menu="vehicle"]').tap();
     const bounds=await sheet.boundingBox(),nav=await dock.boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=small.width+1&&bounds.y+bounds.height<=nav.y);
     await sheet.locator('[data-command="notes"]').scrollIntoViewIfNeeded();assert.ok(await sheet.locator('[data-command="notes"]').isVisible());
     await sheet.locator('.tile-menu-close').tap();assert.ok(await sheet.isHidden());
    }
    await page.setViewportSize({width:851,height:393});
    await menu('vehicle','size');await page.locator('#sizeMapTools').waitFor({state:'visible'});
    await page.waitForFunction(()=>{const p=$('sizeMapTools').getBoundingClientRect(),r=c.getBoundingClientRect(),q=pose(current(),time),x=r.left+q.x*r.width/state.w,y=r.top+q.y*r.height/state.h;return p.right<=innerWidth+1&&p.bottom<=innerHeight+1&&x>=0&&x<p.left&&y>=0&&y<innerHeight;});
    await press(page.locator('#sizeMapTools [data-size="width"][data-step="1"]'));
    await press(page.locator('#sizeDone'));await page.locator('#sizeMapTools').waitFor({state:'hidden'});
    await page.setViewportSize(viewport);
    console.log('Landscape touch editor passed');
   }
   console.log('Map-first vehicle editors passed: touch='+touch+'; map visible; independent dimensions; live angle; no editable text focus');
   await menu('edit','copy');await menu('edit','paste');await page.waitForFunction(()=>state.vehicles.length===6);
   await menu('edit','undo');await page.waitForFunction(()=>state.vehicles.length===5);
   await menu('edit','redo');await page.waitForFunction(()=>state.vehicles.length===6);
   await menu('route','move');assert.equal(await page.evaluate(()=>routeEditing&&routeTool==='move'),true);
   const snapshot=await page.evaluate(()=>JSON.stringify(state));
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.vehicles.length===6);
   assert.equal(await page.evaluate(()=>state.vehicles.filter(v=>v.customImage).length),6);
   page.once('dialog',d=>d.accept());await menu('start','new');await page.waitForFunction(()=>state.vehicles.length===0);
   await page.locator('#open').setInputFiles({name:'saved.json',mimeType:'application/json',buffer:Buffer.from(snapshot)});
   await page.waitForFunction(()=>state.vehicles.length===6);assert.ok(await page.evaluate(()=>UnfallVehicleImages.draw(ctx,state.vehicles[0],{x:100,y:100,a:0})));
   // Test actual saved light ranges and the common preview/export renderer.
   await page.evaluate(()=>{state.collisions=false;for(const [i,v]of state.vehicles.entries()){v.keys=[{t:0,x:150+i*160,y:220,a:0}];v.routeStarted=true;v.auto=false;}selected=state.vehicles[0].id;seek(0);});
   await menu('vehicle','lights');
   await page.locator('#rangeType').selectOption('indicator:hazard');await page.locator('#rangeFrom').fill('0.5');await page.locator('#rangeUntil').fill('1.5');await page.locator('#saveLightRange').click();
   await page.locator('#rangeType').selectOption('brake:true');await page.locator('#rangeFrom').fill('0.5');await page.locator('#rangeUntil').fill('1.5');await page.locator('#saveLightRange').click();
   await page.locator('#rangeType').selectOption('beam:low');await page.locator('#rangeFrom').fill('0.5');await page.locator('#rangeUntil').fill('1.5');await page.locator('#saveLightRange').click();
   const lightCheck=await page.evaluate(()=>{
    const v=state.vehicles[0],other=state.vehicles[1],t=.5,model=getMotion(),p=model.pose(v,t),lamps=UnfallTraffic.lampGeometry(v,t).lamps,amber=lamps.find(l=>l.kind==='indicator'),brake=lamps.find(l=>l.kind==='brake'),head=lamps.find(l=>l.kind==='head');
    const pixel=(g,l)=>Array.from(g.getImageData(Math.round(p.x+l.x),Math.round(p.y+l.y),1,1).data).slice(0,3);
    const out=outputCanvas(state.w),g=out.getContext('2d');
    render(ctx,t,true);const preview=pixel(ctx,amber);
    render(g,t,false);const on=pixel(g,amber),red=pixel(g,brake),white=pixel(g,head);
    render(g,.85,false);const off=pixel(g,amber);
    render(g,1.5,false);const after=pixel(g,brake);
    return {visible:UnfallPhotos.layer(state,'vehicleLights'),count:v.lightRanges.length,other:UnfallTraffic.lampGeometry(other,t).lamps.length,preview,on,red,white,off,after};
   });
   assert.equal(lightCheck.visible,true);assert.equal(lightCheck.count,3);assert.equal(lightCheck.other,0);
   assert.deepEqual(lightCheck.preview,[255,171,0]);assert.deepEqual(lightCheck.on,[255,171,0]);assert.deepEqual(lightCheck.red,[255,37,55]);assert.deepEqual(lightCheck.white,[255,246,192]);assert.notDeepEqual(lightCheck.off,lightCheck.on);assert.notDeepEqual(lightCheck.after,lightCheck.red);
   await menu('vehicle','lights-visible');assert.equal(await page.evaluate(()=>UnfallPhotos.layer(state,'vehicleLights')),false);
   await menu('vehicle','lights-visible');assert.equal(await page.evaluate(()=>UnfallPhotos.layer(state,'vehicleLights')),true);
   console.log('Vehicle lights passed: scene-time blink, brake, headlamps, preview/export and independent vehicles');
   // Reported regression: replace two participants on a calibrated map.
   page.once('dialog',d=>d.accept());await menu('start','new');await page.waitForFunction(()=>state.vehicles.length===0);
   await menu('map','scale');await page.locator('#scaleRatio').fill('1:3000');await page.locator('#applyRatio').click();await page.waitForFunction(()=>Math.abs(state.metersPerPixel-.79375)<1e-8);
   assert.match(await page.locator('#scaleMeters').getAttribute('placeholder'),/Entfernung in Metern/);
   await page.evaluate(()=>{state.layers={vehicles:false,vehicleSymbols:false,positionMarkers:true,waypoints:true};sync();render();persist();});
   async function addFromCatalog(index){
    await menu('vehicle','add');
    await press(page.locator('#catalog button').nth(index));
    await page.waitForFunction(()=>{const v=current();return !!v&&mobilePanel==='scene'&&UnfallPhotos.layer(state,'vehicles')&&stage.getBoundingClientRect().bottom>0&&previewLayout.some(p=>p.id===v.id&&p.enlarged&&p.l>=40&&p.w>=16);},null,{timeout:10000});
   }
   await addFromCatalog(0);await addFromCatalog(1);
   const oldIds=await page.evaluate(()=>state.vehicles.map(v=>v.id));
   await menu('vehicle','delete');await page.waitForFunction(()=>state.vehicles.length===1);
   await page.evaluate(()=>{selected=state.vehicles[0].id;sync();render();});
   await menu('vehicle','delete');await page.waitForFunction(()=>state.vehicles.length===0);
   await addFromCatalog(0);await addFromCatalog(1);
   const check=await page.evaluate(()=>{
    const v=current(),p=pose(v,time),out=outputCanvas(state.w),g=out.getContext('2d');
    render(ctx,time,true);render(g,time,false);
    const x=Math.round(p.x),y=Math.round(p.y);
    const a=Array.from(ctx.getImageData(x,y,1,1).data),b=Array.from(g.getImageData(x,y,1,1).data);
    return {ids:state.vehicles.map(v=>v.id),positions:state.vehicles.map(v=>[v.keys[0].x,v.keys[0].y]),scale:state.metersPerPixel,actual:state.vehicles.map(v=>[v.l,v.lengthMeters/state.metersPerPixel,v.w,v.widthMeters/state.metersPerPixel]),preview:a,export:b,routeStarted:v.routeStarted,icons:previewLayout.map(p=>({id:p.id,x:p.x,y:p.y,l:p.l,w:p.w,enlarged:p.enlarged})),notice:!previewNotice.hidden};
   });
   assert.equal(check.ids.length,2);assert.ok(check.ids.every(id=>!oldIds.includes(id)));
   assert.notDeepEqual(check.positions[0],check.positions[1]);assert.ok(Math.abs(check.scale-.79375)<1e-8);assert.equal(check.icons.length,2);assert.ok(check.notice);assert.ok(check.icons.every(p=>p.enlarged&&p.l>=40&&p.w>=16));assert.ok(Math.hypot(check.icons[0].x-check.icons[1].x,check.icons[0].y-check.icons[1].y)>30);
   assert.ok(check.actual.every(([l,ml,w,mw])=>l===ml&&w===mw));assert.equal(check.routeStarted,false);
   assert.deepEqual(check.preview,check.export,'route handle must not paint over the body center');
   await menu('route','finish');await page.locator('#zoomFit').click();await page.waitForFunction(()=>previewLayout.length===2&&previewLayout.every(v=>v.enlarged));
   // Screen overlay is separate from the map's original pixels, also during playback and after reload.
   const painted=await page.evaluate(()=>{render(ctx,time,false);const g=previewCanvas.getContext('2d'),d=previewCanvas.width/stage.clientWidth;return previewLayout.map(p=>g.getImageData(Math.round(p.x*d),Math.round(p.y*d),1,1).data[3]);});assert.ok(painted.every(a=>a>0));
   await page.locator('#canvas').scrollIntoViewIfNeeded();const clickProxy=await page.evaluate(()=>{const p=previewLayout.find(p=>p.id!==selected),r=stage.getBoundingClientRect();return {x:r.left+stage.clientLeft+p.x,y:r.top+stage.clientTop+p.y,id:p.id};});if(touch)await page.touchscreen.tap(clickProxy.x,clickProxy.y);else await page.mouse.click(clickProxy.x,clickProxy.y);assert.equal(await page.evaluate(()=>selected),clickProxy.id);
   // Side-impact and legacy toggles must not turn a vehicle into a point.
   const centred=await page.evaluate(()=>{state.layers={...state.layers,vehicleSymbols:false,positionMarkers:true};render(ctx,time,false);const g=previewCanvas.getContext('2d'),d=previewCanvas.width/stage.clientWidth;return previewLayout.map(p=>({centered:p.x===p.anchorX&&p.y===p.anchorY,visible:g.getImageData(Math.round(p.x*d),Math.round(p.y*d),1,1).data[3]>0}));});assert.equal(centred.length,2);assert.ok(centred.every(p=>p.centered&&p.visible));
   await page.evaluate(()=>{state.layers={...state.layers,vehicles:false};render();});assert.equal(await page.locator('#vehiclePreviewCanvas').getAttribute('data-count'),'0');
   await page.evaluate(()=>{$('showVehicles').click();});await page.waitForFunction(()=>previewLayout.length===2);await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.vehicles.length===2&&previewLayout.length===2);
   console.log('1:3000 scale: delete/re-add, overview/reset, distinct real vehicle symbols, selection, playback and reload preserve physical dimensions');
   // The offline make/model catalog inserts a drawn model with metric reference dimensions.
   await menu('vehicle','models');await page.locator('#carModelDialog').waitFor({state:'visible'});
   await page.locator('#carModelBrand').selectOption('Volkswagen');await page.locator('#carModelBody').selectOption('Kombi');await page.locator('#carModelSearch').fill('Golf');assert.equal(await page.locator('#carModelResults button').count(),1);await page.locator('#carModelBody').selectOption('Schrägheck');await page.locator('#carModelSearch').fill('Golf VIII');
   assert.equal(await page.locator('#carModelResults button').count(),1);
   assert.equal(await page.locator('[data-model-id="vw-golf-8"] canvas').getAttribute('data-artwork'),'photo');
   await page.locator('[data-model-id="vw-golf-8"]').click();
   await page.waitForFunction(()=>current()?.modelId==='vw-golf-8'&&previewLayout.some(p=>p.id===current().id));
   assert.deepEqual(await page.evaluate(()=>[current().lengthMeters,current().widthMeters]),[4.284,1.789]);
   assert.equal(await page.locator('#carModelDialog').isVisible(),false);
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.vehicles.some(v=>v.modelId==='vw-golf-8'));
   console.log('Make/model catalog: filter, select, scaled drawing and persistence');
   // Precision editing: one-handed pan, pinch, fixed crosshair, exact commits and no geometry changes from navigation.
   await page.evaluate(async()=>{await load({version:1,duration:10,w:1200,h:800,map:null,vehicles:[{id:'precise-car',type:'car',label:'Präzisionstest',l:60,w:30,color:'#3c80ac',auto:true,pathMode:'smooth',routeStarted:false,keys:[{t:0,x:600,y:400,a:0}]}],collisions:false});persist();});
   assert.ok(await page.locator('#precisionRouteOpen').isEnabled());
   await press(page.locator('#precisionRouteOpen'));
   await page.waitForFunction(()=>precisionRoute&&view.z>view.min*2&&stage.classList.contains('map-expanded'));
   const routeState=()=>page.evaluate(()=>JSON.stringify(current().keys));
   const crosshair=await page.locator('#precisionCrosshair').boundingBox(),aim={x:crosshair.x+crosshair.width/2,y:crosshair.y+crosshair.height/2};
   assert.ok(Math.abs(aim.x-viewport.width/2)<2&&Math.abs(aim.y-viewport.height/2)<2);
   const layoutSafe=async()=>page.evaluate(()=>{const a=$('precisionCrosshair').getBoundingClientRect(),b=$('precisionSet').getBoundingClientRect(),p=$('precisionPoint').getBoundingClientRect();return b.height>=48&&p.height>=48&&b.bottom<=innerHeight+1&&(p.top>a.bottom||p.left>a.right)});
   assert.ok(await layoutSafe());
   const before=await routeState();
   const dragAim=async(dx,dy)=>{
    const a=await page.locator('#precisionCrosshair').boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2;
    if(touch){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up();}
   };
   await dragAim(35,-25);assert.equal(await routeState(),before);
   if(touch){const b=await page.locator('#precisionSet').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-75,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();assert.equal(await routeState(),before);assert.equal(await page.evaluate(()=>current().routeStarted),false);}
   const startAim=await page.evaluate(()=>({...precisionRoute.anchor}));assert.ok(startAim.x<.5&&startAim.y>.5);
   await press(page.locator('#precisionSet'));await page.waitForFunction(()=>current().routeStarted,{},{timeout:5000}).catch(async e=>{throw Error('Start confirmation: '+JSON.stringify(await page.evaluate(()=>({hint:$('precisionHint').textContent,active:[...activePointers],anchor:precisionRoute?.anchor,point:precisionRoute?.point})))+' '+e.message)});
   const start=await page.evaluate(()=>({...current().keys[0]}));assert.ok(Math.abs(start.x-startAim.x*1200)<1e-6&&Math.abs(start.y-startAim.y*800)<1e-6);
   const beforeZoom=await routeState(),oldZoom=await page.evaluate(()=>view.z);
   if(touch){const cdp=await context.newCDPSession(page);const {x,y}=aim;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-25,y,id:1},{x:x+25,y,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-65,y,id:1},{x:x+65,y,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
   else await press(page.locator('#zoomIn'));
   assert.ok(await page.evaluate(old=>view.z>old,oldZoom));assert.equal(await routeState(),beforeZoom);
   await dragAim(-65,-25);await press(page.locator('#precisionSet'));
   await page.waitForFunction(()=>getMotion().waypoints(current()).length===2,{},{timeout:5000});
   const course=await page.evaluate(()=>{const v=current(),a=v.keys[0],b=v.keys[1];return Math.abs(UnfallMotion.delta(pose(v,0).a,Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI))});
   assert.ok(course<1e-6,'vehicle front follows route tangent');
   await page.locator('#precisionPoint').selectOption('1');await dragAim(20,15);
   const revised=await page.evaluate(()=>({...precisionRoute.anchor}));await press(page.locator('#precisionSet'));
   await page.waitForFunction(({x,y})=>Math.abs(current().keys[0].x-x*state.w)<1e-6&&Math.abs(current().keys[0].y-y*state.h)<1e-6,revised,{timeout:5000});
   const corrected=await routeState();await press(page.locator('#zoomFit'));assert.ok(await page.locator('#precisionCrosshair').isVisible());assert.equal(await routeState(),corrected);
   if(touch){for(const size of [{width:320,height:568},{width:851,height:393}]){await page.setViewportSize(size);await page.waitForFunction(()=>stage.clientWidth===innerWidth&&stage.clientHeight===innerHeight);assert.ok(await layoutSafe());}await page.setViewportSize(viewport);}
   await press(page.locator('#precisionDone'));assert.ok(await page.locator('#precisionCrosshair').isHidden());assert.ok(await dock.isVisible());assert.equal(await routeState(),corrected);
   assert.ok(await page.evaluate(()=>!document.body.classList.contains('map-open')&&!pan&&!routeEditing));
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>current()?.id==='precise-car');assert.equal(await routeState(),corrected);
   console.log('Precision path: pan, zoom/pinch, point placement, tangent, correction, fullscreen exit and reload passed; touch='+touch);
   // Time-distance analysis: exact known motion, calibrated units, pair separation, touch seeking, CSV, read-only scene.
   await page.evaluate(async()=>{const v=(id,x,end)=>({id,type:'car',label:id,l:40,w:20,lengthMeters:4,widthMeters:2,color:'#3c80ac',auto:true,pathMode:'linear',routeStarted:true,keys:[{t:0,x,y:100,a:0},{t:10,x:end,y:100,a:0}]});await load({version:1,duration:10,w:1200,h:800,map:null,vehicles:[v('Diagram A',100,1100),v('Diagram B',1100,100)],metersPerPixel:.1,collisions:true});persist()});
   await menu('analysis','time-distance');await page.locator('#tdCanvas').waitFor({state:'visible'});
   const chartState=()=>page.evaluate(()=>JSON.stringify(state));
   const originalChartState=await chartState();
   const chart=page.locator('#tdCanvas');assert.equal(await page.locator('#tdVehicles input:checked').count(),2);
   await page.locator('#tdSeek').evaluate(el=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}))});
   assert.equal(await page.evaluate(()=>time),5);assert.match(await page.locator('#tdReadout').innerText(),/50,00 m · 36,00 km\/h/);
   assert.match(await page.locator('#tdReadout').innerText(),/Mittelpunktsabstand\s+0,00 m/);
   await page.locator('#tdMetric').selectOption('speed');assert.ok(await chart.isVisible());
   await page.locator('#tdMetric').selectOption('separation');assert.ok(await chart.isVisible());
   await chart.scrollIntoViewIfNeeded();const cb=await chart.boundingBox(),chartX=cb.x+cb.width*.7,chartY=cb.y+cb.height*.5;
   if(touch)await page.touchscreen.tap(chartX,chartY);else await page.mouse.click(chartX,chartY);
   await page.waitForFunction(()=>time>6&&time<9);assert.equal(await page.evaluate(()=>time),Number(await chart.getAttribute('aria-valuenow')));
   await page.locator('#tdSource').selectOption('scene');assert.ok(await page.locator('#tdContacts').isVisible());
   await page.locator('#tdContacts button').first().click();assert.ok(await page.evaluate(()=>time>4&&time<5.1));
   assert.equal(await chartState(),originalChartState,'analysis must not modify project data');
   // The CSV download is provided by the existing platform export handler.
   const csvPromise=page.waitForEvent('download');await page.locator('#tdCsv').click();const csvFile=await csvPromise;assert.equal(csvFile.suggestedFilename(),'Unfallstudio-Zeit-Weg.csv');
   await page.evaluate(()=>{delete state.metersPerPixel;seek(time)});assert.match(await page.locator('#tdStatus').innerText(),/Kein Kartenmaßstab/);assert.match(await page.locator('#tdReadout').innerText(),/px\/s/);
   await page.evaluate(()=>{$('timeDistancePanel').open=false});
   console.log('Time-distance: known motion, pair separation, touch seek, contact seek, read-only data, CSV and missing scale passed; touch='+touch);
   // Calibrated sight line inspection: independent directions, moving occluder, manual project obstacle, CSV and persistence.
   await page.evaluate(async()=>{const v=(id,keys)=>({id,type:'car',label:id,l:40,w:20,lengthMeters:4,widthMeters:2,color:'#3c80ac',auto:true,pathMode:'linear',routeStarted:true,keys});await load({version:1,duration:10,w:1200,h:800,map:null,vehicles:[v('Sight A',[{t:0,x:100,y:100,a:0}]),v('Sight B',[{t:0,x:1000,y:100,a:180}]),v('Sight C',[{t:0,x:550,y:300,a:0},{t:5,x:550,y:100,a:0},{t:10,x:550,y:300,a:0}])],metersPerPixel:.1,collisions:false});persist()});
   await menu('analysis','sight-analysis');const sight=page.locator('#sightAnalysisDialog');await sight.waitFor({state:'visible'});
   await page.locator('#sightA').selectOption('Sight A');await page.locator('#sightB').selectOption('Sight B');
   const sightSeek=async t=>page.locator('#sightSeek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input',{bubbles:true}))},t);
   await sightSeek(0);assert.equal(await page.locator('#sightNowAB').getAttribute('data-state'),'free');assert.equal(await page.locator('#sightNowBA').getAttribute('data-state'),'free');
   await sightSeek(5);assert.equal(await page.locator('#sightNowAB').getAttribute('data-state'),'blocked');assert.match(await page.locator('#sightNowAB').innerText(),/Sight C/);assert.equal(await page.locator('#sightNowBA').getAttribute('data-state'),'blocked');
   await page.locator('#sightFirstAB').click();assert.equal(await page.evaluate(()=>time),0);
   await page.locator('#sightLookA').fill('180');await page.locator('#sightLookA').dispatchEvent('change');assert.equal(await page.locator('#sightNowAB').getAttribute('data-state'),'outside');assert.equal(await page.locator('#sightNowBA').getAttribute('data-state'),'free');
   await page.locator('#sightLookA').fill('0');await page.locator('#sightLookA').dispatchEvent('change');
   const st=page.locator('#sightTimeline');await st.scrollIntoViewIfNeeded();const stBox=await st.boundingBox();if(touch)await page.touchscreen.tap(stBox.x+stBox.width*.7,stBox.y+18);else await page.mouse.click(stBox.x+stBox.width*.7,stBox.y+18);await page.waitForFunction(()=>time>6&&time<9);await sightSeek(0);
   await page.locator('#sightObstaclePanel summary').click();await page.locator('#sightObstacleStart').click();
   const sm=page.locator('#sightMap');await sm.scrollIntoViewIfNeeded();await page.waitForFunction(()=>$('sightPlacementBar').getBoundingClientRect().width>0);
   // Test actual pointer placement in map-space, zoom and after zoom reset.
   await page.locator('#sightPlus').click();await page.locator('#sightFit').click();
   const place=async(x,y)=>{const b=await sm.boundingBox(),z=Math.min(b.width/1200,b.height/800),px=b.x+(b.width-1200*z)/2+x*z,py=b.y+(b.height-800*z)/2+y*z;if(touch)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py)};
   await place(400,60);await place(470,140);
   await page.locator('#sightObstacleSave').waitFor({state:'visible'});assert.equal(await page.locator('#sightObstacleSave').isEnabled(),true);await page.locator('#sightObstacleSave').click();
   await page.waitForFunction(()=>state.sightObstacles?.length===1);assert.equal(await page.locator('#sightNowAB').getAttribute('data-state'),'blocked');assert.match(await page.locator('#sightNowAB').innerText(),/Hecke/);
   assert.equal(await page.locator('#sightNowBA').getAttribute('data-state'),'blocked');
   const sightCsvPromise=page.waitForEvent('download');await page.locator('#sightCsv').click();assert.equal((await sightCsvPromise).suggestedFilename(),'Unfallstudio-Sichtfeld.csv');
   await page.locator('#sightClose').click();assert.ok(await sight.isHidden());
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.sightObstacles?.length===1&&state.vehicles.length===3);
   await menu('analysis','sight-analysis');await page.locator('#sightA').selectOption('Sight A');await page.locator('#sightB').selectOption('Sight B');assert.equal(await page.locator('#sightNowAB').getAttribute('data-state'),'blocked');
   await page.locator('#sightObstaclePanel summary').click();await page.locator('#sightObstacleDelete').click();assert.equal(await page.evaluate(()=>state.sightObstacles.length),0);assert.equal(await page.locator('#sightNowAB').getAttribute('data-state'),'free');
   await page.evaluate(()=>{delete state.metersPerPixel;seek(time)});assert.match(await page.locator('#sightStatus').innerText(),/maßstab/i);assert.ok(await page.locator('#sightCsv').isDisabled());
   await page.locator('#sightClose').click();
   console.log('Sight analysis: both directions, moving blocker, field angle, touch time jump, manual obstacle, CSV, reload and scale validation passed; touch='+touch);
   // Braking comparison from the planned sight-line reference; exact known stopping example and immutable project data.
   await page.evaluate(async()=>{const v=(id,keys)=>({id,type:'car',label:id,l:40,w:20,lengthMeters:4,widthMeters:2,color:'#3c80ac',auto:true,pathMode:'linear',routeStarted:true,keys});await load({version:1,duration:10,w:1200,h:800,map:null,vehicles:[v('Brake A',[{t:0,x:100,y:100,a:0},{t:10,x:1100,y:100,a:0}]),v('Brake B',[{t:0,x:650,y:100,a:180}])],metersPerPixel:.1,collisions:false});persist()});
   const originalBrakeState=await page.evaluate(()=>JSON.stringify(state));
   await menu('analysis','sight-analysis');await page.locator('#sightA').selectOption('Brake A');await page.locator('#sightB').selectOption('Brake B');
   const brakeTransfer=page.locator('#sightBrakeAB');assert.ok(await brakeTransfer.isEnabled());await brakeTransfer.click();
   const brakeDialog=page.locator('#avoidanceDialog');await brakeDialog.waitFor({state:'visible'});assert.ok(await page.locator('#sightAnalysisDialog').isHidden());
   assert.equal(await page.locator('#avoidA').inputValue(),'Brake A');assert.equal(await page.locator('#avoidB').inputValue(),'Brake B');assert.equal(Number(await page.locator('#avoidTrigger').inputValue()),0);assert.equal(Number(await page.locator('#avoidSpeed').inputValue()),36);assert.match(await page.locator('#avoidOrigin').innerText(),/Sichtfeld-Stichpunkt/);
   await page.locator('#avoidReaction').fill('1');await page.locator('#avoidDeceleration').fill('5');assert.ok(await page.locator('#avoidResults').isHidden());await page.locator('#avoidRun').click();
   await page.locator('#avoidResults').waitFor({state:'visible'});assert.equal(await page.locator('#avoidReactionDistance').innerText(),'10,00 m');assert.equal(await page.locator('#avoidBrakeDistance').innerText(),'10,00 m');assert.equal(await page.locator('#avoidStopDistance').innerText(),'20,00 m');assert.equal(await page.locator('#avoidStopTime').innerText(),'3,00 s');assert.match(await page.locator('#avoidStatus').innerText(),/kein Nachweis/);
   assert.match(await page.locator('#avoidBaseEvent').innerText(),/überdeckter Stichpunkt/);assert.match(await page.locator('#avoidVariantEvent').innerText(),/Keine Überdeckung/);
   await page.locator('#avoidJumpStop').click();assert.equal(await page.evaluate(()=>time),3);assert.equal(await page.locator('#avoidVariantSpeed').innerText(),'0,00 km/h');
   await page.locator('#avoidPlus').click();await page.locator('#avoidFit').click();
   const ac=page.locator('#avoidChart');await ac.scrollIntoViewIfNeeded();const ab=await ac.boundingBox();if(touch)await page.touchscreen.tap(ab.x+ab.width*.7,ab.y+ab.height*.5);else await page.mouse.click(ab.x+ab.width*.7,ab.y+ab.height*.5);await page.waitForFunction(()=>time>6&&time<9);assert.equal(await page.evaluate(()=>time),Number(await ac.getAttribute('aria-valuenow')));
   const brakeCsvPromise=page.waitForEvent('download');await page.locator('#avoidCsv').click();assert.equal((await brakeCsvPromise).suggestedFilename(),'Unfallstudio-Vermeidbarkeitsvergleich.csv');
   assert.equal(await page.evaluate(()=>JSON.stringify(state)),originalBrakeState,'braking analysis must not edit scene data');
   await page.locator('#avoidTrigger').fill('2');assert.ok(await page.locator('#avoidResults').isHidden());assert.equal(await page.locator('#avoidSpeed').inputValue(),'');assert.match(await page.locator('#avoidOrigin').innerText(),/Manuell/);
   await page.locator('#avoidEstimate').click();assert.equal(Number(await page.locator('#avoidSpeed').inputValue()),36);await page.locator('#avoidRun').click();assert.equal(await page.locator('#avoidStopTime').innerText(),'5,00 s');
   await page.locator('#avoidClose').click();assert.ok(await brakeDialog.isHidden());
   await menu('analysis','avoidance');assert.ok(await brakeDialog.isVisible());await page.locator('#avoidClose').click();
   await page.evaluate(()=>{delete state.metersPerPixel;seek(0)});await menu('analysis','avoidance');assert.match(await page.locator('#avoidStatus').innerText(),/maßstab/i);assert.ok(await page.locator('#avoidResults').isHidden());await page.locator('#avoidClose').click();
   console.log('Avoidance analysis: sight transfer, known stopping geometry, scenario-time chart, explicit re-calculation, CSV, read-only scene, missing scale passed; touch='+touch);
   // Road focus: connected color selection, zoom, non-destructive display, original export and stale-map reset.
   await page.evaluate(async()=>{const m=document.createElement('canvas');m.width=300;m.height=200;const g=m.getContext('2d');g.fillStyle='#387a39';g.fillRect(0,0,300,200);g.fillStyle='#888888';g.fillRect(0,80,300,40);g.fillRect(20,150,40,30);await load({version:1,duration:2,w:300,h:200,map:m.toDataURL(),vehicles:[],metersPerPixel:.1,collisions:false});});
   const focusBefore=await page.evaluate(()=>JSON.stringify(state));
   await menu('map','road-focus');const focusDialog=page.locator('#roadFocusDialog');await focusDialog.waitFor({state:'visible'});
   const focusCanvas=page.locator('#roadFocusCanvas');await focusCanvas.scrollIntoViewIfNeeded();const fc=await focusCanvas.boundingBox();
   if(touch)await page.touchscreen.tap(fc.x+fc.width*.5,fc.y+fc.height*.5);else await focusCanvas.click({position:{x:fc.width*.5,y:fc.height*.5}});
   assert.match(await page.locator('#roadFocusStatus').innerText(),/20\.0 %/);assert.ok(await page.locator('#roadFocusApply').isDisabled());
   await page.locator('#roadFocusZoomIn').click();assert.equal(await page.evaluate(()=>roadFocusDraft.zoom),2);await page.locator('#roadFocusZoomOut').click();
   await page.locator('#roadFocusPreview').click();await page.locator('#roadFocusMode').selectOption('only');assert.ok(await page.locator('#roadFocusApply').isEnabled());
   await page.locator('#roadFocusApply').click();assert.ok(await focusDialog.isHidden());await page.waitForFunction(()=>activeRoadFocus()!==null);
   assert.equal(await page.evaluate(()=>JSON.stringify(state)),focusBefore);
   const pixels=await page.evaluate(()=>{const a=document.createElement('canvas');a.width=300;a.height=200;render(a.getContext('2d'),0,false);return {screen:[...ctx.getImageData(30,160,1,1).data],export:[...a.getContext('2d').getImageData(30,160,1,1).data],road:[...ctx.getImageData(150,100,1,1).data]};});
   assert.deepEqual(pixels.screen,[246,246,246,255]);assert.deepEqual(pixels.export,[136,136,136,255]);assert.notDeepEqual(pixels.road,pixels.screen);
   await page.locator('#roadFocusBadge').click();assert.equal(await page.evaluate(()=>activeRoadFocus()),null);
   await menu('map','road-focus');await page.locator('#roadFocusClose').click();assert.equal(await page.evaluate(()=>JSON.stringify(state)),focusBefore);
   console.log('Road focus: connected selection, touch sample, zoom, original export and reset passed; touch='+touch);
   // Directed lane network: touch drawing, exact endpoint snap, explicit link, route timing and reload.
   await page.evaluate(async()=>{const m=document.createElement('canvas');m.width=300;m.height=200;const g=m.getContext('2d');g.fillStyle='#ccc';g.fillRect(0,0,300,200);await load({version:1,duration:10,w:300,h:200,map:m.toDataURL(),vehicles:[{id:'Lane A',type:'car',label:'Lane A',l:40,w:20,lengthMeters:4,widthMeters:2,color:'#345789',keys:[{x:20,y:100,t:0,a:0}]}],metersPerPixel:.1,collisions:false});persist()});
   await menu('map','lane-network');const ld=page.locator('#laneNetworkDialog');await ld.waitFor({state:'visible'});
   const lm=page.locator('#laneMap'),tapLane=async(x,y)=>{await lm.scrollIntoViewIfNeeded();const b=await lm.boundingBox(),z=Math.min(b.width/300,b.height/200),px=b.x+(b.width-300*z)/2+x*z,py=b.y+(b.height-200*z)/2+y*z;if(touch)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py)};
   await page.locator('#laneNew').click();await tapLane(30,100);await tapLane(150,100);await page.locator('#laneLabel').fill('Zufahrt');await page.locator('#laneSave').click();await page.waitForFunction(()=>state.laneNetwork?.lanes.length===1);
   await page.locator('#laneNew').click();await tapLane(151,100);await tapLane(250,150);await page.locator('#laneLabel').fill('Abbieger');await page.locator('#laneSave').click();await page.waitForFunction(()=>state.laneNetwork?.lanes.length===2);
   const lanes=await page.evaluate(()=>state.laneNetwork.lanes.map(l=>l.id));assert.equal(await page.evaluate(()=>UnfallLanes.same(state.laneNetwork.lanes[0].points.at(-1),state.laneNetwork.lanes[1].points[0])),true);
   await page.locator('#laneLinksPanel summary').click();await page.locator('#laneFrom').selectOption(lanes[0]);assert.equal(await page.locator('#laneTo').inputValue(),lanes[1]);await page.locator('#laneLinkAdd').click();assert.equal(await page.evaluate(()=>state.laneNetwork.links.length),1);
   await page.locator('#laneRoutePanel summary').click();await page.locator('#laneRouteStart').selectOption(lanes[0]);await page.locator('#laneRouteBegin').click();await page.locator('#laneRouteAdd').click();await page.locator('#laneSpeed').fill('36');assert.match(await page.locator('#laneTimePreview').innerText(),/Ankunft/);assert.ok(await page.locator('#laneAssign').isEnabled());await page.locator('#laneAssign').click();await ld.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>state.vehicles[0].keys.length),3);assert.equal(await page.evaluate(()=>state.vehicles[0].keys[0].speedMark.value),36);
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.laneNetwork?.links.length===1&&state.vehicles[0]?.keys.length===3);
   await menu('map','lane-network');assert.equal(await page.locator('#laneList option').count(),2);await page.locator('#laneClose').click();
   console.log('Lane network: touch geometry, endpoint snap, directed link, timed assignment, persistence passed; touch='+touch);
   // Offline screenshot scale-bar recognition, original-resolution import, explicit confirmation and evidence.
   await page.evaluate(async()=>{await load({version:1,duration:10,w:300,h:200,map:null,vehicles:[{id:'Scale A',type:'car',label:'Scale A',l:45,w:18,lengthMeters:4.5,widthMeters:1.8,color:'#345789',keys:[{x:20,y:100,t:0,a:0}]}],collisions:false});persist()});
   const scanImage=await page.evaluate(()=>{const m=document.createElement('canvas');m.width=2400;m.height=1600;const g=m.getContext('2d');g.fillStyle='#e6e9df';g.fillRect(0,0,m.width,m.height);g.fillStyle='#fff';g.fillRect(0,300,2400,130);g.fillRect(440,0,120,1600);g.fillStyle='#282828';g.font='28px Arial';g.fillText('50 m',2040,1425);g.strokeStyle='#282828';g.lineWidth=3;g.beginPath();g.moveTo(2000,1438);g.lineTo(2000,1450);g.lineTo(2200,1450);g.lineTo(2200,1438);g.stroke();return m.toDataURL('image/png').split(',')[1]});
   await page.locator('#map').setInputFiles({name:'scale-screenshot.png',mimeType:'image/png',buffer:Buffer.from(scanImage,'base64')});await page.waitForFunction(()=>state.w===1600&&!!bg&&scaleScanSource?.bg===bg);
   await menu('map','scale-scan');const sd=page.locator('#scaleScanDialog');await sd.waitFor({state:'visible'});await page.waitForFunction(()=>!$('scaleScanSearch').disabled&&$('scaleScanCandidates').options.length>1,{},{timeout:20000});
   assert.equal(await page.locator('#scaleScanValue').inputValue(),'50');assert.equal(await page.locator('#scaleScanUnit').inputValue(),'m');assert.ok(await page.locator('#scaleScanApply').isDisabled());assert.equal(await page.evaluate(()=>state.metersPerPixel),undefined);const sticky=await page.locator('#scaleScanApply').boundingBox();assert.ok(sticky.y>=0&&sticky.y+sticky.height<=viewport.height+1,'confirmation must stay within viewport before scrolling');
   await page.locator('#scaleScanConfirmed').check();assert.ok(await page.locator('#scaleScanApply').isEnabled());await page.locator('#scaleScanApply').click();await sd.waitFor({state:'hidden'});assert.ok(await page.evaluate(()=>Math.abs(state.metersPerPixel-.375)<.006&&state.scaleEvidence.sourceWidth===2400&&state.scaleEvidence.labelMethod==='ocr'&&Math.abs(state.vehicles[0].l-4.5/state.metersPerPixel)<1e-7));
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.scaleEvidence?.sourceWidth===2400);assert.ok(await page.evaluate(()=>Math.abs(state.metersPerPixel-.375)<.006));
   await menu('map','scale-scan');await page.waitForFunction(()=>!$('scaleScanSearch').disabled,{},{timeout:20000});await page.locator('#scaleScanFit').click();await page.locator('#scaleScanManual').click();
   const sc=page.locator('#scaleScanMap'),scanTap=async(x,y)=>{await sc.scrollIntoViewIfNeeded();const b=await sc.boundingBox(),w=await page.evaluate(()=>state.w),h=await page.evaluate(()=>state.h),z=Math.min(b.width/w,b.height/h),px=b.x+(b.width-w*z)/2+x*z,py=b.y+(b.height-h*z)/2+y*z;if(touch)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py)};
   await scanTap(100,300);await scanTap(300,300);await page.locator('#scaleScanValue').fill('20');await page.locator('#scaleScanUnit').selectOption('m');await page.locator('#scaleScanConfirmed').check();assert.ok(await page.locator('#scaleScanApply').isEnabled());await page.locator('#scaleScanApply').click();await sd.waitFor({state:'hidden'});assert.ok(await page.evaluate(()=>Math.abs(state.metersPerPixel-.1)<.002&&state.scaleEvidence.barMethod==='manual'&&state.scaleEvidence.labelMethod==='manual'));
   const reads=await page.evaluate(()=>{const S=UnfallScaleScan,refs=S.templates(()=>document.createElement('canvas'));const tests=[['20 m','#ededed','#292929',14],['200 ft','#ededed','#292929',18],['50 m','#303030','#f3f3f3',20]];return tests.map(([label,bg,fg,size])=>{const c=document.createElement('canvas');c.width=640;c.height=380;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,640,380);g.font=size+'px Arial';g.fillStyle=fg;g.fillText(label,490,320);g.strokeStyle=fg;g.lineWidth=2;g.beginPath();g.moveTo(480,330);g.lineTo(480,340);g.lineTo(580,340);g.lineTo(580,330);g.stroke();const im=S.gray(g.getImageData(0,0,640,380));const r=S.recognize(im,S.findBars(im),refs)[0];return {text:r?.label?.text,alternatives:r?.alternatives?.map(a=>[a.text,a.rank])};})});
   console.log('Scale OCR cases',JSON.stringify(reads));assert.deepEqual(reads.map(r=>r.text),['20 m','200 ft','50 m']);console.log('Screenshot scale: local OCR light/dark/imperial, source resampling, confirmation, manual touch correction, evidence persistence passed; touch='+touch);
   // Dual-unit Google Maps style ruler: distinct starts and common right end.
   const dualRead=await page.evaluate(async()=>{const S=UnfallScaleScan,refs=S.templates(()=>document.createElement('canvas'));const c=document.createElement('canvas');c.width=691;c.height=1536;const g=c.getContext('2d');g.fillStyle='#ceeede';g.fillRect(0,0,691,1536);g.fillStyle='#acb9c9';g.fillRect(380,0,86,1250);g.fillRect(380,1120,220,53);g.fillStyle='#f7f7f7';g.fillRect(0,1230,691,306);
     function path(){g.beginPath();g.moveTo(412,1179);g.lineTo(412,1157);g.lineTo(538,1157);g.moveTo(442,1157);g.lineTo(442,1135)}
     g.strokeStyle='white';g.lineWidth=5;path();g.stroke();g.strokeStyle='#414141';g.lineWidth=2;path();g.stroke();g.font='24px Arial';g.textAlign='right';g.strokeStyle='white';g.lineWidth=3;g.fillStyle='#222';g.strokeText('50 ft',537,1147);g.fillText('50 ft',537,1147);g.strokeText('20 m',537,1184);g.fillText('20 m',537,1184);
     const data=S.gray(g.getImageData(0,0,c.width,c.height)),bars=S.findBars(data),result=S.recognize(data,bars,refs);
     return {data:c.toDataURL('image/png').split(',')[1],results:result.slice(0,2).map(b=>({label:b.label?.text,length:b.b.x-b.a.x,agreement:b.dualAgreement,side:b.side,alternatives:b.alternatives?.map(a=>a.text)}))}});
   console.log('Dual-unit OCR',JSON.stringify(dualRead.results));assert.deepEqual(dualRead.results.map(r=>r.label),['20 m','50 ft']);assert.ok(dualRead.results.every(r=>r.agreement<.03));assert.ok(Math.abs(dualRead.results[0].length-126)<2&&Math.abs(dualRead.results[1].length-96)<2);
   await page.evaluate(async()=>{await load({version:1,duration:10,w:300,h:200,map:null,vehicles:[],collisions:false});persist()});
   await page.locator('#map').setInputFiles({name:'dual-ruler-test.png',mimeType:'image/png',buffer:Buffer.from(dualRead.data,'base64')});await page.waitForFunction(()=>state.w===691&&!!bg&&scaleScanSource?.bg===bg);
   await menu('map','scale-scan');await sd.waitFor({state:'visible'});await page.waitForFunction(()=>!$('scaleScanSearch').disabled&&$('scaleScanCandidates').options.length>2,{},{timeout:20000});assert.equal(await page.locator('#scaleScanValue').inputValue(),'20');assert.equal(await page.locator('#scaleScanUnit').inputValue(),'m');assert.match(await page.locator('#scaleScanStatus').innerText(),/Doppelskala.*überein/);assert.ok(await page.locator('#scaleScanApply').isDisabled());
   await page.locator('#scaleScanCandidates').selectOption('1');assert.equal(await page.locator('#scaleScanValue').inputValue(),'50');assert.equal(await page.locator('#scaleScanUnit').inputValue(),'ft');
   await page.locator('#scaleScanCandidates').selectOption('0');await page.locator('#scaleScanConfirmed').check();await page.locator('#scaleScanApply').click();await sd.waitFor({state:'hidden'});assert.ok(await page.evaluate(()=>Math.abs(state.metersPerPixel-20/126)<.003&&state.scaleEvidence.labelMethod==='ocr'));console.log('Google Maps dual scale: separate metric and imperial spans, default metric selection and explicit confirmation passed; touch='+touch);
   // Calibrated 3D scene, collision annotations, rotation, local photo projection and export.
   await page.evaluate(async()=>{const map=document.createElement('canvas');map.width=300;map.height=200;const g=map.getContext('2d');g.fillStyle='#b8c5bd';g.fillRect(0,0,300,200);g.fillStyle='#657777';g.fillRect(0,60,300,80);const car=(id,x,color,a,end)=>({id,type:'car',label:id,l:40,w:20,lengthMeters:4,widthMeters:2,color,routeStarted:true,keys:[{t:0,x,y:100,a},{t:2,x:end,y:100,a}]});await load({version:1,duration:2,w:300,h:200,map:map.toDataURL('image/png'),vehicles:[car('A',50,'#1989aa',0,130),car('B',170,'#b44b53',180,130)],metersPerPixel:.1,collisions:true});persist();});
   await menu('analysis','end-3d');const crash=page.locator('#crashSceneDialog');await crash.waitFor({state:'visible'});
   assert.equal(await page.locator('#crashSceneTime').inputValue(),'2');assert.match(await page.locator('#crashSceneHits').innerText(),/A · Front.*B · Front/);
   await page.waitForFunction(()=>{const g=$('crashSceneCanvas').getContext('2d');return g.getImageData(5,5,1,1).data[3]===255;});
   const firstView=await page.locator('#crashSceneCanvas').evaluate(el=>el.toDataURL());
   await page.locator('#crashSceneAzimuth').evaluate(el=>{el.value=120;el.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.waitForFunction(before=>$('crashSceneCanvas').toDataURL()!==before,firstView);
   await page.locator('#crashSceneHits button').first().click();assert.ok(Number(await page.locator('#crashSceneTime').inputValue())<2);
   await page.locator('#crashSceneEnd').click();assert.equal(await page.locator('#crashSceneTime').inputValue(),'2');
   await crash.locator('details summary').click();await page.locator('#crashSceneVehicle').selectOption('A');await page.locator('#crashSceneSide').selectOption('front');
   await page.locator('#crashSceneFile').setInputFiles(files[0]);await page.waitForFunction(()=>!!state.vehicles.find(v=>v.id==='A').crashVisual?.views?.front);
   await page.locator('#crashSceneCrush').evaluate(el=>{el.value=15;el.dispatchEvent(new Event('input',{bubbles:true}));});await page.locator('#crashSceneApply').click();assert.equal(await page.evaluate(()=>state.vehicles.find(v=>v.id==='A').crashVisual.crush.front),.15);
   const rendering=await page.evaluate(async()=>{const v=state.vehicles[0],source=v.crashVisual.views.front,im=await imageLoad(source),temp=outputCanvas(640),g=temp.getContext('2d');const results=UnfallCrashRender.draw(g,state,getMotion(),state.duration,{azimuth:0,elevation:35,vehicle:'A',map:bg,images:new Map([[source,im]])});return {...results,visible:g.getImageData(10,10,1,1).data[3]};});assert.ok(rendering.faces>0&&rendering.textured>0&&rendering.visible===255);
   const [pngDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#crashSceneExport').click()]);assert.equal(pngDownload.suggestedFilename(),'Unfallstudio-3D-Illustration.png');
   await page.locator('#crashSceneClose').click();await crash.waitFor({state:'hidden'});
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>state.vehicles.find(v=>v.id==='A')?.crashVisual?.crush?.front===.15);
   await menu('map','map-3d');await crash.waitFor({state:'visible'});assert.equal(await page.locator('#crashSceneTime').inputValue(),'0');await page.locator('#crashSceneClose').click();
   console.log('3D crash scene passed: calibrated contact, adjustable orbit, photo surface, manual deformation, PNG export and project reload');
   assert.deepEqual(errors,[]);
   console.log('Browser smoke passed:',viewport.width+'x'+viewport.height);
   await context.close();
  }
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
