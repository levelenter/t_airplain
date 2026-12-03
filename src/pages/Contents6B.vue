<script setup lang="ts">
// 6B: Marker6B: H-19 シコルスキー テールローター。垂直な回転面に赤い回転円弧矢印、太い赤のテールローターの横押し矢印（水平）。
// 機体の 3D モデルは出さず、実機のローターの上に矢印エフェクトだけを重ねる（rotor-effect。aframeRotorEffect.ts）。
import ArContent from '@/components/ArContent.vue'
import type { ContentTransform } from '@/utils/contentTransform'

defineProps<{ markerName: string; active: boolean; transform: ContentTransform }>()
</script>

<template>
  <ArContent :marker-name="markerName" :active="active" :transform="transform" label="">
    <!-- 機体モデルが無いので「エフェクトのみ」切り替えは対象外（ArHudHeader 側でも出さない） -->
    <a-entity
      rotor-effect="face: vertical; spin: ccw; color: #e53935; push: left; pushLabel: テールローターの横押し"
    ></a-entity>
  </ArContent>
</template>
