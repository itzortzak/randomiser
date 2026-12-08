'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const files={'index.html':'text/html; charset=utf-8','randomiser-core.js':'text/javascript','classroom-tools.js':'text/javascript','pwa.js':'text/javascript','sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json','icon.svg':'image/svg+xml','icon-192.png':'image/png','icon-512.png':'image/png'};
function createServer(){return http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://127.0.0.1').pathname;
  const name=pathname==='/randomiser/'?'index.html':pathname.startsWith('/randomiser/')?pathname.slice('/randomiser/'.length):'';
  if(!Object.hasOwn(files,name)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':files[name],'Cache-Control':'no-cache'});
  fs.createReadStream(path.join(root,name)).pipe(res);
});}
module.exports={createServer};
if(require.main===module)createServer().listen(4173,'127.0.0.1');
