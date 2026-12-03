<script setup lang="ts">
/**
 * コンテンツ ID ごとの解説パネル（HTML オーバーレイ）の出し分け。
 *
 * IntakeExplanation（1）と V-44 の解説（5A・5B）はマーカーが見えていれば（タップ前でも）出す。
 * H-19（6A・6B）の解説とインジケーターはタップ済み（activated）になってから出す。
 */
import H19Indicator from '@/components/H19Indicator.vue'
import IntakeExplanation from '@/components/IntakeExplanation.vue'
import RotorExplanation from '@/components/RotorExplanation.vue'
import type { ContentId } from '@/utils/contentTransform'

defineProps<{
  contentId: ContentId | null
  /** 対応するマーカーが現在カメラに見えているか */
  visible: boolean
  /** 対応するマーカーがタップ済み（コンテンツ表示許可済み）か */
  activated: boolean
  /** 調整パネルを開いている間は隠す */
  hidden: boolean
}>()

/**
 * 5A・5B の解説文。クライアント指示書（20261202_所沢航空_AR.pdf）では 5B も「前部のローター／機体の前側」と
 * 書かれているが、後部ローターの説明なので誤記と判断し「後部のローター／機体の後ろ側」に直している。
 */
const V44_QUESTION =
  'テールローターなしでどのように機体の向きを保っているのだろうか？解説パネルを読んでみよう！'
const V44_FRONT_BODY = `前部のローターが左回りに回ると、反動で機体の前側は右に回ろうとします（トルク）。${V44_QUESTION}`
const V44_REAR_BODY = `後部のローターが右回りに回ると、反動で機体の後ろ側は左に回ろうとします（トルク）。${V44_QUESTION}`

/** 6A・6B 共通の解説文 */
const H19_BODY =
  'メインローターが回ると、その反動で本体も反対に回ろうとする力（トルク）が働きます。テールローターは横向きに風を送ってこの力を打ち消し、本体がグルグル回るのを防ぎながら、機体の向きを変える役割をしています。'
</script>

<template>
  <IntakeExplanation v-if="!hidden && contentId === '1' && visible" />

  <RotorExplanation
    v-if="!hidden && contentId === '5a' && visible"
    label="V-44の前部ローターの解説"
    title="V-44 バートル ｜ 前部ローター"
    :body="V44_FRONT_BODY"
  />
  <RotorExplanation
    v-if="!hidden && contentId === '5b' && visible"
    label="V-44の後部ローターの解説"
    title="V-44 バートル ｜ 後部ローター"
    :body="V44_REAR_BODY"
  />

  <template v-if="!hidden && activated && visible">
    <RotorExplanation
      v-if="contentId === '6a'"
      label="H-19のメインローターの解説"
      title="H-19 シコルスキー ｜ メインローター"
      :body="H19_BODY"
    />
    <RotorExplanation
      v-if="contentId === '6b'"
      label="H-19のテールローターの解説"
      title="H-19 シコルスキー ｜ テールローター"
      :body="H19_BODY"
    />
    <H19Indicator v-if="contentId === '6a'" emphasis="main" />
    <H19Indicator v-if="contentId === '6b'" emphasis="tail" />
  </template>
</template>
