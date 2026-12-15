const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const root = path.join(__dirname, '../src/game/imager/avatar/eternal')
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/character-manifest.json'), 'utf8'))

function pngSize(file) {
  const bytes = fs.readFileSync(file)
  assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a')
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

test('declares a four-facing, four-row animation atlas', () => {
  assert.deepEqual(manifest.atlas, {
    width: 256,
    height: 256,
    columns: 4,
    rows: 4,
    frameWidth: 64,
    frameHeight: 64,
  })
  assert.deepEqual(manifest.animations.idle.rows, [0, 1])
  assert.deepEqual(manifest.animations.walk.rows, [2, 3])
  assert.deepEqual(Object.keys(manifest.directions), ['south', 'west', 'north', 'east'])
})

test('provides separately addressable customization sheets and valid sample presets', () => {
  for (const layer of manifest.layerOrder) {
    const file = manifest.layers[layer].file
    assert.deepEqual(pngSize(path.join(root, 'assets', file)), { width: 256, height: 256 })
  }

  for (const slot of ['hair', 'eyes', 'clothing', 'accessory']) {
    assert.ok(manifest.partOptions[slot].length >= 2)
    for (const character of Object.values(manifest.characters)) {
      assert.ok(manifest.partOptions[slot].some(option => option.id === character.parts[slot]))
    }
  }
})

test('records source and license details for original and derived art', () => {
  const sourceArt = manifest.assetSources['source-artwork']
  const layerArt = manifest.assetSources['layer-atlases']
  assert.match(sourceArt.origin, /OpenAI image_gen/)
  assert.equal(sourceArt.license, 'MIT')
  assert.match(sourceArt.terms, /^https:\/\//)
  assert.equal(layerArt.license, 'MIT')
  assert.equal(layerArt.files.length, manifest.layerOrder.length)
})

test('active avatar loading and wardrobe preview do not request Habbo art', () => {
  const activeFiles = [
    path.join(root, 'eternal-avatar.adapter.ts'),
    path.join(__dirname, '../src/ui/wardrobe/wardrobe.vue'),
    path.join(__dirname, '../src/ui/views/splash/splash.vue'),
    path.join(__dirname, '../src/game/pixi/pixi.module.ts'),
  ]
  activeFiles.forEach(file => {
    const text = fs.readFileSync(file, 'utf8')
    assert.doesNotMatch(text, /habbo\.com|RESOURCES_BASE|HabboAvatar/)
  })
})
