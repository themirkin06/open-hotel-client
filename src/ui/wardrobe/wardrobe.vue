<template>
  <div class="oh-wardrobe">
    <header class="oh-wardrobe-header">
      <strong>Eternal Studio · Gardırop</strong>
      <span>Özgün saç, göz, kıyafet ve aksesuar katmanları</span>
    </header>

    <div class="oh-wardrobe-content">
      <section class="oh-wardrobe-controls">
        <label for="eternal-character">Karakter</label>
        <select id="eternal-character" v-model="characterId" @change="selectCharacter">
          <option v-for="(character, id) in manifest.characters" :key="id" :value="id">
            {{ character.name }}
          </option>
        </select>

        <div v-for="(options, slot) in manifest.partOptions" :key="slot" class="oh-wardrobe-part">
          <label :for="`eternal-${slot}`">{{ partLabels[slot] }}</label>
          <select :id="`eternal-${slot}`" v-model="selectedParts[slot]" @change="renderPreview">
            <option v-for="option in options" :key="option.id" :value="option.id">
              {{ option.label }}
            </option>
          </select>
        </div>

        <p class="oh-wardrobe-look">{{ encodedLook }}</p>
      </section>

      <section class="oh-wardrobe-preview">
        <canvas ref="preview" aria-label="Karakter önizlemesi"></canvas>
      </section>
    </div>
  </div>
</template>

<script>
import { Application } from 'pixi.js-legacy'
import manifest from '../../game/imager/avatar/eternal/assets/character-manifest.json'
import { EternalAvatarAdapter, encodeEternalLook } from '../../game/imager/avatar/eternal'

export default {
  data() {
    return {
      manifest,
      partLabels: {
        hair: 'Saç',
        eyes: 'Göz',
        clothing: 'Kıyafet',
        accessory: 'Aksesuar',
      },
      characterId: 'stardust-wayfinder',
      selectedParts: Object.assign({}, manifest.characters['stardust-wayfinder'].parts),
      avatarAdapter: null,
      previewApp: null,
      previewAvatar: null,
      renderSequence: 0,
    }
  },
  computed: {
    encodedLook() {
      return encodeEternalLook(this.characterId, this.selectedParts)
    },
  },
  async mounted() {
    this.previewApp = new Application({
      view: this.$refs.preview,
      transparent: true,
      antialias: false,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      resizeTo: this.$refs.preview.parentElement,
    })
    this.avatarAdapter = await this.$injets.get(EternalAvatarAdapter)
    await this.renderPreview()
  },
  beforeDestroy() {
    this.renderSequence += 1
    if (this.previewAvatar) this.previewAvatar.destroy()
    if (this.previewApp) this.previewApp.destroy(false, { children: true, texture: false, baseTexture: false })
  },
  methods: {
    selectCharacter() {
      this.selectedParts = Object.assign({}, this.manifest.characters[this.characterId].parts)
      this.renderPreview()
    },
    async renderPreview() {
      if (!this.avatarAdapter || !this.previewApp) return
      const sequence = ++this.renderSequence
      const avatar = await this.avatarAdapter.createCharacter(this.characterId, 4, this.selectedParts)
      if (sequence !== this.renderSequence) {
        avatar.destroy()
        return
      }

      if (this.previewAvatar) this.previewAvatar.destroy()
      this.previewAvatar = avatar
      avatar.container.scale.set(1.35)
      avatar.container.position.set(
        this.previewApp.renderer.screen.width / 2,
        this.previewApp.renderer.screen.height - 12,
      )
      avatar.setAnimation('idle', 4)
      this.previewApp.stage.addChild(avatar.container)
    },
  },
}
</script>

<style lang="stylus">
.oh-wardrobe {
  display: flex;
  flex-flow: column;
  width: 100%;
  height: 100%;
  color: #f3efff;
  background: #171427;

  &-header {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border-bottom: 1px solid rgba(211, 196, 255, 0.18);
  }

  &-header span {
    color: #b9b2cd;
    font-size: 12px;
  }

  &-content {
    display: flex;
    flex: 1;
    min-height: 0;
    gap: 12px;
    padding: 12px;
  }

  &-controls {
    display: flex;
    flex: 0 0 240px;
    flex-direction: column;
    gap: 8px;
  }

  &-controls label {
    color: #d8caff;
    font-size: 12px;
  }

  &-controls select {
    width: 100%;
    padding: 7px 8px;
    color: #f8f4ff;
    background: #28213f;
    border: 1px solid #51466d;
    border-radius: 4px;
  }

  &-part {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  &-look {
    margin-top: auto;
    overflow-wrap: anywhere;
    color: #aaa0c2;
    font-size: 11px;
  }

  &-preview {
    position: relative;
    display: flex;
    flex: 1;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    align-items: center;
    justify-content: center;
    background: radial-gradient(ellipse at 50% 58%, #39304f 0, #211b32 62%, #171427 100%);
    border: 1px solid rgba(211, 196, 255, 0.14);
    border-radius: 6px;
  }

  &-preview canvas {
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
  }
}
</style>
