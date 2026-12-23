const root = document.querySelector('#landing')
const find = selector => root.querySelector(selector)
const menu = find('.menu')
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open))
  find('#links').classList.toggle('shown', open)
}
menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true')
root.addEventListener('click', event => { if (!menu.contains(event.target)) toggle(false) })
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggle(false)
    menu.focus()
  }
})

function gallery(selector, key, entries) {
  entries.forEach(([id, title, photo], index) => {
    const link = document.createElement('a')
    link.href = '?plan=1&' + key + '=' + id
    link.style.setProperty('--delay', index * 65 + 'ms')
    const img = new Image()
    img.alt = ''
    img.loading = 'lazy'
    img.src = 'https://images.unsplash.com/photo-' + photo + '?auto=format&fit=crop&w=780&q=82'
    const caption = document.createElement('span')
    caption.textContent = title
    link.append(img, caption)
    find(selector).append(link)
  })
}
gallery('#occasions', 'occasion', [
  ['wedding','Weddings','1519741497674-611481863552'],
  ['birthday','Birthdays','1530103862676-de8c9debad1d'],
  ['corporate','Corporate events','1511578314322-379afb476865']
])
gallery('#collection', 'service', [
  ['venue','Venues','1464366400600-7168b8af9bc3'],
  ['catering','Catering','1555244162-803834f70033'],
  ['decor','Decor & florals','1511795409834-ef04bbd61622'],
  ['photography','Photography','1492691527719-9d1e07e534b4']
])
const slider = find('#discount')
function preview() {
  const price = '₹' + (100000 - 1000 * slider.valueAsNumber).toLocaleString('en-IN')
  find('#percent').textContent = slider.value + '%'
  find('#amount').textContent = price
  find('#message').textContent = '“Could you cater dinner for 100 guests at ' + price + ', including service and setup?”'
}
slider.oninput = preview
preview()
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('arrive')
      observer.unobserve(entry.target)
    }
  }))
  root.querySelectorAll('.photos a, .steps article, .partners, .band .pa-card').forEach(el => observer.observe(el))
}
