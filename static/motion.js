const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const colors = ['#ff84cd', '#c3ff56', '#6951ff', '#35dcc5', '#ffbc35']

function burst(x, y, count, radius) {
 if (reduced.matches) return
 for (let i = 0; i < count; i++) {
  const angle = 2 * Math.PI * (i + Math.random()) / count
  const distance = radius * (.55 + Math.random() * .45)
  const dx = Math.cos(angle) * distance
  const dy = Math.sin(angle) * distance
  const spark = document.createElement('i')
  spark.className = 'spark'
  spark.style.background = colors[i % colors.length]
  spark.style.left = x + 'px'
  spark.style.top = y + 'px'
  document.body.append(spark)
  const animation = spark.animate([
   {transform: 'scale(.4)'},
   {transform: `translate(${dx*.75}px,${dy*.75}px) rotate(130deg)`, offset: .4},
   {transform: `translate(${dx}px,${dy + radius*.38}px) rotate(270deg) scale(.2)`, opacity: 0}
  ], {duration: 310 + radius * 4, easing: 'ease-out'})
  animation.onfinish = animation.oncancel = () => spark.remove()
 }
}

export function celebrate(button) {
 const box = button.getBoundingClientRect()
 burst(box.left + box.width / 2, box.top + box.height / 2, 26, 155)
}

document.addEventListener('pointerdown', event => {
 if (event.button || reduced.matches) return
 const stage = event.target.closest('.stage')
 if (stage) {
  stage.querySelector('.persona').animate([
   {rotate:'0deg'}, {rotate:'14deg',scale:'.88'}, {rotate:'-10deg',scale:'1.1'}, {rotate:'0deg',scale:'1'}
  ], 510)
 }
 if (stage || event.target.closest('button:not(:disabled)')) {
  burst(event.clientX, event.clientY, stage ? 14 : 6, stage ? 95 : 43)
 }
})

document.querySelectorAll('.stage').forEach(stage => {
 stage.addEventListener('pointermove', event => {
  if (reduced.matches || event.pointerType !== 'mouse') return
  const rect = stage.getBoundingClientRect()
  stage.style.setProperty('--x', (event.clientX - rect.left - rect.width / 2) * .085 + 'px')
  stage.style.setProperty('--y', (event.clientY - rect.top - rect.height / 2) * .075 + 'px')
 })
 stage.addEventListener('pointerleave', () => {
  stage.style.removeProperty('--x')
  stage.style.removeProperty('--y')
 })
})
