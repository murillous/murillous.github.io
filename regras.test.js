import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { julgar, rodada, JANELA } from './regras.js'

test('deflexão só dentro da janela', () => {
  assert.equal(julgar(0, false), 'deflexao')
  assert.equal(julgar(-JANELA, false), 'deflexao')
  assert.equal(julgar(JANELA + 1, false), 'golpe')
  assert.equal(julgar(null, false), 'golpe')
})

test('ataque perigoso pune quem aperta', () => {
  assert.equal(julgar(0, true), 'golpe')
  assert.equal(julgar(null, true), 'esquiva')
})

test('cada rodada tem exatamente uma figurinha falsa e não repete a falha', () => {
  let anterior = -1
  for (let n = 0; n < 200; n++) {
    const { craques, falsa, falha } = rodada(anterior)
    const textos = craques.map(c => JSON.stringify(c))
    assert.equal(textos.filter(t => t === textos[falsa]).length, 1)
    assert.equal(new Set(textos).size, 2)
    assert.notEqual(falha, anterior)
    anterior = falha
  }
})

test('âncoras, arquivos e ferramentas do HTML existem', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `#${id}`)
  for (const [, f] of html.matchAll(/(?:src|href)="(?!https?:|mailto:|#)([^"]+)"/g)) assert.ok(existsSync(new URL(f, import.meta.url)), f)
  const lista = [...html.matchAll(/<dd>([^<]+)</g)].flatMap(m => m[1].split(', '))
  const usadas = [...html.matchAll(/data-stack="([^"]+)"/g)].flatMap(m => m[1].split(','))
  for (const u of usadas) if (!['IoT', 'MapBox'].includes(u)) assert.ok(lista.includes(u), `${u} fora da lista`)
})
