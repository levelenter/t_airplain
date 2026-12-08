<script setup lang="ts">
/**
 * 回転するローター（ブレードとハブ）の 3D モデル。rotor-effect（aframeRotorEffect.ts）の回転矢印と同じ
 * 向き・同じ回転面に重ね、ブレード先端はローター半径（エフェクトの radius）に置く。ブレードは実寸の細さのまま、円弧より外へ出てよい。
 *
 * モデルは既存 GLB から取り出したもの（__dev/output/heli_rotors/extract_rotors.py）で、回転軸が +Y・先端半径が 1・翼弦/半径は実機の比。
 *   水平ローター … そのまま（軸が真上）。
 *   垂直ローター … X 軸まわり 90° で軸を +Z（回転面の法線）へ倒し、Y 軸まわりに discYaw 度回す
 *                 （rotor-effect の face: vertical / discYaw と同じ）。
 * 回転は rotor-spin（上から／法線側から見て spin の向き。残像付き）。「エフェクトのみ」中は visible を false にする。
 */
import { computed } from 'vue'
import { BLADE_SPEED_DEG_PER_SEC, BLADE_TIP_RADIUS_RATIO, type RotorFace, type Spin } from '@/utils/rotorEffect'

const props = withDefaults(
  defineProps<{
    /** public/3dmodels/ 内の GLB 名（拡張子なし） */
    model: string
    spin: Spin
    visible: boolean
    face?: RotorFace
    /** rotor-effect の discYaw と同じ値（既定 60） */
    discYaw?: number
    /** rotor-effect の radius と同じ値（既定 1） */
    radius?: number
  }>(),
  { face: 'horizontal', discYaw: 60, radius: 1 },
)

const url = computed(() => `url(${import.meta.env.BASE_URL}3dmodels/${props.model}.glb)`)
const yawAttr = computed(() => `0 ${props.face === 'vertical' ? props.discYaw : 0} 0`)
const tiltAttr = computed(() => (props.face === 'vertical' ? '90 0 0' : '0 0 0'))
const s = computed(() => props.radius * BLADE_TIP_RADIUS_RATIO)
const scaleAttr = computed(() => `${s.value} ${s.value} ${s.value}`)
const spinAttr = computed(() => `spin: ${props.spin}; speed: ${BLADE_SPEED_DEG_PER_SEC}`)
</script>

<template>
  <a-entity :rotation="yawAttr" :visible="visible ? 'true' : 'false'">
    <a-entity :rotation="tiltAttr" :scale="scaleAttr">
      <a-entity :gltf-model="url" :rotor-spin="spinAttr"></a-entity>
    </a-entity>
  </a-entity>
</template>
