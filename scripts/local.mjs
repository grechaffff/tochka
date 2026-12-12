import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,extname,sep} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
if(existsSync(resolve(root,'.env')))process.loadEnvFile(resolve(root,'.env'));
const {createAnalyze}=await import('../server/analyze.mjs');const analyze=createAnalyze();
const port=Number(process.env.PORT||5173),host='127.0.0.1';
const dist=resolve(root,'dist'),preview=resolve(root,'preview/index.html');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json; charset=utf-8'};
createServer(async(req,res)=>{try{
 const url=new URL(req.url,`http://${host}:${port}`);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
 if(url.pathname==='/api/analyze'){
  let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>5000){res.writeHead(413,{'Content-Type':'application/json'});res.end('{"error":"too_large"}');return;}chunks.push(chunk);}
  const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(typeof v==='string')headers.set(k,v);
  // Allow the browser's localhost origin as well as the literal loopback URL.
  const origin=headers.get('origin');const requestURL=origin===`http://localhost:${port}`?`http://localhost:${port}/api/analyze`:url.href;
  const response=await analyze(new Request(requestURL,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})}),{ip:'local'});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
 }
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 if(url.pathname.startsWith('/api/')){res.writeHead(404);res.end();return;}
 let file=existsSync(resolve(dist,'index.html'))?resolve(dist,'.'+decodeURIComponent(url.pathname)):preview;
 if(file!==preview){if(!file.startsWith(dist+sep)&&file!==dist){res.writeHead(403);res.end();return;}if(!extname(file))file=resolve(dist,'index.html');}
 const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(404);res.end('Not found');}}).listen(port,host,()=>console.log(`Точка: http://${host}:${port} | ИИ: ${process.env.AI_ENABLED==='true'&&process.env.OPENROUTER_API_KEY?'настроен (проверяется при запросе)':'выключен, доступно демо'}`));
