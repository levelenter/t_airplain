<script setup lang="ts">
// 5A: Marker5A: V-44 バートル 前部ローター。上から見て左回り（反時計回り）の赤い円弧矢印、水色の下降気流、黄色のトルク矢印。
// 回転するローター（RotorBlades。既存 GLB から取り出したブレードとハブ）に矢印エフェクト（rotor-effect。aframeRotorEffect.ts）を重ねる。
// 「エフェクトのみ」切り替えでローターだけ隠す。
import ArContent from '@/components/ArContent.vue'
import RotorBlades from '@/components/RotorBlades.vue'
import type { ContentTransform } from '@/utils/contentTransform'

defineProps<{ markerName: string; active: boolean; transform: ContentTransform }>()
</script>

<template>
  <ArContent :marker-name="markerName" :active="active" :transform="transform" label="">
    <template #default="{ airframeVisible }">
      <RotorBlades model="rotor_v44_front" spin="ccw" :visible="airframeVisible" />
      <a-entity
        rotor-effect="spin: ccw; color: #e53935; downwash: true; torque: true; torqueLabel: トルク"
      ></a-entity>
    </template>
  </ArContent>
</template>
