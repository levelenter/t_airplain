import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ArContentExplanations from '../components/ArContentExplanations.vue'
import H19Indicator from '../components/H19Indicator.vue'
import Contents5A from '../pages/Contents5A.vue'
import Contents5B from '../pages/Contents5B.vue'
import Contents6A from '../pages/Contents6A.vue'
import Contents6B from '../pages/Contents6B.vue'
import { defaultTransform, type ContentId } from '../utils/contentTransform'

const mountExplanations = (contentId: ContentId | null, over: Partial<{ visible: boolean; activated: boolean; hidden: boolean }> = {}) =>
  mount(ArContentExplanations, { props: { contentId, visible: true, activated: true, hidden: false, ...over } })

describe('5A / 5B / 6A / 6B の解説', () => {
  it('5A は前部ローターの文、5B は（指示書の誤記を直した）後部ローターの文', () => {
    const a = mountExplanations('5a').text()
    expect(a).toContain('前部のローターが左回りに回ると、反動で機体の前側は右に回ろうとします（トルク）。')
    expect(a).toContain('解説パネルを読んでみよう！')
    const b = mountExplanations('5b').text()
    expect(b).toContain('後部のローターが右回りに回ると、反動で機体の後ろ側は左に回ろうとします（トルク）。')
    expect(b).not.toContain('前部のローター')
    expect(b).toContain('テールローターなしでどのように機体の向きを保っているのだろうか？')
  })

  it('V-44 の解説は折りたたみ（details）を使わない', () => {
    expect(mountExplanations('5a').find('details').exists()).toBe(false)
  })

  it('6A・6B は共通の本文で、6A はメインローター強調・6B はテールローター強調のインジケーターが付く', () => {
    const a = mountExplanations('6a')
    const b = mountExplanations('6b')
    const body = 'メインローターが回ると、その反動で本体も反対に回ろうとする力（トルク）が働きます。'
    expect(a.text()).toContain(body)
    expect(b.text()).toContain(body)
    expect(a.find('.h19-indicator--main').exists()).toBe(true)
    expect(b.find('.h19-indicator--tail').exists()).toBe(true)
    expect(a.find('.h19-indicator--tail').exists()).toBe(false)
  })

  it('調整パネルを開いている間、または未認識の間は出ない。6A・6B はタップ後だけ出る', () => {
    expect(mountExplanations('5a', { hidden: true }).find('.rotor-explanation').exists()).toBe(false)
    expect(mountExplanations('5a', { visible: false }).find('.rotor-explanation').exists()).toBe(false)
    expect(mountExplanations('6a', { activated: false }).find('.h19-indicator').exists()).toBe(false)
    expect(mountExplanations('6a', { activated: false }).find('.rotor-explanation').exists()).toBe(false)
    expect(mountExplanations(null).html()).not.toContain('rotor-explanation')
  })

  it('インジケーターに 3 つのラベルがある', () => {
    const text = mount(H19Indicator, { props: { emphasis: 'main' } }).text()
    expect(text).toContain('メインローターの回転')
    expect(text).toContain('トルク方向')
    expect(text).toContain('反トルク')
  })
})

describe('Contents5A〜6B のエフェクト指定', () => {
  const effectOf = (component: typeof Contents5A, marker: string) =>
    mount(component, { props: { markerName: marker, active: true, transform: defaultTransform('5a') } })
      .find('[rotor-effect]')
      .attributes('rotor-effect')!

  it('機体の GLB は読み込まず rotor-effect だけを置く', () => {
    const w = mount(Contents5A, { props: { markerName: 'number_05a', active: true, transform: defaultTransform('5a') } })
    expect(w.find('[gltf-model]').exists()).toBe(false)
    expect(w.find('[rotor-effect]').exists()).toBe(true)
  })

  it('5A は赤・左回り、5B は青・右回り。どちらも下降気流とトルクを持つ', () => {
    const a = effectOf(Contents5A, 'number_05a')
    const b = effectOf(Contents5B, 'number_05b')
    expect(a).toContain('spin: ccw')
    expect(a).toContain('#e53935')
    expect(b).toContain('spin: cw')
    expect(b).toContain('#1e88e5')
    for (const attr of [a, b]) {
      expect(attr).toContain('downwash: true')
      expect(attr).toContain('torque: true')
    }
  })

  it('6A は青・下降気流・トルク、6B は垂直面の赤い回転と水平の横押し', () => {
    const a = effectOf(Contents6A, 'number_06a')
    const b = effectOf(Contents6B, 'number_06b')
    expect(a).toContain('#1e88e5')
    expect(a).toContain('downwash: true')
    expect(a).toContain('torque: true')
    expect(b).toContain('face: vertical')
    expect(b).toContain('#e53935')
    expect(b).toContain('push: left')
    expect(b).not.toContain('downwash: true')
  })
})
