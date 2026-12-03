import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { AR_MARKERS, MARKERS, findMarkerByName } from '../utils/markers'
import { CONTENT_IDS, defaultTransform, loadTransforms, toJson } from '../utils/contentTransform'
import { useArStore } from '../stores/ar'
import { useContentTransformStore } from '../stores/contentTransform'
import { CONTENT_COMPONENTS, isEffectOnlyContent } from '../pages/contentComponents'

const asset = (path: string) => resolve(process.cwd(), 'public', path)

beforeEach(() => setActivePinia(createPinia()))

describe('V-44 / H-19 を寄って体験する 2 か所ずつに分けたマーカー', () => {
  it('表示用の番号ラベルが 1〜4, 5A, 5B, 6A, 6B の順で並ぶ', () => {
    expect(AR_MARKERS.map((m) => m.label)).toEqual(['1', '2', '3', '4', '5A', '5B', '6A', '6B'])
    expect(AR_MARKERS.map((m) => m.name)).toEqual([
      'number_01', 'number_02', 'number_03', 'number_04',
      'number_05a', 'number_05b', 'number_06a', 'number_06b',
    ])
    expect(findMarkerByName('number_05')).toBeUndefined()
    expect(findMarkerByName('number_06')).toBeUndefined()
  })

  it.each(['number_05a', 'number_05b', 'number_06a', 'number_06b'])('%s は生成済みの画像ターゲットを持つ', (name) => {
    const marker = findMarkerByName(name)!
    const target = JSON.parse(readFileSync(asset(`image-targets/${name}.json`), 'utf8'))
    expect(target.name).toBe(name)
    expect(target.type).toBe('PLANAR')
    expect(existsSync(asset(target.imagePath))).toBe(true)
    for (const resource of Object.values(target.resources)) {
      expect(existsSync(asset(`image-targets/${resource}`))).toBe(true)
    }
    expect(existsSync(asset(`marker/ar_image_number/${name.replace('number_', '')}.png`))).toBe(true)
    expect(marker.contentId).toBe(name.replace('number_0', ''))
  })

  it('旧 05.png / 06.png と旧ターゲット一式は無い', () => {
    expect(existsSync(asset('marker/ar_image_number/05.png'))).toBe(false)
    expect(existsSync(asset('marker/ar_image_number/06.png'))).toBe(false)
    expect(existsSync(asset('image-targets/number_05.json'))).toBe(false)
    expect(existsSync(asset('image-targets/number_06.json'))).toBe(false)
  })

  it('全マーカーのコンテンツ ID にコンポーネントと配置値がある', () => {
    for (const marker of MARKERS) {
      expect(CONTENT_COMPONENTS[marker.contentId]).toBeDefined()
    }
    expect(Object.keys(CONTENT_COMPONENTS).sort()).toEqual([...CONTENT_IDS].sort())
    expect(MARKERS.map((m) => m.contentId)).toEqual([...CONTENT_IDS])
  })

  it('エフェクトのみ切り替えは 5A〜6B では対象外', () => {
    for (const id of ['5a', '5b', '6a', '6b'] as const) expect(isEffectOnlyContent(id)).toBe(true)
    for (const id of ['1', '2', '3', '4', '7'] as const) expect(isEffectOnlyContent(id)).toBe(false)
    expect(isEffectOnlyContent(null)).toBe(false)
  })

  it('5A は認識→タップで表示でき、5B・6A には波及しない', () => {
    const ar = useArStore()
    ar.onImageFound('number_05a')
    expect(ar.pendingMarker?.label).toBe('5A')
    ar.activate('number_05a')
    expect(ar.pendingMarker).toBeNull()
    expect(ar.isActivated('number_05b')).toBe(false)
    expect(ar.isActivated('number_06a')).toBe(false)
  })

  it('配置値を ID ごとに独立して調整・書き出しでき、既存 1〜4・7 の値は変わらない', () => {
    const before = loadTransforms()
    const store = useContentTransformStore()
    store.update('5a', { scale: 0.4 })
    expect(JSON.parse(store.json)['5a'].scale).toBe(0.4)
    expect(store.get('5b')).toEqual(before['5b'])
    store.reset('5a')
    expect(store.get('5a')).toEqual(defaultTransform('5a'))

    const json = JSON.parse(toJson(loadTransforms()))
    // JS の仕様で整数風のキー（'1'〜'7'）が先に並ぶため、順序は問わず集合で比べる
    expect(Object.keys(json).sort()).toEqual([...CONTENT_IDS].sort())
    expect(json['1']).toEqual({ position: [0, 0.15, 0], rotation: [0, 0, 0], scale: 0.3, autoRotate: false })
    expect(json['4'].scale).toBe(0.03)
    expect(json['7'].scale).toBe(0.25)
  })
})
