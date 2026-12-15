import { EternalAnimation, EternalFacing, ParsedEternalLook, EternalPartSelection } from './types'

const DIRECTION_FACINGS: EternalFacing[] = [
  'north',
  'east',
  'east',
  'south',
  'south',
  'west',
  'west',
  'north',
]

const FACING_COLUMNS: Record<EternalFacing, number> = {
  south: 0,
  west: 1,
  north: 2,
  east: 3,
}

const ANIMATION_ROWS: Record<EternalAnimation, number[]> = {
  idle: [0, 1],
  walk: [2, 3],
}

export function facingForDirection(direction: number): EternalFacing {
  const normalized = ((Math.round(direction) % 8) + 8) % 8
  return DIRECTION_FACINGS[normalized]
}

export function frameIndex(direction: number, animation: EternalAnimation, step = 0): number {
  const rows = ANIMATION_ROWS[animation]
  const normalizedStep = ((Math.floor(step) % rows.length) + rows.length) % rows.length
  return rows[normalizedStep] * 4 + FACING_COLUMNS[facingForDirection(direction)]
}

export function parseEternalLook(look: string): ParsedEternalLook | undefined {
  if (!look || look.indexOf('eternal:') !== 0) return undefined

  const [characterId, query = ''] = look.slice('eternal:'.length).split('?')
  if (!characterId) return undefined

  const parts = query.split('&').reduce((selection, pair) => {
    if (!pair) return selection
    const [rawKey, rawValue = ''] = pair.split('=')
    const key = decodeURIComponent(rawKey) as keyof EternalPartSelection
    const value = decodeURIComponent(rawValue)

    if (['hair', 'eyes', 'clothing', 'accessory'].indexOf(key) !== -1 && value) {
      selection[key] = value
    }

    return selection
  }, {} as EternalPartSelection)

  return { characterId: decodeURIComponent(characterId), parts }
}

export function encodeEternalLook(characterId: string, parts: EternalPartSelection = {}): string {
  const query = Object.keys(parts)
    .sort()
    .map(key => [encodeURIComponent(key), encodeURIComponent(parts[key])].join('='))
    .join('&')

  return `eternal:${encodeURIComponent(characterId)}${query ? `?${query}` : ''}`
}
