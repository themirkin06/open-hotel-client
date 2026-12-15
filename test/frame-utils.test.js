const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')

const sourcePath = path.join(__dirname, '../src/game/imager/avatar/eternal/frame-utils.ts')
const source = fs.readFileSync(sourcePath, 'utf8')
const transpiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2015,
  },
}).outputText
const compiledModule = { exports: {} }
new Function('exports', 'require', 'module', transpiled)(compiledModule.exports, require, compiledModule)

const { encodeEternalLook, facingForDirection, frameIndex, parseEternalLook } = compiledModule.exports

test('maps all eight room directions to four authored facings', () => {
  assert.deepEqual(
    Array.from({ length: 8 }, (_, direction) => facingForDirection(direction)),
    ['north', 'east', 'east', 'south', 'south', 'west', 'west', 'north'],
  )
  assert.equal(facingForDirection(-1), 'north')
  assert.equal(facingForDirection(9), 'east')
})

test('selects idle and walk cells for every facing without leaving the atlas', () => {
  for (let direction = 0; direction < 8; direction += 1) {
    for (const animation of ['idle', 'walk']) {
      const first = frameIndex(direction, animation, 0)
      const second = frameIndex(direction, animation, 1)
      assert.ok(first >= 0 && first < 16)
      assert.ok(second >= 0 && second < 16)
      assert.notEqual(first, second)
      assert.equal(frameIndex(direction, animation, 2), first)
    }
  }
})

test('encodes and parses a customizable Eternal look', () => {
  const look = encodeEternalLook('verdant-oracle', {
    hair: 'moonlit-bob',
    eyes: 'amethyst',
    clothing: 'verdant-cloak',
    accessory: 'none',
  })

  assert.equal(look, 'eternal:verdant-oracle?accessory=none&clothing=verdant-cloak&eyes=amethyst&hair=moonlit-bob')
  assert.deepEqual(parseEternalLook(look), {
    characterId: 'verdant-oracle',
    parts: {
      accessory: 'none',
      clothing: 'verdant-cloak',
      eyes: 'amethyst',
      hair: 'moonlit-bob',
    },
  })
  assert.equal(parseEternalLook('hd-180-1.hr-110-61'), undefined)
})
