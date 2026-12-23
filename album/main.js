import { julgar, rodada, JANELA } from './regras.js'

const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const calmo = matchMedia('(prefers-reduced-motion: reduce)')
const espera = ms => new Promise(r => setTimeout(r, ms))

/* Nome: as letras alargam perto do cursor */
const nome = $('#nome')
for (const linha of nome.children) linha.innerHTML = [...linha.textContent].map(l => `<i>${l}</i>`).join('')
const letras = [...nome.querySelectorAll('i')]
if (matchMedia('(hover: hover)').matches && !calmo.matches) {
  nome.addEventListener('pointermove', e => {
    // Lê tudo antes de escrever para não forçar um reflow por letra.
    const caixas = letras.map(l => l.getBoundingClientRect())
    letras.forEach((l, i) => {
      const c = caixas[i]
      const d = Math.hypot(e.clientX - c.x - c.width / 2, e.clientY - c.y - c.height / 2) / c.height
      l.style.setProperty('--w', `${Math.round(66 + 74 * Math.max(0, 1 - d / 1.5))}%`)
    })
  })
  nome.addEventListener('pointerleave', () => letras.forEach(l => l.style.removeProperty('--w')))

  /* Figurinhas brilhantes inclinam com o cursor */
  for (const el of $$('.inclina')) {
    el.addEventListener('pointermove', e => {
      const c = el.getBoundingClientRect()
      const x = (e.clientX - c.x) / c.width, y = (e.clientY - c.y) / c.height
      el.style.setProperty('--ry', `${(x - .5) * 16}deg`)
      el.style.setProperty('--rx', `${(.5 - y) * 16}deg`)
      el.style.setProperty('--bx', `${x * 100}%`)
      el.style.setProperty('--brilho', .75)
    })
    el.addEventListener('pointerleave', () => ['--rx', '--ry', '--brilho'].forEach(p => el.style.removeProperty(p)))
  }
}

/* Álbum */
const vagas = $$('.vaga')
const monte = $('#monte'), bandeja = $('#bandeja')
const nomeDa = v => v.closest('article').dataset.nome

function atualizar(vaga) {
  const colada = vaga.classList.contains('colada')
  vaga.setAttribute('aria-label', `${colada ? 'Descolar' : 'Colar'} figurinha ${nomeDa(vaga)}`)
  const n = vagas.filter(v => v.classList.contains('colada')).length
  if (n === vagas.length) $('#contagem').innerHTML = 'Álbum completo. <a href="#gostos">Agora enfrente o chefe</a>'
  else $('#contagem').textContent = `${n} de ${vagas.length} coladas`
  $('#colar-todas').hidden = n === vagas.length
}

function marcar(vaga, colada) {
  vaga.classList.toggle('colada', colada)
  if (vaga.miniatura) vaga.miniatura.hidden = colada
  atualizar(vaga)
}

async function rolarAte(el) {
  el.scrollIntoView({ block: 'center', behavior: calmo.matches ? 'instant' : 'smooth' })
  let antes
  do { antes = el.getBoundingClientRect().top; await espera(90) } while (Math.abs(el.getBoundingClientRect().top - antes) > 1)
}

