<script setup lang="ts">
// 5B: Marker5B: V-44 バートル 後部ローター。上から見て右回り（時計回り）の青い円弧矢印、水色の下降気流、黄色のトルク矢印（5A と逆向き）。
// 機体の 3D モデルは出さず、実機のローターの上に矢印エフェクトだけを重ねる（rotor-effect。aframeRotorEffect.ts）。
import ArContent from '@/components/ArContent.vue'
import type { ContentTransform } from '@/utils/contentTransform'

defineProps<{ markerName: string; active: boolean; transform: ContentTransform }>()
</script>

<template>
  <ArContent :marker-name="markerName" :active="active" :transform="transform" label="">
    <!-- 機体モデルが無いので「エフェクトのみ」切り替えは対象外（ArHudHeader 側でも出さない） -->
    <a-entity
      rotor-effect="spin: cw; color: #1e88e5; downwash: true; torque: true; torqueLabel: トルク"
    ></a-entity>
  </ArContent>
</template>
