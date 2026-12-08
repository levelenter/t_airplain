import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  arcSpans,
  BLADE_SPEED_DEG_PER_SEC,
  BLADE_TIP_RADIUS_RATIO,
  bladeMaxStepDeg,
  arrowHead,
  bladeRotationStep,
  downwashPath,
  fadeEnvelope,
  nearSideDirectionX,
  phase,
  pushSign,
  spinSign,
  tangent,
  torqueChevronDirectionX,
  torqueSpin,
} from '../utils/rotorEffect'

const asset = (path: string) => resolve(process.cwd(), 'public', path)

describe('回転方向とトルクの向き', () => {
  it('ccw は +1、cw は -1。トルクはローターと逆回り', () => {
    expect(spinSign('ccw')).toBe(1)
    expect(spinSign('cw')).toBe(-1)
    expect(torqueSpin('ccw')).toBe('cw')
    expect(torqueSpin('cw')).toBe('ccw')
  })

  it('上から見て左回り（ccw）のローターは手前側が右（+X）へ動く', () => {
    expect(nearSideDirectionX('ccw')).toBe(1)
    expect(nearSideDirectionX('cw')).toBe(-1)
  })

  it('5A（左回り）のトルク矢印は左（-X）、5B（右回り）は右（+X）を指す', () => {
    expect(torqueChevronDirectionX('ccw')).toBe(-1)
    expect(torqueChevronDirectionX('cw')).toBe(1)
  })

  it('横押しの向きの符号', () => {
    expect(pushSign('left')).toBe(-1)
    expect(pushSign('right')).toBe(1)
    expect(pushSign('none')).toBe(0)
  })
})

describe('円弧矢印', () => {
  it('円周を等分して隙間を残す', () => {
    const spans = arcSpans(2, Math.PI * 2, 0)
    expect(spans).toHaveLength(2)
    expect(spans[0]!.end).toBeLessThan(spans[1]!.start)
    expect(spans[1]!.end).toBeLessThan(Math.PI * 2)
    expect(arcSpans(0, 1)).toHaveLength(1)
  })

  it('ccw は終端、cw は始端に矢じりを置き、先端が進行方向の接線を向く', () => {
    const span = { start: 0.4, end: 2.0 }
    for (const spin of ['ccw', 'cw'] as const) {
      const head = arrowHead(spin, span)
      expect(head.angle).toBe(spin === 'ccw' ? span.end : span.start)
      // +Y を向く円錐を Z まわりに rotationZ 回した先端の向き
      const tip: [number, number] = [-Math.sin(head.rotationZ), Math.cos(head.rotationZ)]
      const want = tangent(spin, head.angle)
      expect(tip[0]).toBeCloseTo(want[0], 6)
      expect(tip[1]).toBeCloseTo(want[1], 6)
    }
  })

  it('接線は ccw と cw で逆向き', () => {
    const a = tangent('ccw', 1)
    const b = tangent('cw', 1)
    expect(a[0]).toBeCloseTo(-b[0], 9)
    expect(a[1]).toBeCloseTo(-b[1], 9)
  })
})

describe('下降気流の流線', () => {
  it('ローター面から下へ向かい、下へ行くほど外へ広がる', () => {
    const path = downwashPath(0, 9, 1)
    expect(path[0]![1]).toBeCloseTo(0, 9)
    expect(path[path.length - 1]![1]).toBeLessThan(-1)
    const r = (p: [number, number, number]) => Math.hypot(p[0], p[2])
    expect(r(path[path.length - 1]!)).toBeGreaterThan(r(path[0]!))
    for (let i = 1; i < path.length; i++) expect(path[i]![1]).toBeLessThan(path[i - 1]![1])
  })

  it('流線は方位角が等間隔で、点数は steps + 1', () => {
    expect(downwashPath(0, 8, 1, 0.25, 10)).toHaveLength(11)
    const p0 = downwashPath(0, 8, 1)[0]!
    const p4 = downwashPath(4, 8, 1)[0]!
    expect(p4[0]).toBeCloseTo(-p0[0], 9)
  })
})

describe('位相', () => {
  it('0〜1 を繰り返し、負の時刻でも範囲内', () => {
    expect(phase(0.5, 1)).toBeCloseTo(0.5, 9)
    expect(phase(1.25, 1)).toBeCloseTo(0.25, 9)
    expect(phase(-0.25, 1)).toBeCloseTo(0.75, 9)
    expect(phase(0, 2, 0.5)).toBeCloseTo(0.5, 9)
  })

  it('フェードは両端で 0、中央で 1', () => {
    expect(fadeEnvelope(0)).toBeCloseTo(0, 9)
    expect(fadeEnvelope(1)).toBeCloseTo(0, 9)
    expect(fadeEnvelope(0.5)).toBeCloseTo(1, 9)
    expect(fadeEnvelope(2)).toBeCloseTo(0, 9)
  })
})

