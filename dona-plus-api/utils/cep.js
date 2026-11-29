// CEP → estado (UF) pelas faixas oficiais dos Correios → região do país.
// Faixas: [início, fim, UF]
const RANGES = [
  [1000, 19999, 'SP'], [20000, 28999, 'RJ'], [29000, 29999, 'ES'], [30000, 39999, 'MG'],
  [40000, 48999, 'BA'], [49000, 49999, 'SE'], [50000, 56999, 'PE'], [57000, 57999, 'AL'],
  [58000, 58999, 'PB'], [59000, 59999, 'RN'], [60000, 63999, 'CE'], [64000, 64999, 'PI'],
  [65000, 65999, 'MA'], [66000, 68899, 'PA'], [68900, 68999, 'AP'], [69000, 69299, 'AM'],
  [69300, 69399, 'RR'], [69400, 69899, 'AM'], [69900, 69999, 'AC'], [70000, 72799, 'DF'],
  [72800, 72999, 'GO'], [73000, 73699, 'DF'], [73700, 76799, 'GO'], [76800, 76999, 'RO'],
  [77000, 77999, 'TO'], [78000, 78899, 'MT'], [78900, 78999, 'RO'], [79000, 79999, 'MS'],
  [80000, 87999, 'PR'], [88000, 89999, 'SC'], [90000, 99999, 'RS']
]

const REGION_OF = {
  SP: 'Sudeste', RJ: 'Sudeste', ES: 'Sudeste', MG: 'Sudeste',
  PR: 'Sul', SC: 'Sul', RS: 'Sul',
  BA: 'Nordeste', SE: 'Nordeste', PE: 'Nordeste', AL: 'Nordeste', PB: 'Nordeste',
  RN: 'Nordeste', CE: 'Nordeste', PI: 'Nordeste', MA: 'Nordeste',
  DF: 'Centro-Oeste', GO: 'Centro-Oeste', MT: 'Centro-Oeste', MS: 'Centro-Oeste',
  PA: 'Norte', AP: 'Norte', AM: 'Norte', RR: 'Norte', AC: 'Norte', RO: 'Norte', TO: 'Norte'
}

// "50.030-120" / "50030120" → "50030120"; qualquer outra coisa → null
function normalizeCep(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const digits = String(value).replace(/[\s.-]/g, '')
  return /^\d{8}$/.test(digits) ? digits : null
}

// prefixo de 5 dígitos decide o estado
function lookupCep(cep) {
  const prefix = Number(cep.slice(0, 5))
  const range = RANGES.find(([start, end]) => prefix >= start && prefix <= end)
  if (!range) return null

  const uf = range[2]
  return { uf, region: REGION_OF[uf] }
}

module.exports = { normalizeCep, lookupCep }
