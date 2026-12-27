import {remote} from './cloud.js'
const $=s=>document.querySelector(s)
const endpoint='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token='
function decodePCM(data){
 return new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
}
export async function lesson(api,body){
 const ctx=new AudioContext({sampleRate:16000})
 let stream,socket,frame,timer,timeout,ready=false,stopped=false,started=false
 let muted=false,silent=false,deadline=0,cursor=0,retries=0,problem=''
 const turns=[],playing=new Set(),log=$('#log')
 log.replaceChildren()
 log.hidden=false
 $('#mode').textContent=body.focus?body.mode+' · '+body.focus:body.mode
 $('#speaker').textContent=''
 $('time').textContent='00:00'
 const status=text=>$('#connection').textContent=text
 status('Permita o microfone para começar')
 const gain=ctx.createGain(),out=ctx.createAnalyser(),mic=ctx.createAnalyser()
 gain.connect(out).connect(ctx.destination)
 function controls(){
  $('#mic').textContent=muted?'Ativar microfone':'Silenciar microfone'
  $('#sound').textContent=silent?'Ativar som':'Silenciar som'
  $('#captions').textContent=log.hidden?'Exibir legendas':'Ocultar legendas'
 }
 controls()
 const send=realtimeInput=>socket.send(JSON.stringify({realtimeInput}))
 $('#mic').onclick=()=>{
  muted=!muted
  stream?.getTracks().forEach(t=>t.enabled=!muted)
  if(muted&&ready)send({audioStreamEnd:true})
  controls()
 }
 $('#sound').onclick=()=>{silent=!silent;gain.gain.value=silent?0:1;controls()}
 $('#captions').onclick=()=>{log.hidden=!log.hidden;controls()}
 const canvas=$('canvas'),pen=canvas.getContext('2d'),bins=new Uint8Array(64)
 const stage=$('#live .stage'),speaker=$('#speaker')
 function draw(){
  const ai=playing.size>0
  $('#live').classList.toggle('speaking',ai)
  ;(ai?out:mic).getByteFrequencyData(bins)
  const volume=muted&&!ai?0:Math.max(...bins)
  const label=ai?'FolonIA falando':muted?'Microfone desligado':volume>110?'Você falando':'Ouvindo…'
  if(speaker.textContent!==label)speaker.textContent=label
  stage.style.setProperty('--volume',String(1+volume/1800))
  pen.clearRect(0,0,270,52)
  pen.fillStyle=ai?'#ac59ef':'#06a78c'
  bins.forEach((v,i)=>pen.fillRect(7+i*4,26-v/10,3,2+v/5))
  frame=requestAnimationFrame(draw)
 }
 function interrupt(){
  for(const source of playing)source.stop()
  playing.clear()
  cursor=0
 }
 function play(data){
  const pcm=decodePCM(data)
  const buffer=ctx.createBuffer(1,pcm.length,24000)
  buffer.copyToChannel(Float32Array.from(pcm,x=>x/32768),0)
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.connect(gain)
  playing.add(source)
  source.onended=()=>playing.delete(source)
  cursor=Math.max(cursor,ctx.currentTime)
  source.start(cursor)
  cursor+=buffer.duration
 }
 function append(role,text){
  if(!text)return
  if(turns.at(-1)?.role!==role||turns.at(-1).text.length+text.length>12000){
   turns.push({role,text:''})
   log.append(document.createElement('p'))
  }
  turns.at(-1).text+=text
  log.lastChild.textContent=role+' · '+turns.at(-1).text
  log.scrollTop=log.scrollHeight
 }
 let resolve
 const done=new Promise(r=>resolve=r)
 function stop(message=''){
  if(stopped)return
  stopped=true
  problem=message
  ready=false
  clearTimeout(timeout)
  clearInterval(timer)
  cancelAnimationFrame(frame)
  stage.style.removeProperty('--volume')
  $('#live').classList.remove('speaking')
  socket?.close()
  stream?.getTracks().forEach(t=>t.stop())
  interrupt()
  ctx.close()
  status('Encerrando e salvando…')
  resolve()
 }
 $('#end').onclick=()=>stop()
 const unload=()=>{
  if(started&&!remote())navigator.sendBeacon('/api/finish',new Blob([JSON.stringify({turns})],{type:'application/json'}))
  stop()
 }
 async function connect(resume){
  status(resume?'Reconectando…':'Conectando ao Gemini…')
  const info=await api('start'+(resume?'?resume=true':''),body)
  started=true
  if(stopped)return
  deadline=Date.now()+info.seconds*1000
  const ws=socket=new WebSocket(endpoint+encodeURIComponent(info.token))
  ws.binaryType='arraybuffer'
  timeout=setTimeout(()=>ws.close(),15000)
  ws.onopen=()=>ws.send(JSON.stringify({setup:{model:info.model}}))
  ws.onmessage=e=>{
   if(stopped||socket!==ws)return
   const msg=JSON.parse(typeof e.data==='string'?e.data:new TextDecoder().decode(e.data))
   if(msg.setupComplete){
    clearTimeout(timeout)
    ready=true
    status('● Conectado')
    send({text:resume?'Resume our lesson. Recent transcript: '+JSON.stringify(turns.slice(-4)).slice(-1800):'Start the lesson now.'})
   }
   if(msg.error)return stop(msg.error.code===429?'Cota atingida.':'Falha na sessão Gemini.')
   if(msg.goAway)ws.close()
   const c=msg.serverContent
   if(!c)return
   if(c.interrupted)interrupt()
   append('Você',c.inputTranscription?.text)
   append('FolonIA',c.outputTranscription?.text)
   for(const part of c.modelTurn?.parts||[])if(part.inlineData?.mimeType.startsWith('audio/'))play(part.inlineData.data)
   if(turns.length>=600)stop('Limite de transcrição atingido.')
  }
  ws.onclose=e=>{
   if(stopped)return
   ready=false
   interrupt()
   clearTimeout(timeout)
   if(/quota|exhausted|429/i.test(e.reason))return stop('Cota do Gemini atingida.')
   if(++retries>3)return stop('Conexão perdida. Confira modelo, chave e rede.')
   status('Conexão perdida. Tentando novamente…')
   timeout=setTimeout(()=>connect(true).catch(e=>stop(e.message)),1000*retries)
  }
 }
 try{
  await ctx.resume()
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
  if(stopped){stream.getTracks().forEach(t=>t.stop());return ''}
  await ctx.audioWorklet.addModule('./static/pcm.js')
  const capture=new AudioWorkletNode(ctx,'capture')
  ctx.createMediaStreamSource(stream).connect(mic).connect(capture).connect(ctx.destination)
  capture.port.onmessage=({data})=>{
   if(ready&&!muted&&socket.readyState===1&&socket.bufferedAmount<65536)
    send({audio:{mimeType:'audio/pcm;rate=16000',data:btoa(String.fromCharCode(...new Uint8Array(data)))}})
  }
  if(stopped)return ''
  draw()
  window.addEventListener('pagehide',unload)
  timer=setInterval(()=>{
   if(!deadline)return
   const left=Math.max(0,Math.ceil((deadline-Date.now())/1000))
   $('time').textContent=new Date(left*1000).toISOString().slice(14,19)+' restantes'
   if(!left)stop()
  },500)
  await connect(false)
  await done
 }catch(e){
  stop(e.name==='NotAllowedError'?'Permita acesso ao microfone.':e.message)
 }finally{
  window.removeEventListener('pagehide',unload)
  stop()
 }
 if(started){
  status('Preparando revisão…')
  const result=await api('finish',{turns})
  return result.warning||problem||(!turns.length?'Sem transcrição para salvar.':'')
 }
 return problem
}

// Keep decoded, public clips in memory for instant replays.
const samples=new Map()
export async function previewVoice(voice,signal,onPlay){
 const ctx=new AudioContext()
 const close=()=>{if(ctx.state!=='closed')ctx.close()}
 signal.addEventListener('abort',close,{once:true})
 try{
  await ctx.resume()
  if(signal.aborted)return
  if(!samples.has(voice)){
   const response=await fetch('./static/voices/'+encodeURIComponent(voice)+'.mp3',{signal})
   if(!response.ok)throw Error('Amostra indisponível.')
   samples.set(voice,await ctx.decodeAudioData(await response.arrayBuffer()))
  }
  if(signal.aborted)return
  const source=ctx.createBufferSource()
  source.buffer=samples.get(voice)
  source.connect(ctx.destination)
  onPlay()
  await new Promise(resolve=>{
   signal.addEventListener('abort',resolve,{once:true})
   source.onended=resolve
   source.start()
  })
 }finally{
  signal.removeEventListener('abort',close)
  close()
 }
}
