import type { ContentId } from '@/utils/contentTransform'
import Contents1 from './Contents1.vue'
import Contents2 from './Contents2.vue'
import Contents3 from './Contents3.vue'
import Contents4 from './Contents4.vue'
import Contents5A from './Contents5A.vue'
import Contents5B from './Contents5B.vue'
import Contents6A from './Contents6A.vue'
import Contents6B from './Contents6B.vue'
import Contents7 from './Contents7.vue'

/**
 * コンテンツ ID → コンポーネントの対応表。
 * 実機の CameraView と 開発用プレビュー PreviewView の両方から同じものを使う。
 */
export const CONTENT_COMPONENTS = {
  '1': Contents1,
  '2': Contents2,
  '3': Contents3,
  '4': Contents4,
  '5a': Contents5A,
  '5b': Contents5B,
  '6a': Contents6A,
  '6b': Contents6B,
  '7': Contents7,
} as const satisfies Record<ContentId, unknown>

/**
 * 機体の 3D モデルを持たず、実機に重ねる矢印エフェクトだけのコンテンツ。
 * 「エフェクトのみ」切り替えは意味が無いので、これらの表示中は HUD に出さない。
 */
export const EFFECT_ONLY_CONTENT_IDS: readonly ContentId[] = ['5a', '5b', '6a', '6b']

export function isEffectOnlyContent(id: ContentId | null | undefined): boolean {
  return !!id && EFFECT_ONLY_CONTENT_IDS.includes(id)
}
