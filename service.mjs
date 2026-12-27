import {createHmac,timingSafeEqual,createHash} from 'node:crypto'
const digest=s=>createHash('sha256').update(s).digest()
const equal=(a,b)=>typeof a==='string'&&timingSafeEqual(digest(a),digest(b))
const cookie=(v,ttl)=>'__Host-maylab='+v+'; Max-Age='+ttl+'; Path=/; Secure; HttpOnly; SameSite=Strict'
const text=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n
const valid=(key,row)=>{
 if(!row||typeof row!=='object')return false
 if(key==='prompts')return text(row.title,120)&&text(row.category,48)&&text(row.body,200000)&&typeof row.shared==='boolean'
 return text(row.name,120)&&(key==='tasks'?typeof row.value==='boolean':key==='grades'?
   Number.isFinite(row.value)&&row.value>=0&&row.value<=10:Number.isSafeInteger(row.value)&&Math.abs(row.value)<=9999999900)
}
const reply=(status,obj,session)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store',...(session?{'Set-Cookie':session}:{})}})
export async function handler(req,store,secret){
 try{
  if(!secret||secret.length<20)return reply(503,{error:'Falta configurar MAYLAB_KEY en Netlify con al menos 20 caracteres.'})
  const url=new URL(req.url)
  const sign=t=>createHmac('sha256',secret).update('maylab-session:'+url.host+':'+t).digest('hex')
  const [,expiry,signature]=req.headers.get('cookie')?.match(/(?:^|; )__Host-maylab=(\d+)\.([a-f0-9]+)/)||[]
  const owner=Number(expiry)>Date.now()&&equal(signature,sign(expiry))
  if(req.method!=='GET'){
   if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return reply(403,{error:'Origen no permitido.'})
   if(req.method==='POST'){
    const {key,logout}=await req.json()
    if(logout)return reply(200,{},cookie('',0))
    if(!equal(key,secret))return reply(401,{error:'Clave incorrecta.'})
    const exp=String(Date.now()+43200000)
    return reply(200,{},cookie(exp+'.'+sign(exp),43200))
   }
   if(req.method!=='PUT'||!owner)return reply(401,{error:'Vuelve a ingresar. No se guardaron cambios.'})
  }
  const db=store(),record=await db.getWithMetadata('workspace',{type:'json'})
  const state=record?.data??{prompts:[],grades:[],money:[],tasks:[]}
  if(req.method==='GET'){
   if(owner)return reply(200,{owner:true,state,version:record?.etag??null})
   const prompts=state.prompts.filter(p=>p.shared).map(({title,category,body})=>({title,category,body}))
   return reply(200,{owner:false,state:{prompts}})
  }
  const raw=await req.text()
  if(Buffer.byteLength(raw)>4000000)return reply(413,{error:'El espacio supera 4 MB. Descarga una copia y reduce el contenido.'})
  const {version,state:next}=JSON.parse(raw)
  const conflict=()=>reply(409,{error:'Hubo cambios en otro dispositivo. Copia lo que escribiste y recarga la página.'})
  if(version!==(record?.etag??null))return conflict()
  if(!next||Object.keys(next).length!==4||!Object.keys(state).every(k=>Array.isArray(next[k])&&next[k].every(row=>valid(k,row))))return reply(400,{error:'Revisa los campos y su longitud.'})
  const result=await db.setJSON('workspace',next,record?{onlyIfMatch:record.etag}:{onlyIfNew:true})
  if(!result.modified)return conflict()
  return reply(200,{version:result.etag})
 }catch(e){return reply(e instanceof SyntaxError?400:503,{error:'No se pudo confirmar la operación. Revisa la conexión y vuelve a cargar.'})}
}
