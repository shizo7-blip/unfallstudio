'use strict';
$('install').hidden=true;
async function saveAndroid(blob,name){let id='';try{id=OfflineFiles.begin(name,blob.type||'application/octet-stream');if(!id)throw Error('Speichern derzeit nicht möglich.');for(let i=0;i<blob.size;i+=49152){const data=new Uint8Array(await blob.slice(i,i+49152).arrayBuffer());let text='';for(const b of data)text+=String.fromCharCode(b);if(!OfflineFiles.append(id,btoa(text)))throw Error('Datei konnte nicht vorbereitet werden.');}OfflineFiles.finish(id,name,blob.type||'application/octet-stream');}catch(e){if(id)OfflineFiles.cancel(id);status(e.message)}}
download=function(blob,name){const b=document.createElement('button');b.className='button primary';b.textContent=name+' speichern';b.onclick=()=>saveAndroid(blob,name);$('download').append(b);saveAndroid(blob,name)};
document.querySelector('footer').firstChild.textContent='Unfallstudio 4.5-dev · IN ENTWICKLUNG · Android · Projekte lokal; amtliche Daten optional online';
