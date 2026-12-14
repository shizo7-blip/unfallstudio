/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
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
   const context=await browser.newContext({viewport});const page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load'});
   await page.locator('#inverseCrashButton').click({timeout:15000});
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
   assert.deepEqual(errors,[]);
   console.log('Browser smoke passed:',viewport.width+'x'+viewport.height);
   await context.close();
  }
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
