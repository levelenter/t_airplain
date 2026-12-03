<script setup lang="ts">
// 6A: Marker6A: H-19 シコルスキー メインローター。青い回転円弧矢印、水色の下降気流、トルク方向の矢印（解説はインジケーターでも補う）。
// 機体の 3D モデルは出さず、実機のローターの上に矢印エフェクトだけを重ねる（rotor-effect。aframeRotorEffect.ts）。
import ArContent from '@/components/ArContent.vue'
import type { ContentTransform } from '@/utils/contentTransform'

defineProps<{ markerName: string; active: boolean; transform: ContentTransform }>()
</script>

<template>
  <ArContent :marker-name="markerName" :active="active" :transform="transform" label="">
    <!-- 機体モデルが無いので「エフェクトのみ」切り替えは対象外（ArHudHeader 側でも出さない） -->
    <a-entity
      rotor-effect="spin: ccw; color: #1e88e5; downwash: true; torque: true; torqueLabel: トルク"
    ></a-entity>
  </ArContent>
</template>
