import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../src/server.js';
test('CRUD, validation and static UI',async t=>{
 const app=createApp();app.listen(0,'127.0.0.1');await once(app,'listening');t.after(()=>new Promise(r=>app.close(r)));
 const base='http://127.0.0.1:'+app.address().port,req=(path,method='GET',data)=>fetch(base+path,{method,headers:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 assert.equal((await req('/')).status,200);
 assert.deepEqual(await (await req('/api/tasks')).json(),[]);
 assert.equal((await req('/api/tasks','POST',{title:''})).status,400);
 assert.equal((await req('/api/tasks','POST',{title:'X',status:'invalid'})).status,400);
 const created=await req('/api/tasks','POST',{title:'Test',priority:'high'});assert.equal(created.status,201);
 const task=await created.json(),path='/api/tasks/'+task.id;assert.equal(task.status,'backlog');
 assert.equal((await (await req(path,'PATCH',{status:'done'})).json()).status,'done');
 assert.equal((await req(path,'PATCH',[])).status,400);
 assert.equal((await req(path,'DELETE')).status,200);
 assert.equal((await req(path,'PATCH',{title:'Gone'})).status,404);
 assert.deepEqual(await (await req('/api/tasks')).json(),[]);
});