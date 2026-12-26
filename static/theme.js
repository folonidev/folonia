// Apply the saved palette before the first paint.
{
 const system=matchMedia('(prefers-color-scheme: dark)')
 const root=document.documentElement
 let preference
 try{preference=localStorage.getItem('theme')}catch{}
 function applyTheme(){
  const dark=preference?preference==='dark':system.matches
  root.classList.toggle('dark',dark)
  document.querySelector('meta[name="theme-color"]').content=dark?'#16132e':'#faf8ff'
 }
 applyTheme()
 system.addEventListener('change',applyTheme)
 document.addEventListener('DOMContentLoaded',()=>{
  document.querySelector('#theme').onclick=()=>{
   preference=root.classList.contains('dark')?'light':'dark'
   applyTheme()
   try{localStorage.setItem('theme',preference)}catch{}
  }
 })
}
