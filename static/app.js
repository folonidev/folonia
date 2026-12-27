import { celebrate } from './motion.js'
import {parseBackup} from './backup.js'
import * as cloud from './cloud.js'
import {lesson,previewVoice} from './voice.js'
const $=s=>document.querySelector(s)
const profile=$('#profile')
let state, active=false
function notify(message=''){
 $('#notice').hidden=!message
 $('#notice').textContent=message
}
async function api(path,body,method=body?'POST':'GET'){
 if(cloud.remote())return cloud.request(path,body,method)
 const r=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)throw Error(data.detail||'Confira o endereço configurado em ORIGIN.')
 return data
}
let accepted = false
function confirmTerms(){
 if(accepted)return Promise.resolve(true)
 const dialog=$('#terms')
 if(dialog.open)return Promise.resolve(false)
 dialog.returnValue=''
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>{
   accepted=dialog.returnValue==='accept'
   resolve(accepted)
  },{once:true})
  dialog.showModal()
 })
}
let preview
const previewButton=$('#preview'),previewStatus=$('#previewStatus')
function cancelPreview(){
 preview?.abort()
 preview=null
 previewButton.textContent='▶ Ouvir voz'
 $('#settings').classList.remove('speaking')
 previewStatus.textContent=''
}
profile.elements.voice.onchange=cancelPreview
previewButton.onclick=async()=>{
 if(preview)return cancelPreview()
 const voice=profile.elements.voice.value
 const controller=preview=new AbortController()
 previewButton.textContent='■ Parar'
 previewStatus.textContent='Preparando '+voice+'…'
 try{
  await previewVoice(voice,controller.signal,()=>{
   $('#settings').classList.add('speaking')
   previewStatus.textContent='Ouvindo '+voice+'…'
  })
  if(!controller.signal.aborted)previewStatus.textContent='Amostra de '+voice+' concluída.'
 }catch(e){
  if(!controller.signal.aborted)previewStatus.textContent=e.message
 }finally{
  if(preview===controller){
   preview=null
   previewButton.textContent='▶ Ouvir voz'
   $('#settings').classList.remove('speaking')
  }
 }
}
function show(page){
 cancelPreview()
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==page)
 $('nav').hidden=page==='live'||!state.profile.name
 $('#talkNow').hidden=page==='live'||!state?.profile?.name||!state?.key
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-current',b.dataset.page===page))
 window.scrollTo(0,0)
 if(page==='practice')practice()
}
function add(parent,tag,text){
 const el=document.createElement(tag)
 el.textContent=text
 parent.append(el)
 return el
}
function panel(id,empty){
 const box=$('#'+id+' div')
 box.replaceChildren()
 if(empty)add(box,'p',empty)
 return box
}
function practice(){
 const due=Object.entries(state.cards).filter(([,c])=>c.due<=Date.now()/1000)
 due.sort((a,b)=>Number(!!b[1].distractors)-Number(!!a[1].distractors)||a[1].due-b[1].due)
 const box=panel('practice',due.length?'':'Nenhuma revisão pendente. Experimente uma questão de exemplo.')
 const demo=!due.length
 const [word,c]=due[0]||['job',{translation:'emprego',example:'I got a new job at a bank.',distractors:['salário','promoção']}]
 const card=add(box,'article','')
 add(card,'small',demo?'EXEMPLO · SEM REGISTRO':due.length+' PARA REVISAR')
 add(card,'h2',word)
 if(!c.distractors){
  add(card,'p','Esta palavra foi salva sem alternativas. Prepare a questão uma vez com o Gemini e reutilize nas próximas revisões.')
  add(card,'button','Preparar questão').onclick=e=>run(async()=>{
   const button=e.currentTarget
   button.disabled=true
   try{
    if(!await confirmTerms())return
    await api('prepare',{word})
    if(!$('#practice').hidden)await refresh('practice')
   }finally{button.disabled=false}
  })
  return
 }
 add(card,'p',c.example).lang='en'
 add(card,'strong','Qual é o significado de “'+word+'” nessa frase?')
 const options=[...c.distractors]
 options.splice(Math.floor(Math.random()*3),0,c.translation)
 const buttons=options.map((choice,i)=>{
  const button=add(card,'button','ABC'[i]+'  ·  '+choice)
  button.className='choice'
  button.onclick=()=>run(async()=>{
   buttons.forEach(b=>b.disabled=true)
   try{
    const result=demo?{correct:choice===c.translation}:await api('practice',{word,choice})
    if(!demo)Object.assign(c,result.card)
    buttons[options.indexOf(c.translation)].classList.add('right')
    if(!result.correct)button.classList.add('wrong')
    else celebrate(button)
    const msg=add(card,'p',(result.correct?'Acertou! ':'A resposta correta é “'+c.translation+'”. ')+
     (!demo&&!result.correct?'Revise novamente em um minuto.':''))
    msg.setAttribute('role','status')
    const next=add(card,'button',demo?'Escolher uma aula':due.length>1?'Próxima palavra →':'Concluir revisão')
    next.className='primary'
    next.onclick=()=>run(()=>refresh(demo?'modes':due.length>1?'practice':'words'))
    next.focus()
   }catch(error){
    buttons.forEach(b=>b.disabled=false)
    throw error
   }
  })
  return button
 })
}
function render(){
 const {profile:p,key,history,cards}=state
 for(const [name,value] of Object.entries(p))profile.elements[name].value=value
 $('#keyStatus').textContent=key?'Chave configurada · '+key:cloud.remote()?'A chave temporária vale nesta aba por até 1 hora.':'A chave informada fica em memória por até 1 h de inatividade.'
 const signed=!!cloud.account
 $('#guestBackup').hidden=signed
 $('#export').disabled=!p.name
 $('#remove').hidden=!key||key==='Ambiente'
 $('#remove').textContent=key==='Sessão'?'Remover da sessão':'Remover da conta'
 $('#account').hidden=!cloud.enabled
 $('#identity').textContent=signed?cloud.account.email:'Perfil de visitante'
 $('#syncInfo').textContent=signed?'Progresso sincronizado nesta conta.':'Entre para continuar em outros dispositivos ou use o perfil de visitante.'
 $('#privacy').textContent=signed?'Seu progresso é salvo na conta.':cloud.remote()?'O progresso fica neste navegador.':'A transcrição fica no servidor local.'
 for(const id of ['login','guest'])$('#'+id).hidden=signed
 for(const id of ['logout','saveOption','saveHint'])$('#'+id).hidden=!signed
 $('#validateKey').textContent=key?'Validar nova chave':'Validar chave'
 $('#saveKey').checked=false
 if(state.suffix&&key==='Sessão')$('#keyStatus').textContent+=' · A chave salva ••••'+state.suffix+' volta ao remover a temporária.'
 $('#level').textContent=(p.level||'')+' / '+(p.goal||'INGLÊS')
 $('#hello').textContent='Hello, '+(p.name||'')+'!'
 $('#next').textContent=history.find(l=>l.report)?.report.next_step||'Comece com uma conversa curta no seu nível.'
 const h=panel('history',history.length?'':'Suas aulas com transcrição aparecerão aqui.')
 const w=panel('words',Object.keys(cards).length?'':'As palavras da revisão aparecem aqui.')
 const g=panel('progress','')
 const stats=add(g,'article','')
 add(stats,'h2',history.length+' aulas · '+Math.floor(history.reduce((sum,l)=>sum+l.seconds,0)/60)+' min')
 add(stats,'p',Object.values(cards).reduce((n,c)=>n+(c.attempts||0),0)+' revisões de vocabulário')
 const errors=new Map()
 for(const l of history){
  const card=add(h,'article',''),r=l.report
  const date=new Date(l.date*1000).toLocaleString('pt-BR')
  add(card,'small',date+' · '+l.seconds+' s · '+l.level)
  add(card,'h2',l.mode+' '+l.topic)
  if(l.focus)add(card,'strong',l.focus)
  if(l.details){
   const vacancy=add(card,'details','')
   add(vacancy,'summary','Contexto da vaga')
   add(vacancy,'p',l.details)
  }
  if(r){
   add(card,'p',r.summary)
   if(l.mode==='Avaliação'&&r.estimate)add(g,'p',date+' · Estimativa CEFR '+r.estimate)
   for(const c of r.corrections){
    errors.set(c.category,(errors.get(c.category)||0)+1)
    add(card,'strong',c.original+' → '+c.corrected)
    add(card,'p',c.explanation)
   }
   for(const ex of r.exercises)add(card,'p',(l.focus?'Resposta · ':'Exercício · ')+ex)
   add(card,'p','Próximo passo · '+r.next_step)
  }else add(card,'p','Sem revisão disponível.')
  const details=add(card,'details','')
  add(details,'summary','Transcrição')
  for(const t of l.turns)add(details,'p',t.role+' · '+t.text)
 }
 for(const [error,count] of errors)if(count>1)add(stats,'p',error+' · '+count+' ocorrências')
 for(const [word,c] of Object.entries(cards)){
  const el=add(w,'article','')
  add(el,'h2',word)
  add(el,'p',c.translation)
  add(el,'small',c.due*1000<=Date.now()?'REVISAR AGORA':'REVISAR EM '+new Date(c.due*1000).toLocaleString())
 }
}
async function refresh(page){
 state=await api('data')
 render()
 show(page||(state.profile.name&&state.key?'home':'settings'))
}
async function run(fn){
 notify()
 try{await fn()}catch(e){notify(e.message)}
}
profile.onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  await api('profile',Object.fromEntries(new FormData(profile)))
  await refresh()
  if(!state.key)notify('Perfil salvo. Conecte sua chave para conversar.')
 })
}
$('#keyForm').onsubmit=e=>{
 e.preventDefault()
 const key=e.target.querySelector('input').value
 const save=!!cloud.account&&$('#saveKey').checked
 if(save&&state.suffix&&!confirm('Substituir a chave salva em todos os dispositivos?'))return
 e.target.reset()
 run(async()=>{
  if(!await confirmTerms())return
  notify('Validando com o Google…')
  await api('key',{key,save})
  await refresh()
  notify('Chave validada.')
 })
}
$('#login').onclick=()=>run(cloud.login)
$('#guest').onclick=()=>profile.elements.name.focus()
$('#logout').onclick=()=>run(cloud.logout)
const backupFile=$('#backupFile')
$('#import').onclick=()=>backupFile.click()
backupFile.onchange=()=>run(async()=>{
 const file=backupFile.files[0]
 backupFile.value=''
 if(!file||cloud.account||active)return
 const data=parseBackup(await file.text())
 const dialog=$('#confirmImport')
 $('#backupSummary').textContent=data.profile.name+' · '+data.profile.level+' · Aulas: '+data.history.length+' · Palavras: '+Object.keys(data.cards).length
 $('#overwriteWarning').hidden=!state.profile.name
 dialog.returnValue='cancel'
 dialog.showModal()
 await new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}))
 if(dialog.returnValue!=='restore'||cloud.account||active)return
 $('#import').disabled=true
 try{
  await api('import',data)
  await refresh('settings')
  notify('Progresso restaurado! '+(state.key?'Você já pode continuar.':'Conecte sua chave Gemini para iniciar uma aula.'))
 }finally{$('#import').disabled=false}
})
$('#export').onclick=()=>run(async()=>{
 const {profile,cards,history}=await api('data')
 if(!profile.name)throw Error('Salve seu perfil antes de exportar os dados.')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({profile,cards,history})],{type:'application/json'}))
 a.download='folonia.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
})
$('#remove').onclick=()=> (!state.suffix||state.key==='Sessão'||confirm('Remover a chave salva da conta em todos os dispositivos?'))&&run(async()=>{await api('key',undefined,'DELETE');await refresh('settings')})
$('#erase').onclick=()=>confirm(cloud.account?'Excluir seu progresso e a chave salva de todos os dispositivos? Seu login será mantido.':'Excluir o progresso deste visitante?')&&run(async()=>{
 await api('data',undefined,'DELETE')
 location.reload()
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||active)return
 if(b.dataset.page){notify();show(b.dataset.page)}
 if(b.dataset.mode)startLesson({mode:b.dataset.mode,topic:b.closest('#modes')?$('#topic').value:''})
})
$('#interviewForm').onsubmit=e=>{
 e.preventDefault()
 startLesson({mode:'Entrevista',...Object.fromEntries(new FormData(e.target))})
}
function startLesson(body){
 if(active)return
 run(async()=>{
  if(!state.key){show('settings');throw Error('Conecte sua chave primeiro.')}
  if(!await confirmTerms())return
  active=true
  show('live')
  try{
   const warning=await lesson(api,body)
   await refresh('history')
   notify(warning)
  }catch(e){show('home');throw e}
  finally{active=false}
 })
}
window.addEventListener('offline',()=>notify('Sem conexão. As aulas com IA exigem internet.'))
window.addEventListener('online',()=>state?notify():location.reload())
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  if(!reg)return
  function update(){
   if(reg.waiting&&navigator.serviceWorker.controller&&!active&&confirm('Atualizar FolonIA agora?')){
    navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
    reg.waiting.postMessage('activate')
   }
  }
  update()
  reg.addEventListener('updatefound',()=>reg.installing.addEventListener('statechange',update))
 })
}
run(async()=>{
 try{
  await cloud.initialize()
  await refresh()
 }catch(e){
  $('#loading').hidden=true
  if(cloud.enabled){
   $('#settings').hidden=false
   $('#account').hidden=false
   $('#login').hidden=!!cloud.account
   $('#logout').hidden=!cloud.account
   $('#guest').hidden=true
   $('#identity').textContent='Conexão com a conta indisponível'
  }
  if(!navigator.onLine){$('#settings').hidden=false;throw Error('Você está offline. Ouça as vozes salvas ou reconecte para acessar as aulas.')} throw e}
})
