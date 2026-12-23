const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
const raiz = document.documentElement
const NS = 'http://www.w3.org/2000/svg'

/* Fundo: fios de seda que cedem ao cursor */
const tela = $('#seda'), ctx = tela.getContext('2d')
const PONTOS = 14
const mouse = { x: -999, y: -999, vx: 0 }
let L = 0, A = 0, fios = [], cor, forca

function lerTema() {
  const c = getComputedStyle(raiz)
  cor = c.getPropertyValue('--seda')
  forca = +c.getPropertyValue('--forca')
  $('meta[name=theme-color]').content = c.getPropertyValue('--fundo')
}
function medirSeda() {
  const r = Math.min(devicePixelRatio, 2), antes = L
  L = tela.clientWidth; A = tela.clientHeight
  tela.width = L * r; tela.height = A * r
  ctx.setTransform(r, 0, 0, r, 0, 0)
  if (L !== antes) { // no celular a altura muda com a barra do navegador; os fios ficam
    const n = Math.round(Math.max(16, L / 30))
    fios = Array.from({ length: n }, (_, i) => ({
      x: (i + .15 + Math.random() * .7) / n * L, fase: Math.random() * 6.28, fundo: Math.random(),
      d: new Float32Array(PONTOS), v: new Float32Array(PONTOS),
    }))
  }
  if (calmo) desenharSeda(0)
}
function desenharSeda(t) {
  ctx.clearRect(0, 0, L, A)
  const f0 = forca * (L < 700 ? .6 : 1) * Math.max(.42, 1 - scrollY / A * .6) // discreto onde há texto para ler
  for (const f of fios) {
    const X = []
    for (let i = 0; i < PONTOS; i++) {
      const u = i / (PONTOS - 1), dx = f.x + f.d[i] - mouse.x, dist = Math.hypot(dx, u * A - mouse.y)
      if (dist < 140) f.v[i] += (dx < 0 ? -1 : 1) * (1 - dist / 140) * 1.3 + mouse.vx * .03
      f.v[i] = (f.v[i] - f.d[i] * .012) * .95
      f.d[i] += f.v[i]
      X.push(f.x + f.d[i] + Math.sin(t / 2800 + f.fase + u * 3 + scrollY / 900) * 12)
    }
    ctx.beginPath()
    ctx.moveTo(X[0], -2)
    for (let i = 1; i < PONTOS - 1; i++) ctx.quadraticCurveTo(X[i], i / (PONTOS - 1) * A, (X[i] + X[i + 1]) / 2, (i + .5) / (PONTOS - 1) * A)
    ctx.lineTo(X[PONTOS - 1], A + 2)
    ctx.strokeStyle = `rgb(${cor} / ${f0 * (.25 + f.fundo * .75)})`
    ctx.lineWidth = .6 + f.fundo * .8
    ctx.stroke()
  }
  mouse.vx *= .8
  if (!calmo) requestAnimationFrame(desenharSeda)
}
addEventListener('pointermove', e => {
  mouse.vx = Math.max(-40, Math.min(40, e.clientX - mouse.x))
  mouse.x = e.clientX; mouse.y = e.clientY
})
raiz.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999 })
addEventListener('resize', medirSeda)
lerTema()
medirSeda()
if (!calmo) requestAnimationFrame(desenharSeda)

$('#tema').addEventListener('click', () => {
  raiz.dataset.tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro'
  try { localStorage.tema = raiz.dataset.tema } catch {}
  lerTema()
  if (calmo) desenharSeda(0)
})

/* A agulha costura a página conforme a rolagem */
const pano = $('#pano'), linha = $('#fio > path'), ponta = $('#ponta'), nos = $$('.ponto')
let total = 0, tabela = [], alturas = [], y = 0, andando = false

