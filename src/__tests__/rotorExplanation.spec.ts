import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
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

  const mountPage = (component: typeof Contents5A, marker: string) =>
    mount(component, { props: { markerName: marker, active: true, transform: defaultTransform('5a') } })

  it.each([
    [Contents5A, 'number_05a', 'rotor_v44_front', 'ccw'],
    [Contents5B, 'number_05b', 'rotor_v44_rear', 'cw'],
    [Contents6A, 'number_06a', 'rotor_h19_main', 'ccw'],
    [Contents6B, 'number_06b', 'rotor_h19_tail', 'ccw'],
  ] as const)('%#: ローターの GLB を rotor-effect と同じ回転方向で重ねる', (component, marker, model, spin) => {
    const w = mountPage(component, marker)
    expect(w.find('[gltf-model]').attributes('gltf-model')).toContain(`3dmodels/${model}.glb`)
    expect(existsSync(resolve(process.cwd(), `public/3dmodels/${model}.glb`))).toBe(true)
    expect(w.find('[rotor-spin]').attributes('rotor-spin')).toContain(`spin: ${spin}`)
    expect(w.find('[rotor-effect]').attributes('rotor-effect')).toContain(`spin: ${spin}`)
  })

  it('6B のローターは rotor-effect と同じ垂直面（軸を +Z へ倒し discYaw 60 で回す）', () => {
    const w = mountPage(Contents6B, 'number_06b')
    expect(w.find('[rotor-effect]').attributes('rotor-effect')).toContain('face: vertical')
    const outer = w.find('[gltf-model]').element.parentElement!.parentElement!
    expect(outer.getAttribute('rotation')).toBe('0 60 0')
    expect(outer.firstElementChild!.getAttribute('rotation')).toBe('90 0 0')
  })

  it('水平ローターは倒さず、ブレードは「エフェクトのみ」でない間は表示される', () => {
    const w = mountPage(Contents5A, 'number_05a')
    const outer = w.find('[gltf-model]').element.parentElement!.parentElement!
    expect(outer.getAttribute('rotation')).toBe('0 0 0')
    expect(outer.getAttribute('visible')).toBe('true')
    // 先端半径 = エフェクトの radius（1）。円弧（0.82）に縮めない
    expect(outer.firstElementChild!.getAttribute('scale')).toBe('1 1 1')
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
