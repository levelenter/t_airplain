<script setup lang="ts">
// 6A: Marker6A: H-19 シコルスキー メインローター。青い回転円弧矢印、水色の下降気流、トルク方向の矢印（解説はインジケーターでも補う）。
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
      <RotorBlades model="rotor_h19_main" spin="ccw" :visible="airframeVisible" />
      <a-entity
        rotor-effect="spin: ccw; color: #1e88e5; downwash: true; torque: true; torqueLabel: トルク"
      ></a-entity>
    </template>
  </ArContent>
</template>
