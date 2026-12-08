<script setup lang="ts">
// 5B: Marker5B: V-44 バートル 後部ローター。上から見て右回り（時計回り）の青い円弧矢印、水色の下降気流、黄色のトルク矢印（5A と逆向き）。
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
      <RotorBlades model="rotor_v44_rear" spin="cw" :visible="airframeVisible" />
      <a-entity
        rotor-effect="spin: cw; color: #1e88e5; downwash: true; torque: true; torqueLabel: トルク"
      ></a-entity>
    </template>
  </ArContent>
</template>