describe('ブレードの回転方向', () => {
  it('ccw は +Y まわりの正、cw は負で、回転矢印（spinSign）と同じ符号', () => {
    for (const spin of ['ccw', 'cw'] as const) {
      expect(Math.sign(bladeRotationStep(spin, 240, 16))).toBe(spinSign(spin))
    }
  })

  it('速度・時間に比例する（240 度/秒で 1 秒 = 240 度）', () => {
    expect(bladeRotationStep('ccw', 240, 1000)).toBeCloseTo((240 * Math.PI) / 180)
    expect(bladeRotationStep('cw', 240, 500)).toBeCloseTo((-120 * Math.PI) / 180)
  })

  it('ブレード先端はエフェクトの radius（円弧より外へ出てよい）', () => {
    expect(BLADE_TIP_RADIUS_RATIO).toBe(1)
  })

  it('1 コマの回転量はブレード間隔の 1/4 以内に抑え、ストロボ状にならない', () => {
    expect(bladeMaxStepDeg(3)).toBeCloseTo(30)
    expect(bladeMaxStepDeg(2)).toBeCloseTo(45)
    // 通常（60fps）は上限に掛からず、30fps でも掛からない。5fps まで落ちたら上限で止める
    const step = (ms: number, blades: number) =>
      Math.abs(bladeRotationStep('ccw', BLADE_SPEED_DEG_PER_SEC, ms, bladeMaxStepDeg(blades))) * (180 / Math.PI)
    expect(step(1000 / 60, 3)).toBeCloseTo(BLADE_SPEED_DEG_PER_SEC / 60)
    expect(step(1000 / 30, 3)).toBeLessThanOrEqual(30)
    expect(step(200, 3)).toBeCloseTo(30)
    expect(step(200, 2)).toBeCloseTo(45)
    // 向きは上限があっても変わらない
    expect(bladeRotationStep('cw', BLADE_SPEED_DEG_PER_SEC, 200, 30)).toBeLessThan(0)
  })

  it('回転速度は実機（1200〜1800 度/秒）より遅く、ブレード間隔の半分は 1 コマで超えない速さ', () => {
    expect(BLADE_SPEED_DEG_PER_SEC).toBeLessThan(1200)
    expect(BLADE_SPEED_DEG_PER_SEC / 30).toBeLessThan(60)
  })
})

/** GLB の POSITION を読み、ブレード（ハブ以外のメッシュ。1 枚 4 頂点）の翼弦/先端半径を返す */
function bladeProportions(file: string) {
  const buf = readFileSync(asset(file))
  const jsonLen = buf.readUInt32LE(12)
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
  const binStart = 20 + jsonLen + 8
  const mesh = gltf.meshes.find((m: { name: string }) => !/hub/i.test(m.name))
  const acc = gltf.accessors[mesh.primitives[0].attributes.POSITION]
  const view = gltf.bufferViews[acc.bufferView]
  const base = binStart + (view.byteOffset ?? 0) + (acc.byteOffset ?? 0)
  const stride = view.byteStride ?? 12
  const pts: [number, number][] = Array.from({ length: acc.count }, (_, i) => [
    buf.readFloatLE(base + i * stride),
    buf.readFloatLE(base + i * stride + 8), // x, z（回転軸は +Y）
  ])
  const tip = Math.max(...pts.map(([x, z]) => Math.hypot(x, z)))
  const chords: number[] = []
  for (let b = 0; b < pts.length; b += 4) {
    const g = pts.slice(b, b + 4)
    const mx = g.reduce((s, p) => s + p[0], 0) / 4
    const mz = g.reduce((s, p) => s + p[1], 0) / 4
    const len = Math.hypot(mx, mz)
    const d: [number, number] = [mx / len, mz / len]
    const along = (p: [number, number]) => p[0] * d[0] + p[1] * d[1]
    const across = (p: [number, number]) => -p[0] * d[1] + p[1] * d[0]
    const r = [...g].sort((p, q) => along(p) - along(q))
    chords.push((Math.abs(across(r[0]!) - across(r[1]!)) + Math.abs(across(r[2]!) - across(r[3]!))) / 2)
  }
  return { count: pts.length / 4, tip, chord: chords.reduce((a, c) => a + c, 0) / chords.length }
}

describe('ローター GLB は実機の比率（翼弦 / 回転半径）と枚数', () => {
  it.each([
    ['3dmodels/rotor_v44_front.glb', 3, 0.06],
    ['3dmodels/rotor_v44_rear.glb', 3, 0.06],
    ['3dmodels/rotor_h19_main.glb', 3, 0.05],
    ['3dmodels/rotor_h19_tail.glb', 2, 0.15],
  ] as const)('%s は %i 枚・先端半径 1・翼弦比 %f', (file, count, ratio) => {
    const p = bladeProportions(file)
    expect(p.count).toBe(count)
    expect(p.tip).toBeCloseTo(1, 2)
    expect(p.chord).toBeCloseTo(ratio, 2)
  })
})
