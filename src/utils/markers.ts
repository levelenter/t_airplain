/**
 * マーカー（8th Wall の Image Target として登録する「画像ARマーカー」）の定義。
 *
 * `public/marker/ar_image_number/01.png`〜`04.png`・`05a.png`・`05b.png`・`06a.png`・`06b.png`
 * （番号入り・3:4 縦）から生成した `public/image-targets/number_0N.json` を使う。
 * name は public/image-targets/<name>.json の "name" フィールドと一致させること。
 * 生成手順は public/image-targets/README.md を参照。
 */
import type { ContentId } from '@/utils/contentTransform'

export interface MarkerDefinition {
  /** image-target-cli で生成したターゲット名（previewOnly のものは対応するターゲットを持たない） */
  name: string
  /** HUD に表示する日本語タイトル */
  title: string
  /** 表示用の番号ラベル（一覧・HUD に出す。マーカー画像に印字した文字と同じ） */
  label: string
  /** 対応するコンテンツ ID（pages/Contents*.vue）。調整値（content-transforms.json）のキーでもある */
  contentId: ContentId
  /**
   * true なら AR（カメラ画面・メニューの一覧）には出さず、開発用プレビュー（/preview）でだけ表示する。
   * 実験用コンテンツを実機から外しつつ、PC で見え方を確認し続けるために使う。
   */
  previewOnly?: boolean
}

export const MARKERS: MarkerDefinition[] = [
  { name: 'number_01', label: '1', title: 'T-1Bの「鼻」のひみつ', contentId: '1' },
  { name: 'number_02', label: '2', title: 'T-6G 主翼のひみつ', contentId: '2' },
  { name: 'number_03', label: '3', title: 'ジェットエンジン', contentId: '3' },
  { name: 'number_04', label: '4', title: 'C-1輸送機', contentId: '4' },
  // 5A〜6B: ヘリ全体を画角に入れながらのマーカー認識が難しいため、実機のローターに寄って見る 2 か所ずつに分けた
  { name: 'number_05a', label: '5A', title: 'V-44 バートル：前部ローター', contentId: '5a' },
  { name: 'number_05b', label: '5B', title: 'V-44 バートル：後部ローター', contentId: '5b' },
  { name: 'number_06a', label: '6A', title: 'H-19 シコルスキー：メインローター', contentId: '6a' },
  { name: 'number_06b', label: '6B', title: 'H-19 シコルスキー：テールローター', contentId: '6b' },
  // マーカー画像（Image Target）は持たない。プレビューでは無地の板の上に表示される
  { name: 'preview_07', label: '7', title: '風の実験：右から左へ', contentId: '7', previewOnly: true },
]

/** AR で実際に認識・表示するマーカー（previewOnly を除いたもの） */
export const AR_MARKERS: MarkerDefinition[] = MARKERS.filter((m) => !m.previewOnly)

export function findMarkerByName(name: string): MarkerDefinition | undefined {
  return MARKERS.find((m) => m.name === name)
}
