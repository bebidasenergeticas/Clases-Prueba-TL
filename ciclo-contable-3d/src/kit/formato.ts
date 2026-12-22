const entero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }), centavos = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const pesos = (n: number) => { const x = Math.abs(Math.round(n * 100) / 100); return (n < 0 && x > 0 ? '−$' : '$') + (Number.isInteger(x) ? entero : centavos).format(x) }
export const conSigno = (n: number) => (n > 0 ? '+' : '') + pesos(n)
