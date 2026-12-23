export const JANELA = 140 // ms de tolerância para cada lado

// atraso: quanto o jogador apertou depois do impacto (negativo = antes). null = não apertou.
export function julgar(atraso, perigo) {
  if (perigo) return atraso === null ? 'esquiva' : 'golpe'
  return atraso !== null && Math.abs(atraso) <= JANELA ? 'deflexao' : 'golpe'
}

const ORIGINAL = { numero: 9, faixas: 3, cabelo: '#121C4F', meia: '#F2455B', sorriso: true, estrela: true }
const FALHAS = [{ numero: 6 }, { faixas: 2 }, { cabelo: '#7A3B12' }, { meia: '#2340D9' }, { sorriso: false }, { estrela: false }]

// Seis craques iguais, menos um. Não repete a falha da rodada anterior.
export function rodada(anterior = -1, sorteio = Math.random) {
  const opcoes = FALHAS.map((_, i) => i).filter(i => i !== anterior)
  const falha = opcoes[Math.floor(sorteio() * opcoes.length)]
  const falsa = Math.floor(sorteio() * 6)
  const craques = Array.from({ length: 6 }, (_, i) => (i === falsa ? { ...ORIGINAL, ...FALHAS[falha] } : ORIGINAL))
  return { craques, falsa, falha }
}
