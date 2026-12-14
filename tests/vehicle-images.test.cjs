/* SPDX-License-Identifier: GPL-3.0-or-later */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..'),I=require('../vehicle-images.js');
const bytes=s=>Uint8Array.from(Buffer.from(s,'hex'));
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
test('detect allowed raster signatures instead of trusting filename or MIME',()=>{
 for(const [hex,type]of [['89504e470d0a1a0a','image/png'],['ffd8ff','image/jpeg'],['524946460000000057454250','image/webp'],['424d','image/bmp'],['474946383961','image/gif'],['000000186674797061766966','image/avif'],['00000100','image/x-icon']])assert.equal(I.typeOf(bytes(hex)),type);
 assert.equal(I.typeOf(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')),null);
});
test('embedded images are PNG only, with bounded dimensions and data length',()=>{
 assert.doesNotThrow(()=>I.validate({vehicles:[{customImage:png}]}));
 for(const image of ['https://example.com/image.png','data:image/svg+xml;base64,AAAA','data:image/png;base64,AAAA','data:image/png;base64,'+'A'.repeat(1500001)])assert.throws(()=>I.validateImage(image));
 const b=Buffer.from(png.split(',')[1],'base64');b.writeUInt32BE(513,16);assert.throws(()=>I.validateImage('data:image/png;base64,'+b.toString('base64')),/zu groß/);
});
test('menu and image code are identical in web and Android',()=>{for(const n of ['app.js','vehicle-images.js','classic-menu.js','classic-menu.css'])assert.equal(fs.readFileSync(path.join(root,n),'utf8'),fs.readFileSync(path.join(root,'fdroid/app/src/main/assets/www',n),'utf8'));});
