import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'

for (const pagina of ['index.html', 'en/index.html', 'album/index.html']) {
  test(`links internos e arquivos existem: ${pagina}`, () => {
    const url = new URL(pagina, import.meta.url)
    const html = readFileSync(url, 'utf8')
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `#${id}`)
    for (const [, f] of html.matchAll(/(?:src|href)="(?!https?:|mailto:|#)([^"]+)"/g)) {
      const alvo = new URL(f, url)
      assert.ok(existsSync(alvo), f)
      if (statSync(alvo).isDirectory()) assert.ok(existsSync(new URL('index.html', alvo)), f)
    }
  })
}

test('cada ligação dos diagramas aponta para peças que existem', () => {
  for (const pagina of ['index.html', 'en/index.html']) {
    const html = readFileSync(new URL(pagina, import.meta.url), 'utf8')
    for (const [, ligas, resto] of html.matchAll(/data-ligas="([^"]+)">(.*?)<\/div><p class="nota"/gs))
      for (const no of ligas.split(/[ -]/)) assert.ok(resto.includes(`data-no="${no}"`), `${pagina}: ${ligas}`)
  }
})
