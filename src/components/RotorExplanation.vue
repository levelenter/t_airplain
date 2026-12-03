<script setup lang="ts">
/**
 * 5A / 5B / 6A / 6B 共通の解説パネル（HTML オーバーレイ）。
 * 見た目と横向きモードの配置は旧 TandemExplanation / TailRotorExplanation を踏襲し、折りたたみ（details）は無くして本文をそのまま出す。
 */
defineProps<{
  /** パネルの見出し */
  title: string
  /** 本文（解説文） */
  body: string
  /** スクリーンリーダー向けの名前 */
  label: string
}>()
</script>

<template>
  <aside class="rotor-explanation" :aria-label="label">
    <p class="rotor-explanation__title">{{ title }}</p>
    <p class="rotor-explanation__body">{{ body }}</p>
  </aside>
</template>

<style scoped>
.rotor-explanation {
  position: fixed;
  right: 12px;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 12px);
  left: 12px;
  z-index: 8;
  max-width: 420px;
  max-height: 36dvh;
  overflow: auto;
  padding: 12px 16px;
  color: #eefaff;
  background: rgb(7 25 40 / 90%);
  border: 1px solid rgb(89 205 255 / 45%);
  border-radius: 14px;
  font-size: 0.85rem;
  line-height: 1.6;
}
p { margin: 0 0 8px; }
p:last-child { margin-bottom: 0; }
.rotor-explanation__title { color: #81dfff; font-weight: bold; }

/* 横向きモード: 下の帯ではなく右側の縦長パネルにして、中央の照準と 3D エフェクトを隠さない */
html[data-layout='landscape'] .rotor-explanation {
  top: calc(env(safe-area-inset-top, 0px) + 56px);
  right: calc(env(safe-area-inset-right, 0px) + 12px);
  bottom: auto;
  left: auto;
  width: min(38vw, 360px);
  max-width: none;
  max-height: calc(100vh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 68px);
  max-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - 68px);
  box-sizing: border-box;
}
</style>
