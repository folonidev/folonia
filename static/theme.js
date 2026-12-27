// Apply the saved palette before the first paint. No preference follows the OS.
{
 const system=matchMedia('(prefers-color-scheme: dark)')
 const root=document.documentElement
 const scheme=document.querySelector('meta[name="color-scheme"]')
 let preference=null
 try{
  const saved=localStorage.getItem('theme')
  if(saved==='light'||saved==='dark')preference=saved
 }catch{}
 function applyTheme(){
  const dark=preference===null?system.matches:preference==='dark'
  root.classList.toggle('dark',dark)
  // Prevent automatic darkening of the light palette on mobile browsers.
  const palette=dark?'dark':'only light'
  root.style.colorScheme=palette
  scheme.content=palette
  document.querySelector('meta[name="theme-color"]').content=dark?'#16132e':'#faf8ff'
  const reset=document.querySelector('#systemTheme')
  if(reset)reset.hidden=preference===null
 }
 function selectTheme(value){
  preference=value
  applyTheme()
  try{
   if(value===null)localStorage.removeItem('theme')
   else localStorage.setItem('theme',value)
  }catch{}
 }
 applyTheme()
 system.addEventListener('change',applyTheme)
 document.addEventListener('DOMContentLoaded',()=>{
  document.querySelector('#theme').onclick=()=>{
   selectTheme(root.classList.contains('dark')?'light':'dark')
  }
  const reset=document.querySelector('#systemTheme')
  if(reset){
   reset.hidden=preference===null
   reset.onclick=()=>selectTheme(null)
  }
 })
}
