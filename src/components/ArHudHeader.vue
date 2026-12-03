<script setup lang="ts">
/**
 * 画面上部の HUD ヘッダー（戻るボタン＋現在のマーカー名＋調整パネル開閉ボタン）。
 */
withDefaults(defineProps<{
  /** 認識中マーカーの番号ラベル（'1'〜'4','5A' など）。タイトルの前にバッジで出す */
  activeLabel?: string | null
  /** 認識中マーカーの日本語タイトル。null ならヒントテキストを出す */
  activeTitle: string | null
  /** マーカー未認識時に出すヒントテキスト */
  hintText: string
  /** ?debug=true のときだけ調整ボタンを出す */
  isDebug: boolean
  /** 調整パネルが開いているか（開いている間はボタンを隠す） */
  panelOpen: boolean
  /** エフェクトのみ表示中か（機体・エンジンなど物体を隠している） */
  effectsOnly: boolean
  /** 「エフェクトのみ」トグルを描画するか（エフェクトの無いコンテンツでは false） */
  showEffectsToggle?: boolean
}>(), { showEffectsToggle: true, activeLabel: null })

defineEmits<{ back: []; 'open-panel': []; 'toggle-effects-only': [] }>()
</script>

<template>
  <header class="ar-hud">
    <button class="ar-hud__back" type="button" @click="$emit('back')">← メニュー</button>
    <p v-if="activeTitle" class="ar-hud__label">
      <span v-if="activeLabel" class="ar-hud__number">{{ activeLabel }}</span>{{ activeTitle }}
    </p>
    <p v-else class="ar-hud__label ar-hud__label--hint">{{ hintText }}</p>

    <!-- エフェクトのみ表示のトグル（debug 不要で常時表示） -->
    <button
      v-if="showEffectsToggle"
      class="ar-hud__effects"
      :class="{ 'ar-hud__effects--on': effectsOnly }"
      type="button"
      :aria-pressed="effectsOnly"
      @click="$emit('toggle-effects-only')"
    >
      {{ effectsOnly ? '機体を表示' : 'エフェクトのみ' }}
    </button>

    <button
      v-if="isDebug && !panelOpen"
      class="ar-hud__debug-open"
      type="button"
      @click="$emit('open-panel')"
    >
      調整
    </button>
  </header>
</template>

<style scoped>
.ar-hud {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 12px 12px;
  pointer-events: none;
}

.ar-hud__back {
  pointer-events: auto;
  padding: 8px 14px;
  font-size: 0.9rem;
  color: #fff;
  background: rgb(0 0 0 / 55%);
  border: 1px solid rgb(255 255 255 / 40%);
  border-radius: 999px;
  cursor: pointer;
}

.ar-hud__label {
  margin: 0;
  padding: 8px 16px;
  font-size: 0.95rem;
  font-weight: bold;
  color: #0b1e3f;
  background: rgb(255 213 79 / 92%);
  border-radius: 999px;
}

.ar-hud__number {
  display: inline-block;
  min-width: 1.6em;
  margin-right: 8px;
  padding: 0 6px;
  color: #ffd54f;
  font-size: 0.85em;
  text-align: center;
  background: #0b1e3f;
  border-radius: 999px;
}

.ar-hud__label--hint {
  color: #fff;
  font-weight: normal;
  background: rgb(0 0 0 / 55%);
}

/* エフェクトのみ表示のトグルボタン。ON の間は黄色で状態を示す */
.ar-hud__effects {
  pointer-events: auto;
  margin-left: auto;
  padding: 8px 14px;
  font-size: 0.8rem;
  color: #0b1e3f;
  font-weight: bold;
  background: rgb(255 255 255 / 85%);
  border: none;
  border-radius: 999px;
  cursor: pointer;
}

.ar-hud__effects--on {
  background: rgb(255 213 79 / 92%);
  color: #0b1e3f;
}

/* デバッグ時のみ HUD に出る調整パネルの開閉ボタン */
.ar-hud__debug-open {
  pointer-events: auto;
  padding: 8px 14px;
  font-size: 0.8rem;
  color: #0b1e3f;
  font-weight: bold;
  background: rgb(255 255 255 / 85%);
  border: none;
  border-radius: 999px;
  cursor: pointer;
}

/* 横向きモード: 左右のセーフエリア（ノッチ）を避け、高さが低いので上下を詰める */
html[data-layout='landscape'] .ar-hud {
  padding: calc(env(safe-area-inset-top, 0px) + 6px) calc(env(safe-area-inset-right, 0px) + 12px) 6px
    calc(env(safe-area-inset-left, 0px) + 12px);
}
</style>