async function voarAte(vaga, origem) {
  const de = origem.getBoundingClientRect()
  origem.hidden = true
  await rolarAte(vaga)
  if (vaga.classList.contains('colada')) return
  if (!calmo.matches) {
    const ate = vaga.getBoundingClientRect()
    const clone = vaga.cloneNode(true)
    clone.classList.add('colada', 'voando')
    clone.inert = true
    clone.style.cssText = `left:${ate.x}px;top:${ate.y}px;width:${ate.width}px;height:${ate.height}px`
    document.body.append(clone)
    const dx = de.x + de.width / 2 - ate.x - ate.width / 2, dy = de.y + de.height / 2 - ate.y - ate.height / 2
    await clone.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${de.width / ate.width}) rotate(-14deg)` },
      { transform: 'scale(1.14) rotate(5deg)', offset: .75 },
      { transform: 'none' },
    ], { duration: 620, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished
    clone.remove()
  }
  marcar(vaga, true)
  vaga.focus({ preventScroll: true })
}

vagas.forEach((vaga, i) => {
  vaga.style.setProperty('--torto', `${[-1.6, 1.2, -.8, 1.9][i % 4]}deg`)
  vaga.addEventListener('click', () => {
    const colar = !vaga.classList.contains('colada')
    marcar(vaga, colar)
    if (colar && !calmo.matches) vaga.firstElementChild.animate([{ transform: 'scale(1.18) rotate(4deg)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' })
  })
  const mini = document.createElement('button')
  mini.type = 'button'
  mini.setAttribute('aria-label', `Colar ${nomeDa(vaga)} no álbum`)
  mini.append(vaga.firstElementChild.cloneNode(true))
  mini.addEventListener('click', () => voarAte(vaga, mini))
  vaga.miniatura = mini
  monte.append(mini)
  atualizar(vaga)
})

const pacote = $('#pacote')
pacote.addEventListener('click', async () => {
  pacote.classList.add('aberto')
  if (!calmo.matches) {
    pacote.querySelector('.pacote-topo').animate([{}, { transform: 'translate(70px,-130px) rotate(50deg)', opacity: 0 }], { duration: 500, easing: 'ease-out', fill: 'forwards' })
    await espera(220)
  }
  bandeja.hidden = false
  document.body.classList.add('com-bandeja')
  if (!calmo.matches) {
    const p = pacote.getBoundingClientRect()
    const minis = [...monte.children].filter(m => !m.hidden)
    monte.style.overflow = 'visible' // senão a bandeja corta as figurinhas durante o voo
    const voos = minis.map((m, i) => {
      const c = m.getBoundingClientRect()
      const x = p.x + p.width / 2 - c.x - c.width / 2, y = p.y + 60 - c.y
      return m.animate([
        { transform: `translate(${x}px,${y}px) scale(.8)`, opacity: 0 },
        { transform: `translate(${x + (i - minis.length / 2) * 34}px,${y - 150}px) scale(1.7) rotate(${(i - minis.length / 2) * 9}deg)`, opacity: 1, offset: .4 },
        { transform: 'none', opacity: 1 },
      ], { duration: 950, delay: i * 45, easing: 'ease-in-out', fill: 'backwards' }).finished
    })
    pacote.animate([{}, { transform: 'translateY(160px) rotate(-30deg)', opacity: 0 }], { duration: 500, delay: 700, fill: 'forwards' })
    await Promise.all(voos)
    monte.style.overflow = ''
  }
  pacote.hidden = true
  monte.querySelector('button:not([hidden])')?.focus({ preventScroll: true })
}, { once: true })

$('#colar-todas').addEventListener('click', async () => {
  await rolarAte($('#projetos h2'))
  for (const v of vagas) { if (!v.classList.contains('colada')) { marcar(v, true); if (!calmo.matches) await espera(70) } }
})
$('#fechar').addEventListener('click', () => { bandeja.hidden = true; document.body.classList.remove('com-bandeja') })

/* Ferramentas: só vira botão o que aparece em algum projeto */
const projetos = $$('[data-stack]')
const usos = $('#usos')
for (const dd of $$('#grupos dd')) {
  dd.replaceChildren(...dd.textContent.split(', ').map(t => {
    const em = projetos.filter(p => p.dataset.stack.split(',').includes(t))
    const el = document.createElement(em.length ? 'button' : 'span')
    el.textContent = t
    if (em.length) {
      el.type = 'button'
      el.setAttribute('aria-pressed', 'false')
      el.addEventListener('click', () => {
        $$('#grupos button').forEach(b => b.setAttribute('aria-pressed', b === el))
        usos.innerHTML = `<h3>${t}</h3><ul>${em.map(p => `<li><a href="#${p.id}">${p.dataset.nome}</a></li>`).join('')}</ul>`
      })
    }
    return el
  }))
}
$('#grupos button').click()

/* Chefe */
const TOTAL = 6
const arena = $('#arena'), anel = $('#anel'), defletir = $('#defletir'), msg = $('#luta-msg'), foto = $('#chefe-foto')
let luta = null, ataque = null

function placar() {
  $('#postura i').style.width = `${luta.postura / TOTAL * 100}%`
  $('#postura').setAttribute('aria-valuenow', luta.postura)
  $('#vidas').setAttribute('aria-label', `${luta.vidas} vidas`)
  $$('#vidas i').forEach((v, i) => v.classList.toggle('gasta', i >= luta.vidas))
}

function comecar() {
  luta = { postura: 0, vidas: 3 }
  foto.src = '../img/chefe.webp'
  foto.alt = 'Murilo encarando a câmera, muito sério'
  $('#chefe-nome').textContent = 'Murilo, o Sério'
  arena.className = 'arena lutando'
  defletir.textContent = 'Defletir'
  msg.textContent = 'Espere o anel fechar.'
  placar()
  arena.scrollIntoView({ block: 'nearest', behavior: calmo.matches ? 'instant' : 'smooth' })
  setTimeout(atacar, 1100)
}

function atacar() {
  const duracao = 700 + Math.random() * 650
  const perigo = luta.postura > 0 && Math.random() < .22
  arena.classList.toggle('perigoso', perigo)
  ataque = { perigo, impacto: performance.now() + duracao }
  ataque.anim = anel.animate([{ transform: 'scale(3.4)', opacity: .3 }, { transform: 'scale(1)', opacity: 1 }], { duration: duracao })
  ataque.fim = setTimeout(resolver, duracao + JANELA, null)
}

function resolver(atraso) {
  const { perigo, anim, fim } = ataque
  clearTimeout(fim)
  anim.cancel()
  ataque = null
  arena.classList.remove('perigoso')
  const r = julgar(atraso, perigo)
  if (r === 'golpe') {
    luta.vidas--
    msg.textContent = perigo ? 'Esse era para deixar passar.' : atraso === null ? 'Tarde demais.' : atraso < 0 ? 'Cedo demais.' : 'Por pouco.'
    if (!calmo.matches) arena.animate([{ transform: 'translateX(-14px)' }, { transform: 'translateX(11px)' }, { transform: 'translateX(-6px)' }, { transform: 'none' }], 260)
  } else {
    if (r === 'deflexao') { luta.postura++; faiscas() }
    msg.textContent = r === 'deflexao' ? 'Deflexão!' : 'Boa, deixou passar.'
  }
  placar()
  if (!luta.vidas || luta.postura === TOTAL) terminar(luta.vidas > 0)
  else setTimeout(atacar, 380 + Math.random() * 500)
}

async function terminar(venceu) {
  luta = null
  arena.className = `arena ${venceu ? 'venceu' : 'morreu'}`
  $('#fim').textContent = venceu ? 'Ele sorriu' : 'Morte'
  msg.textContent = venceu ? 'Postura quebrada. Era só fachada, ele é gente boa.' : 'Acontece com todo mundo em Ashina.'
  if (venceu) {
    foto.src = '../img/sorriso.webp'
    foto.alt = 'Murilo sorrindo dentro de um carro'
    $('#chefe-nome').textContent = 'Murilo, o Simpático'
  }
  defletir.disabled = true // quem estava martelando o botão não reinicia sem querer
  await espera(900)
  defletir.disabled = false
  defletir.textContent = 'Lutar de novo'
  defletir.focus({ preventScroll: true })
}

function faiscas() {
  if (calmo.matches) return
  for (let i = 0; i < 16; i++) {
    const f = document.createElement('span')
    f.className = 'faisca'
    arena.append(f)
    const a = Math.random() * 360, d = 90 + Math.random() * 170
    f.animate([{ transform: `rotate(${a}deg) translateX(30px)` }, { transform: `rotate(${a}deg) translateX(${d}px) scaleX(.2)`, opacity: 0 }], { duration: 260 + Math.random() * 260, easing: 'ease-out' }).onfinish = () => f.remove()
  }
}

function apertar(e) {
  e.preventDefault()
  if (!luta) { if (e.currentTarget === defletir) comecar() }
  else if (ataque) resolver(performance.now() - ataque.impacto)
}
// pointerdown em vez de click: o click só dispara ao soltar e estraga o tempo da deflexão.
defletir.addEventListener('pointerdown', e => { if (luta) apertar(e) })
defletir.addEventListener('click', e => { if (!luta && !defletir.disabled) apertar(e) })
defletir.addEventListener('keydown', e => { if (luta && !e.repeat && (e.key === ' ' || e.key === 'Enter')) apertar(e) })
arena.addEventListener('pointerdown', e => { if (luta) apertar(e) })

/* Fios de seda: corda dedilhada por Karplus-Strong */
let audio
function dedilhar(freq) {
  audio ??= new AudioContext()
  audio.resume()
  const taxa = audio.sampleRate, periodo = Math.round(taxa / freq)
  const buffer = audio.createBuffer(1, taxa * 2, taxa), d = buffer.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = i < periodo ? Math.random() * 2 - 1 : (d[i - periodo] + d[i - periodo + 1]) * .498
  const som = new AudioBufferSourceNode(audio, { buffer })
  som.connect(new GainNode(audio, { gain: .22 })).connect(audio.destination)
  som.start()
}

const fios = $('#fios')
let notas = $('#escalas button').dataset.notas.split(',')
let tocando = null
for (let i = 0; i < 8; i++) {
  const b = document.createElement('button')
  b.type = 'button'
  b.setAttribute('aria-label', `Fio ${i + 1}`)
  b.innerHTML = '<svg viewBox="0 0 100 280" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0Q50 140 50 280"/></svg>'
  const fio = b.querySelector('path')
  b.tocar = () => {
    dedilhar(196 * 2 ** (notas[i] / 12))
    if (calmo.matches) return
    const inicio = performance.now()
    const vez = b.vez = {}
    requestAnimationFrame(function quadro(agora) {
      if (b.vez !== vez) return
      const t = Math.max(0, agora - inicio)
      const x = 50 + 60 * Math.exp(-t / 380) * Math.sin(t / 14)
      fio.setAttribute('d', `M50 0Q${t < 2200 ? x : 50} 140 50 280`)
      if (t < 2200) requestAnimationFrame(quadro)
    })
  }
  b.addEventListener('click', e => { if (!e.detail) b.tocar() }) // teclado; o ponteiro toca no pointerdown
  fios.append(b)
}
const fioEm = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#fios button')
fios.addEventListener('pointerdown', e => { tocando = fioEm(e); tocando?.tocar() })
fios.addEventListener('pointermove', e => {
  const fio = fioEm(e)
  if (fio === tocando) return
  tocando = fio
  if (audio) fio?.tocar() // o navegador só libera som depois do primeiro clique
})
fios.addEventListener('pointerleave', () => { tocando = null })
for (const b of $$('#escalas button')) b.addEventListener('click', async () => {
  $$('#escalas button').forEach(x => x.setAttribute('aria-pressed', x === b))
  notas = b.dataset.notas.split(',')
  for (const f of fios.children) { f.tocar(); await espera(110) }
})

/* O gênio do crime */
const craque = c => `<svg viewBox="0 0 120 150" aria-hidden="true"><path fill="#8FB4FF" d="M0 0h120v150H0z"/><path fill="#1E8F63" d="M0 112h120v38H0z"/>${c.estrela ? '<path fill="#fff" d="M102 8l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>' : ''}
<path fill="${c.meia}" d="M45 122h11v18H45zM64 122h11v18H64z"/><path fill="#fff" d="M41 104h38v18H64l-4-8-4 8H41z"/><path fill="#8A5230" d="M28 74h10v30H28zM82 74h10v30H82zM54 54h12v14H54z"/>
<path fill="#FFC917" d="M26 66h68v18H82v24H38V84H26z"/>${Array.from({ length: c.faixas }, (_, i) => `<path fill="#2340D9" d="M38 ${88 + i * 7}h44v3H38z"/>`).join('')}
<text x="60" y="84" font-family="Anybody" font-weight="900" font-size="17" text-anchor="middle" fill="#121C4F">${c.numero}</text>
<circle cx="60" cy="38" r="21" fill="#8A5230"/><path fill="${c.cabelo}" d="M37 36a23 23 0 0146 0c-8-9-38-9-46 0z"/><circle cx="52" cy="38" r="2.6" fill="#121C4F"/><circle cx="68" cy="38" r="2.6" fill="#121C4F"/>
<path d="${c.sorriso ? 'M51 47q9 8 18 0' : 'M51 51q9-6 18 0'}" fill="none" stroke="#121C4F" stroke-width="3" stroke-linecap="round"/></svg>`

let jogo, presos = 0
function novaRodada() {
  jogo = rodada(jogo?.falha)
  $('#craques').innerHTML = jogo.craques.map((c, i) => `<button type="button" aria-label="Figurinha ${i + 1}: camisa ${c.numero}, ${c.faixas} faixas, ${c.sorriso ? 'sorrindo' : 'sério'}, ${c.estrela ? 'com' : 'sem'} estrela, meia ${c.meia === '#F2455B' ? 'vermelha' : 'azul'}, cabelo ${c.cabelo === '#121C4F' ? 'escuro' : 'castanho'}">${craque(c)}</button>`).join('')
}
$('#craques').addEventListener('click', async e => {
  const b = e.target.closest('button')
  if (!b || jogo.resolvido) return
  const m = $('#genio-msg')
  if ([...b.parentNode.children].indexOf(b) !== jogo.falsa) { m.textContent = 'Essa é verdadeira. Compare com as vizinhas.'; return }
  jogo.resolvido = true
  b.classList.add('falsa')
  m.textContent = `Achou! ${++presos} ${presos === 1 ? 'falsificação descoberta' : 'falsificações descobertas'}. Já vem outra.`
  await espera(1500)
  novaRodada()
  if (document.activeElement === document.body) $('#craques button').focus({ preventScroll: true })
})
novaRodada()

/* Flores para Algernon */
const RELATORIOS = [
  'oje eu fis um programa. ele diz ola mundo. eu tanbem disse ola para ele. depois paro de funsionar e eu não sei porque.',
  'Descobri o ponto e vírgula, faltava um. Fiz uma página e ela abriu no meu computador. No dos outros não abre mas no meu abre.',
  'Hoje a página abre no computador dos outros. Aprendi que o nome disso é deploy. Também aprendi que não se faz deploy na sexta.',
  'Separei o domínio da infraestrutura e troquei o banco sem mexer nas regras de negócio. Tem gente usando o sistema todo dia, e agora eu escrevo teste antes de dormir tranquilo.',
  'Quanto mais eu aprendo, maior fica a lista do que eu não sei. Continuo gostando de ver o olá mundo aparecer na tela. P.S.: por favor, se der, ponha umas flores no túmulo do Algernon.',
]
const progresso = $('#progresso')
function relatar() {
  $('#relatorio').innerHTML = `<b>${progresso.value === '0' ? 'relatorio de progreço' : 'Relatório de progresso'} ${+progresso.value + 1}</b>${RELATORIOS[progresso.value]}`
}
progresso.addEventListener('input', relatar)
relatar()

/* Contato */
$('#copiar').addEventListener('click', async e => {
  try {
    await navigator.clipboard.writeText('sergiomurilocastelhano@gmail.com')
    e.target.textContent = 'E-mail copiado'
  } catch {
    e.target.textContent = 'Não deu para copiar, selecione o e-mail acima'
  }
})
