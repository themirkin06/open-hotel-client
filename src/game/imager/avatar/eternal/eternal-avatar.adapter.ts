import * as PIXI from 'pixi.js'
import { Provider } from 'injets'
import manifest from './assets/character-manifest.json'
import bodyAtlas from './assets/stardust-body.png'
import clothingAtlas from './assets/stardust-clothing.png'
import accessoriesAtlas from './assets/stardust-accessories.png'
import hairAtlas from './assets/stardust-hair.png'
import eyesAtlas from './assets/stardust-eyes.png'
import { EternalAnimation, EternalAvatarInstance, EternalFacing, EternalLayer, EternalPartSelection } from './types'
import { facingForDirection, frameIndex, parseEternalLook } from './frame-utils'

const atlasUrls: Record<EternalLayer, string> = {
  body: bodyAtlas,
  clothing: clothingAtlas,
  accessories: accessoriesAtlas,
  hair: hairAtlas,
  eyes: eyesAtlas,
}

const partSlotForLayer: Record<EternalLayer, string> = {
  body: 'body',
  clothing: 'clothing',
  accessories: 'accessory',
  hair: 'hair',
  eyes: 'eyes',
}

interface EternalLayerConfig {
  id: EternalLayer
  sheet: PIXI.Spritesheet
  sprite: PIXI.AnimatedSprite
}

class EternalAvatar implements EternalAvatarInstance {
  private currentAnimation: EternalAnimation
  private currentDirection = -1

  constructor(
    public readonly container: PIXI.Container,
    private readonly layers: EternalLayerConfig[],
  ) {}

  setAnimation(animation: EternalAnimation, direction: number) {
    const facing = facingForDirection(direction)
    if (this.currentAnimation === animation && this.currentDirection === direction) return

    this.currentAnimation = animation
    this.currentDirection = direction
    const animationConfig = manifest.animations[animation]
    const stepCount = animationConfig.rows.length

    this.layers.forEach(({ id, sheet, sprite }) => {
      const frames = new Array(stepCount).fill(null).map((_, step) => {
        const index = frameIndex(direction, animation, step)
        return sheet.textures[String(index)]
      })

      sprite.stop()
      sprite.textures = frames
      sprite.animationSpeed = animationConfig.framesPerSecond / 60
      sprite.loop = animationConfig.loop
      sprite.gotoAndPlay(0)
    })
  }

  update(delta: number) {
    this.layers.forEach(({ sprite }) => sprite.update(delta))
  }

  destroy() {
    this.layers.forEach(({ sprite }) => sprite.stop())
    this.container.destroy({ children: true, texture: false, baseTexture: false })
  }
}

@Provider()
export class EternalAvatarAdapter {
  private sheets: Partial<Record<EternalLayer, Promise<PIXI.Spritesheet>>> = {}

  async preload() {
    await Promise.all((manifest.layerOrder as EternalLayer[]).map(layer => this.getSheet(layer)))
  }

  async createCharacter(lookOrCharacterId: string, direction = 4, selectedParts: EternalPartSelection = {}): Promise<EternalAvatarInstance> {
    const parsedLook = parseEternalLook(lookOrCharacterId)
    const characterId = parsedLook ? parsedLook.characterId : lookOrCharacterId
    const character = manifest.characters[characterId] || manifest.characters['stardust-wayfinder']
    const selection = Object.assign({}, character.parts, parsedLook && parsedLook.parts, selectedParts)
    const container = new PIXI.Container()
    const layerConfigs: EternalLayerConfig[] = []
    container.sortableChildren = true

    for (const layerId of manifest.layerOrder as EternalLayer[]) {
      const layer = manifest.layers[layerId]
      const sheet = await this.getSheet(layerId)
      const slotName = partSlotForLayer[layerId]
      const partId = selection[slotName]
      const partOption = (manifest.partOptions[slotName] || []).find(option => option.id === partId)
      const frames = [0, 1].map(step => sheet.textures[String(frameIndex(direction, 'idle', step))])
      const sprite = new PIXI.AnimatedSprite(frames, false)

      sprite.anchor.set(0.5, 1)
      sprite.animationSpeed = manifest.animations.idle.framesPerSecond / 60
      sprite.loop = true
      sprite.autoUpdate = false
      sprite.zIndex = layer.zIndex
      sprite.tint = layer.tintable && partOption ? PIXI.utils.string2hex(partOption.tint) : 0xffffff
      sprite.visible = !partOption || partOption.visible !== false
      sprite.gotoAndPlay(0)
      container.addChild(sprite)
      layerConfigs.push({ id: layerId, sheet, sprite })
    }

    container.name = `eternal-avatar:${characterId}`
    const avatar = new EternalAvatar(container, layerConfigs)
    avatar.setAnimation('idle', direction)
    return avatar
  }

  private getSheet(layerId: EternalLayer): Promise<PIXI.Spritesheet> {
    if (!this.sheets[layerId]) {
      this.sheets[layerId] = this.loadSheet(layerId)
    }

    return this.sheets[layerId]
  }

  private async loadSheet(layerId: EternalLayer): Promise<PIXI.Spritesheet> {
    const image = PIXI.Texture.from(atlasUrls[layerId])
    const baseTexture = image.baseTexture

    if (!baseTexture.valid) {
      await new Promise<void>((resolve, reject) => {
        baseTexture.once('loaded', resolve)
        baseTexture.once('error', reject)
      })
    }

    const frames: Record<string, object> = {}
    const { columns, rows, frameWidth, frameHeight } = manifest.atlas

    for (let index = 0; index < columns * rows; index++) {
      const x = (index % columns) * frameWidth
      const y = Math.floor(index / columns) * frameHeight
      frames[String(index)] = {
        frame: { x, y, w: frameWidth, h: frameHeight },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: frameWidth, h: frameHeight },
        sourceSize: { w: frameWidth, h: frameHeight },
      }
    }

    const spritesheet = new PIXI.Spritesheet(baseTexture, {
      frames,
      meta: {
        image: atlasUrls[layerId],
        format: 'RGBA8888',
        size: { w: manifest.atlas.width, h: manifest.atlas.height },
        scale: '1',
      },
    } as any)

    await new Promise<void>((resolve, reject) => {
      try {
        spritesheet.parse(() => resolve())
      } catch (error) {
        reject(error)
      }
    })

    return spritesheet
  }
}
