
const el=id=>document.getElementById(id)
el('today').textContent=new Date().toLocaleDateString('es-EC',{weekday:'long',day:'numeric',month:'long'})
const usd=n=>new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(n/100)
let state,owner=false,version,editing=-1,busy=false
const note=text=>{
 el('status').textContent=text
 el('note').textContent=text
}
async function api(method='GET',body){
 const response=await fetch('/.netlify/functions/lab',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'})
 const result=await response.json()
 if(!response.ok)throw Error(result.error)
 return result
}
async function run(action){
 if(busy)return
 busy=true
 const forms=[...document.querySelectorAll('button,input,textarea,select')]
 forms.forEach(n=>n.disabled=true)
 try{await action()}catch(e){note(e.message||'Revisa la conexión.')}
 finally{forms.forEach(n=>n.disabled=false);busy=false}
}
async function save(change){
 const next=structuredClone(state)
 change(next)
 note('Guardando…')
 const result=await api('PUT',{version,state:next})
 state=next
 version=result.version
 render()
 note('Guardado en la nube.')
}
function node(tag,text){
 const n=document.createElement(tag)
 n.textContent=text
 return n
}
function button(text,fn){
 const b=node('button',text)
 b.type='button'
 b.onclick=fn
 return b
}
function edit(i){
 editing=i
 const p=state.prompts[i]
 el('editor').reset()
 el('heading').textContent=p?'Editar prompt':'Nuevo prompt'
 for(const k of ['title','category','body'])el(k).value=p?.[k]||''
 el('shared').checked=p?.shared||false
 el('note').textContent=''
 el('editor').hidden=false
 el('title').focus()
 el('editor').scrollIntoView()
}
el('new').onclick=()=>edit(-1)
el('cancel').onclick=()=>el('editor').hidden=true
el('file').onchange=()=>run(async()=>{
 const file=el('file').files[0]
 if(!file)return
 if(file.size>800000||!/\.(md|txt)$/i.test(file.name))throw Error('Usa un archivo de texto .txt o .md de hasta 200 000 caracteres.')
 const text=await file.text()
 if(text.length>200000)throw Error('El prompt supera 200 000 caracteres.')
 if(el('body').value&&!confirm('¿Reemplazar el texto del editor?'))return
 el('body').value=text
 if(!el('title').value)el('title').value=file.name.replace(/\.[^.]+$/,'').slice(0,120)
})
el('editor').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  const p={title:el('title').value.trim(),category:el('category').value.trim(),body:el('body').value,shared:el('shared').checked}
  if(p.shared&&!confirm('¿Hacer visible este texto para cualquier visitante?'))return
  await save(s=>{if(editing<0)s.prompts.unshift(p);else s.prompts[editing]=p})
  el('editor').hidden=true
  el('search').value='';el('filter').value='';library()
  el('status').scrollIntoView()
 })
}
el('backup').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}))
 a.download='maylab-privado.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function library(){
 const target=el('library')
 target.replaceChildren()
 const query=el('search').value.toLowerCase(),category=el('filter').value
 state.prompts.forEach((p,i)=>{
  if(category&&category!==p.category||![p.title,p.body,p.category].join(' ').toLowerCase().includes(query))return
  const card=node('section',''),badge=node('span',p.category+(owner?(p.shared?' · Público':' · Privado'):''))
  badge.className='tag'
  const actions=node('div','')
  actions.className='line'
  const copy=button('Copiar',async()=>{
   try{await navigator.clipboard.writeText(p.body);copy.textContent='Copiado';setTimeout(()=>copy.textContent='Copiar',1500)}
   catch{copy.textContent='Selecciona el texto para copiar'}
  })
  actions.append(copy)
  if(owner){
   const change=button('Editar',()=>edit(i)),remove=button('Eliminar',()=>{
    if(confirm('¿Eliminar este prompt?'))run(async()=>{
     await save(s=>s.prompts.splice(i,1))
     if(editing===i)el('editor').hidden=true
     else if(editing>i)editing--
    })
   })
   change.className=remove.className='secondary'
   actions.append(change,remove)
  }
  card.append(badge,node('h2',p.title),node('p',p.body),actions)
  target.append(card)
 })
 if(!target.children.length)target.append(node('small',query||category?'Sin coincidencias.':owner?'Usa Nuevo prompt para guardar el primero.':'Aún no hay prompts públicos.'))
}
el('filter').onchange=el('search').oninput=()=>{if(state)library()}
function render(){
 const filter=el('filter'),last=filter.value
 filter.replaceChildren(new Option('Todas',''))
 for(const c of new Set(state.prompts.map(p=>p.category)))filter.add(new Option(c,c))
 filter.value=last
 if(filter.selectedIndex<0)filter.selectedIndex=0
 library()
 if(!owner)return
 const {grades,money,tasks}=state
 const total=items=>items.reduce((s,item)=>s+item.value,0)
 el('avg').value=grades.length?(total(grades)/grades.length).toFixed(2):'—'
 el('balance').value=usd(total(money))
 el('count').value=tasks.filter(t=>t.value).length+' / '+tasks.length
 for(const id of ['grades','money','tasks']){
  const list=el(id).nextElementSibling
  list.replaceChildren()
  state[id].forEach((item,i)=>{
   const row=node('li','')
   if(id==='tasks'){
    const check=document.createElement('input')
    check.type='checkbox';check.checked=item.value
    check.setAttribute('aria-label','Completar '+item.name)
    check.onchange=()=>{check.checked=item.value;run(()=>save(s=>s.tasks[i].value=!item.value))}
    row.append(check)
   }
   const del=button('×',()=>{if(confirm('¿Eliminar registro?'))run(()=>save(s=>s[id].splice(i,1)))})
   del.setAttribute('aria-label','Eliminar '+item.name)
   row.append(node('span',item.name+(id==='tasks'?'':' · '+(id==='money'?usd(item.value):item.value))),del)
   list.append(row)
  })
 }
}
for(const form of document.querySelectorAll('#private form')){
 form.onsubmit=e=>{
  e.preventDefault()
  const fields=form.elements,name=fields[0].value.trim()
  const value=form.id==='tasks'?false:form.id==='grades'?Number(fields[1].value):Number(fields[1].value)*Math.round(Number(fields[2].value)*100)
  run(async()=>{await save(s=>s[form.id].unshift({name,value}));form.reset()})
 }
}
el('login').onclick=()=>{
 if(owner)return run(async()=>{await api('POST',{logout:true});location.reload()})
 el('access').hidden=!el('access').hidden
 if(!el('access').hidden)el('password').focus()
}
el('access').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{await api('POST',{key:el('password').value});el('access').reset();location.reload()})
}
run(async()=>{
 const result=await api()
 owner=result.owner;state=result.state;version=result.version
 el('tools').hidden=el('private').hidden=!owner
 el('login').textContent=owner?'Cerrar sesión':'Ingresar'
 note(owner?'Espacio privado · Conectado':'')
 render()
})
