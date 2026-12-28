// El formulario no guarda nada: arma el mensaje y lo abre en WhatsApp o en el mail de la persona.
import { PRODUCTOS } from './productos.js'
import { $, crear } from './dom.js'

const WHATSAPP = '5491162758802', MAIL = 'info@sistemasdecargas.com.ar'

$('c-producto').append(crear('option', { value: '', textContent: 'Todavía no sé' }), ...PRODUCTOS.map((p) => crear('option', { value: p.nombre, textContent: p.nombre })))
const pedido = PRODUCTOS.find((p) => p.id === new URLSearchParams(location.search).get('producto'))
if (pedido) $('c-producto').value = pedido.nombre

$('consulta').addEventListener('submit', (e) => {
  e.preventDefault()
  const d = new FormData(e.target), producto = d.get('producto')
  const texto = `Hola, soy ${d.get('nombre')}.\n${producto ? `Me interesa: ${producto}.\n` : ''}\n${d.get('mensaje')}`
  if (e.submitter?.value === 'mail') location.href = `mailto:${MAIL}?subject=${encodeURIComponent(`Consulta${producto ? `: ${producto}` : ' desde la web'}`)}&body=${encodeURIComponent(texto)}`
  else open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
})
