export const T_NODES = [1.0, 5.5, 9.0, 13.0, 18.0, 23.5]
export const E_NODES = [112.0, 148.0, 315.0, 446.0, 362.0, 145.0]
export const PEAK_CAP = 380

/** Newton divided-difference table (n × n), column j holds order-j differences. */
export function buildDD(t: number[], E: number[]): number[][] {
  const n = t.length
  const DD = Array.from({ length: n }, () => Array<number>(n).fill(NaN))
  for (let i = 0; i < n; i++) DD[i][0] = E[i]
  for (let j = 1; j < n; j++) {
    for (let i = 0; i < n - j; i++) {
      DD[i][j] = (DD[i + 1][j - 1] - DD[i][j - 1]) / (t[i + j] - t[i])
    }
  }
  return DD
}

/** Nested Horner evaluation of the Newton form. */
export function hornerEval(t: number[], b: number[], x: number): number {
  const m = b.length
  let val = b[m - 1]
  for (let k = m - 2; k >= 0; k--) val = val * (x - t[k]) + b[k]
  return val
}

export function makeModel(t: number[] = T_NODES, E: number[] = E_NODES) {
  const DD = buildDD(t, E)
  const b = DD[0]
  const P = (x: number) => hornerEval(t, b, x)
  return { DD, b, P }
}

export function analyse(t: number[], E: number[], cap: number, samples = 400) {
  const { P } = makeModel(t, E)
  const lo = Math.min(...t)
  const hi = Math.max(...t)
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i < samples; i++) {
    const x = lo + ((hi - lo) * i) / (samples - 1)
    xs.push(x)
    ys.push(P(x))
  }
  let daily = 0
  let excess = 0
  let max = -Infinity
  let idx = 0
  let above: number[] = []
  for (let i = 0; i < samples; i++) {
    if (ys[i] > max) {
      max = ys[i]
      idx = i
    }
    if (ys[i] > cap) above.push(xs[i])
    if (i < samples - 1) {
      const dx = xs[i + 1] - xs[i]
      daily += (dx * (Math.max(0, ys[i]) + Math.max(0, ys[i + 1]))) / 2
      excess += (dx * (Math.max(0, ys[i] - cap) + Math.max(0, ys[i + 1] - cap))) / 2
    }
  }
  return {
    daily,
    excess,
    maxKW: max,
    maxT: xs[idx],
    windowStart: above.length ? above[0] : null,
    windowEnd: above.length ? above[above.length - 1] : null,
  }
}

export function fmtClock(h: number) {
  const total = Math.round(h * 60)
  const hh = Math.floor(total / 60) % 24
  const mm = total % 60
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`
}