function tracar() {
  const o = pano.getBoundingClientRect(), f = $('#figura').getBoundingClientRect()
  const em = (r, x, k) => [r.x - o.x + r.width * x, r.y - o.y + r.height * k]
  const pts = nos.map(n => em(n.getBoundingClientRect(), .5, .5))
  alturas = pts.map(p => p[1])
  // Desce pela margem direita, entra na lua, passa por trás do retrato e sai pela esquerda.
  let ax = o.width - Math.max(9, Math.min(48, o.width * .025)), ay = 0, d = `M${ax} 0`
  const liga = ([x, yy], sx = 0) => { const m = (yy - ay) / 2; d += `C${ax + sx} ${ay + m} ${x - sx} ${yy - m} ${x} ${yy}`; ax = x; ay = yy }
  liga([ax, em(f, 0, .02)[1]]); liga(em(f, .86, .3)); liga(em(f, .04, .66)); liga(em(f, .02, .8))
  pts.forEach((p, i) => {
    // Só cruza a página depois do último texto, já no rodapé.
    if (i === pts.length - 1) liga([ax, $('#contato').getBoundingClientRect().y - o.y + 8])
    liga(p, i && i < pts.length - 1 ? (i % 2 ? 16 : -16) : 0)
  })
  linha.setAttribute('d', d)
  total = linha.getTotalLength()
  tabela = Array.from({ length: 401 }, (_, i) => linha.getPointAtLength(total * i / 400).y)
  linha.style.strokeDasharray = `${total} ${total}`
  pintar()
}
function comprimentoEm(alvo) { // a linha só desce, então a busca binária basta
  let a = 0, b = 400
  while (b - a > 1) { const m = (a + b) >> 1; if (tabela[m] < alvo) a = m; else b = m }
  const k = (alvo - tabela[a]) / (tabela[b] - tabela[a] || 1)
  return total * (a + Math.max(0, Math.min(1, k))) / 400
}
function pintar() {
  const c = calmo ? total : comprimentoEm(y)
  linha.style.strokeDashoffset = total - c
  const p = linha.getPointAtLength(c), q = linha.getPointAtLength(Math.max(0, c - 6))
  ponta.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI || 90})`)
  nos.forEach((n, i) => n.classList.toggle('passou', calmo || alturas[i] <= y + 2))
}
function andar() {
  const fim = scrollY + innerHeight >= raiz.scrollHeight - 4
  const alvo = Math.min(alturas.at(-1), fim ? Infinity : scrollY + innerHeight * .74)
  y += (alvo - y) * .09
  if (Math.abs(alvo - y) < .5) y = alvo
  pintar()
  andando = y !== alvo
  if (andando) requestAnimationFrame(andar)
}
const seguir = () => { if (!andando && !calmo) { andando = true; requestAnimationFrame(andar) } }
addEventListener('scroll', seguir, { passive: true })
new ResizeObserver(() => { tracar(); seguir() }).observe(pano)

/* Diagramas */
const DICA = raiz.lang === 'en' ? 'Click a part to see what it does.' : 'Clique numa peça para ver o que ela faz.'
for (const q of $$('.quadro')) {
  const svg = q.querySelector('svg'), nota = q.nextElementSibling
  let escolhido
  const ligar = () => {
    const o = q.getBoundingClientRect(), emPe = getComputedStyle(q).flexDirection === 'column'
    svg.replaceChildren()
    q.dataset.ligas.split(' ').forEach((l, i) => {
      const [a, b] = l.split('-').map(id => q.querySelector(`[data-no="${id}"]`).getBoundingClientRect())
      let d
      if (emPe) {
        const x1 = a.x + a.width / 2 - o.x, y1 = a.bottom - o.y, x2 = b.x + b.width / 2 - o.x, y2 = b.y - o.y, m = (y1 + y2) / 2
        d = `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}`
      } else {
        const x1 = a.right - o.x, y1 = a.y + a.height / 2 - o.y, x2 = b.x - o.x, y2 = b.y + b.height / 2 - o.y, m = (x1 + x2) / 2
        d = `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`
      }
      const p = document.createElementNS(NS, 'path')
      p.setAttribute('d', d)
      p.classList.toggle('viva', l.split('-').includes(escolhido))
      svg.append(p)
      if (calmo) return
      const c = document.createElementNS(NS, 'circle')
      c.setAttribute('r', 3.5)
      c.innerHTML = `<animateMotion dur="2.8s" begin="${-i * .7}s" repeatCount="indefinite" path="${d}"/>`
      svg.append(c)
    })
  }
  nota.textContent = DICA
  q.addEventListener('click', e => {
    const b = e.target.closest('.no')
    if (!b) return
    escolhido = b.dataset.no
    q.querySelectorAll('.no').forEach(n => n.setAttribute('aria-pressed', n === b))
    nota.textContent = b.dataset.nota
    ligar()
  })
  new ResizeObserver(ligar).observe(q)
}
