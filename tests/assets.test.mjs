import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

test('only approved runtime folders can receive reviewed media', () => {
  const yes = ['images/pine.png','images/sky.webp','images/bag.svg','audio/step.wav',
    'audio/fire.ogg','audio/dawn.mp3','models/bookcase.glb'].map(s => 'game/assets/' + s)
  const no = ['portrait.png','game/assets/images/room.private.png','game/assets/images/screenshot.png',
    'game/assets/images/album/photo.png','game/assets/audio/recording.mp3','game/assets/images/sound.wav',
    'game/assets/images/.env','game/assets/audio/key.secret','game/assets/clip.mov','game/assets/images/capture.webp',
    'private/game/assets/images/wardrobe.png','game/assets/images/test.local.png','tests/example.mp3',
    'recordings/run.webm','game/avatars/friend.glb','screenshots/hall.png','docs/art.webp',
    'saves/session.json','night.save.json','world.sqlite','target.json','wrangler.production.json','dist/clip.js']
  const result = spawnSync('git',['check-ignore','--no-index','--stdin'],{
    input:[...yes,...no].join('\n')+'\n', encoding:'utf8'
  })
  assert.equal(result.status,0)
  assert.deepEqual(result.stdout.trim().split(/\r?\n/),no)
})
