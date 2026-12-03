<script setup lang="ts">
// 5A: Marker5A: V-44 バートル 前部ローター。上から見て左回り（反時計回り）の赤い円弧矢印、水色の下降気流、黄色のトルク矢印。
// 機体の 3D モデルは出さず、実機のローターの上に矢印エフェクトだけを重ねる（rotor-effect。aframeRotorEffect.ts）。
import ArContent from '@/components/ArContent.vue'
import type { ContentTransform } from '@/utils/contentTransform'

defineProps<{ markerName: string; active: boolean; transform: ContentTransform }>()
</script>

<template>
  <ArContent :marker-name="markerName" :active="active" :transform="transform" label="">
    <!-- 機体モデルが無いので「エフェクトのみ」切り替えは対象外（ArHudHeader 側でも出さない） -->
    <a-entity
      rotor-effect="spin: ccw; color: #e53935; downwash: true; torque: true; torqueLabel: トルク"
    ></a-entity>
  </ArContent>
</template>
