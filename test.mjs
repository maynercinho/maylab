import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {handler} from './service.mjs'
import {BlobsServer} from '@netlify/blobs/server'
import {getStore} from '@netlify/blobs'
test('Biblioteca privada y publicación selectiva',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'maylab-'))
 const server=new BlobsServer({directory})
 const {port}=await server.start()
 try{
  const db=getStore({name:'test',siteID:'local',apiURL:'http://localhost:'+port,token:'local',consistency:'strong'})
  const key=randomUUID(),origin='https://example.org'
  const call=(method,body,cookie='')=>handler(new Request(origin+'/lab',{method,body:JSON.stringify(body),headers:{origin,cookie,'content-type':'application/json'}}),()=>db,key)
  assert.equal((await call('PUT',{})).status,401)
  assert.equal((await call('POST',{key:'wrong'})).status,401)
  const cookie=(await call('POST',{key})).headers.get('set-cookie').split(';')[0]
  const state={grades:[],money:[{name:'Privado',value:500}],tasks:[],prompts:[true,false].map(shared=>({title:'Título',category:'Ideas',body:shared?'Visible':'Oculto',shared}))}
  const write=await call('PUT',{state,version:null},cookie)
  assert.equal(write.status,200)
  const {version}=await write.json()
  assert.ok(version)
  assert.equal((await call('PUT',{state,version:null},cookie)).status,409)
  assert.deepEqual((await (await call('GET',undefined,cookie)).json()).state,state)
  const visible=await (await call('GET')).json()
  assert.deepEqual(visible.state,{prompts:[{title:'Título',category:'Ideas',body:'Visible'}]})
  state.prompts=[]
  assert.equal((await call('PUT',{state,version},cookie)).status,200)
 }finally{await server.stop();await rm(directory,{recursive:true,force:true})}
})
