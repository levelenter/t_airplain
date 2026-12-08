<script setup lang="ts">
// 6B: Marker6B: H-19 シコルスキー テールローター。垂直な回転面に赤い回転円弧矢印、太い赤のテールローターの横押し矢印（水平）。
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
      <RotorBlades model="rotor_h19_tail" spin="ccw" face="vertical" :visible="airframeVisible" />
      <a-entity
        rotor-effect="face: vertical; spin: ccw; color: #e53935; push: left; pushLabel: テールローターの横押し"
      ></a-entity>
    </template>
  </ArContent>
</template>
