import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {networkInterfaces} from 'node:os';
import {fileURLToPath} from 'node:url';
import {relay} from './relay.mjs';
const root=fileURLToPath(new URL('./public/',import.meta.url)),db=new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON; CREATE TABLE rooms(code TEXT PRIMARY KEY,editor TEXT,controller TEXT,expires INTEGER,seen INTEGER); CREATE TABLE events(id INTEGER PRIMARY KEY AUTOINCREMENT,code TEXT REFERENCES rooms(code) ON DELETE CASCADE,packet TEXT,commands TEXT,UNIQUE(code,packet))');
const adapter={prepare(s){const stmt=db.prepare(s);return {bind(...a){return {run:()=>({meta:stmt.run(...a)}),first:()=>stmt.get(...a),all:()=>({results:stmt.all(...a)})}}}}};
const port=Number(process.env.PORT||4173);
http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://'+req.headers.host);
 if(url.pathname.startsWith('/pair/')){let body='';for await(const chunk of req){body+=chunk;if(body.length>20000){res.writeHead(413).end();return}}
 const out=await relay(new Request(url,{method:req.method,headers:req.headers,body:body||undefined}),adapter);res.writeHead(out.status,Object.fromEntries(out.headers));res.end(await out.text());return}
 const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!path.startsWith(resolve(root)+sep)){res.writeHead(403).end();return}
 const bytes=await readFile(path);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png'})[extname(path)]||'application/octet-stream');res.end(bytes);
}catch{res.writeHead(404).end('Unavailable')}}).listen(port,'0.0.0.0',()=>{console.log('EditBox at http://localhost:'+port);for(const net of Object.values(networkInterfaces()).flat())if(net.family==='IPv4'&&!net.internal)console.log('On the same Wi-Fi: http://'+net.address+':'+port)});
