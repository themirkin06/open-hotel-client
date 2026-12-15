export type EternalFacing = 'south' | 'west' | 'north' | 'east'
export type EternalAnimation = 'idle' | 'walk'
export type EternalLayer = 'body' | 'clothing' | 'accessories' | 'hair' | 'eyes'
export type EternalPartSlot = 'hair' | 'eyes' | 'clothing' | 'accessory'

export type EternalPartSelection = Partial<Record<EternalPartSlot, string>>

export interface ParsedEternalLook {
  characterId: string
  parts: EternalPartSelection
}

export interface EternalAvatarInstance {
  container: PIXI.Container
  setAnimation(animation: EternalAnimation, direction: number): void
  update(delta: number): void
  destroy(): void
}
