const nav = document.getElementById('nav'), menu = document.getElementById('menu')
const abrir = (v) => { nav.classList.toggle('abierto', v); menu.setAttribute('aria-expanded', v) }
menu.addEventListener('click', () => abrir(!nav.classList.contains('abierto')))
nav.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false) })
addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false) })
