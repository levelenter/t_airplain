import { describe, expect, it } from 'vitest'
import {
  arcSpans,
  arrowHead,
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
