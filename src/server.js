import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const statuses=['backlog','progress','done'], priorities=['low','medium','high'];
const assets={'/':['index.html','text/html'],'/styles.css':['styles.css','text/css'],'/app.js':['app.js','text/javascript']};
class InputError extends Error {}
function validate(body){
  if(!body || typeof body!=='object' || Array.isArray(body)) throw new InputError('Expected an object');
  const {title,owner='',status='backlog',priority='medium'}=body;
  if(typeof title!=='string'||!title.trim()||title.trim().length>120) throw new InputError('Title must be 1–120 characters');
  if(typeof owner!=='string'||owner.trim().length>80) throw new InputError('Owner must be at most 80 characters');
  if(!statuses.includes(status)||!priorities.includes(priority)) throw new InputError('Invalid status or priority');
  return [title.trim(),owner.trim(),status,priority];
}
async function readJson(req){
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size<=16384)chunks.push(chunk);}
  if(size>16384)throw new InputError('Request exceeds 16 KB');
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new InputError('Invalid JSON');}
}
export function createApp({dbPath=':memory:',seed=false}={}){
  const db=new DatabaseSync(dbPath);
  db.exec('CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, title TEXT NOT NULL, owner TEXT NOT NULL, status TEXT NOT NULL, priority TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)');
  const list=db.prepare('SELECT * FROM tasks ORDER BY id DESC'),get=db.prepare('SELECT * FROM tasks WHERE id=?'),add=db.prepare('INSERT INTO tasks(title,owner,status,priority) VALUES(?,?,?,?)'),update=db.prepare('UPDATE tasks SET title=?,owner=?,status=?,priority=? WHERE id=?'),del=db.prepare('DELETE FROM tasks WHERE id=?');
  if(seed&&!db.prepare('SELECT count(*) AS n FROM tasks').get().n){
    for(const row of [['Review onboarding flow','Alex','progress','high'],['Prepare client report','Jordan','backlog','medium'],['Update integration docs','Morgan','done','low'],['Audit API responses','Alex','backlog','high'],['Release dashboard MVP','Jordan','done','medium'],['Prepare customer interviews','Morgan','progress','medium'],['Create reporting template','Alex','backlog','low']])add.run(...row);
  }
  const server=createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    try{
      if(!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(req.headers.host||''))return json(403,{error:'Local host required'});
      const path=new URL(req.url,'http://localhost').pathname;
      if(['POST','PATCH','DELETE'].includes(req.method)&&req.headers['sec-fetch-site']==='cross-site')return json(403,{error:'Cross-site request rejected'});
      if(['POST','PATCH'].includes(req.method)&&!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'Expected application/json'});
      if(req.method==='GET'&&path==='/lab'){res.writeHead(302,{Location:'/lab/'});return res.end();}
      const labAssets={'/lab/':['index.html','text/html'],'/lab/lab.css':['lab.css','text/css'],'/lab/lab.js':['lab.js','text/javascript'],'/lab/model.js':['model.js','text/javascript']};
      if(req.method==='GET'&&Object.hasOwn(labAssets,path)){const [file,type]=labAssets[path];const data=await readFile(new URL('../docs/'+file,import.meta.url));res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(data);}
      if(req.method==='GET'&&Object.hasOwn(assets,path)){const [file,type]=assets[path];const data=await readFile(new URL('../public/'+file,import.meta.url));res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(data);}
      if(path==='/api/tasks'){
        if(req.method==='GET')return json(200,list.all());
        if(req.method==='POST'){const result=add.run(...validate(await readJson(req)));return json(201,get.get(result.lastInsertRowid));}
      }
      const match=path.match(/^\/api\/tasks\/(\d+)$/);
      if(match){const id=Number(match[1]);
        if(!Number.isSafeInteger(id))return json(400,{error:'Invalid task ID'});
        if(req.method==='PATCH'){const body=await readJson(req);if(!body||typeof body!=='object'||Array.isArray(body))throw new InputError('Expected an object');const existing=get.get(id);if(!existing)return json(404,{error:'Task not found'});update.run(...validate({...existing,...body}),id);return json(200,get.get(id));}
        if(!get.get(id))return json(404,{error:'Task not found'});
        if(req.method==='DELETE'){del.run(id);return json(200,{deleted:true});}
      }
      return json(404,{error:'Not found'});
    }catch(error){if(error instanceof InputError)return json(400,{error:error.message});console.error(error);return json(500,{error:'Internal server error'});}
  });
  server.on('close',()=>db.close());return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||3000);
  createApp({dbPath:process.env.DB_PATH||'opsboard.sqlite',seed:process.env.DEMO_SEED==='1'}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log('OpsBoard: http://127.0.0.1:'+port));
}
