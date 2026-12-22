import {gameOutput} from "./mix"
import { clear } from "./nav"
import { defenseBox, dist } from "./content"
import { layoutWalls } from "./house"
import type { State } from "./sim"
import { upstairsResidents } from "./upstairs"

export function obstructed(s:State,source:{x:number,z:number,f?:number}){
  const p=s.p
  if((source.f??0)!==p.f)return true
  if(!clear(p,source,layoutWalls(s,p.f),.03))return true
  return s.items.some(i=>i.f===p.f&&i.hp>0&&i.on&&
    (i.kind==="window"||(i.kind==="door"&&dist(p,i)>=1.97)||
      (/^(iron_door|shutter|armored_shutter|steel_gate)$/.test(i.kind)&&!s.work?.depleted[i.id]))&&
    !clear(p,source,[defenseBox(i)],.03))
}

export function moanMix(s: State, yaw: number) {
  const listener = s.p
  const sources = [...s.units.filter(u => u.hp > 0 && Math.abs(u.x-listener.x)<55 && Math.abs(u.z-listener.z)<55), ...upstairsResidents(s).filter(u => listener.f === u.f)]
  let nearest = 55
  let source: typeof sources[number] | undefined
  for (const u of sources) {
    const distance = Math.hypot(u.x-listener.x, u.z-listener.z, 6*((u.f ?? 0)-listener.f))
    if (distance < nearest) {
      nearest = distance
      source = u
    }
  }
  if (!source) return
  const dx = source.x-listener.x, dz = source.z-listener.z
  const nearby = sources.filter(u => (u.f ?? 0) === (source.f ?? 0) && Math.hypot(u.x-source.x,u.z-source.z)<9)
  const crowd = Math.min(1,(nearby.length-1)/5)
  const proximity = 1-nearest/55
  const muffled = obstructed(s,source)
  return {
    pan: .9*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,Math.hypot(dx,dz)),
    level: (.008+.068*proximity**2)*(1+.35*crowd)*(muffled?.42:1),
    interval: (1.9+11*(1-proximity)**1.6)/(1+.72*crowd),
    pitch: 132-30*crowd,
    muffled,
  }
}

export class ZombieVoices {
  private active = new Set<OscillatorNode>()
  private checkAt = 0
  private last = -Infinity
  private jitter = 1
  private world?: string

  stop() {
    for (const voice of this.active) {
      voice.disconnect()
      voice.stop()
    }
    this.active.clear()
    this.world = undefined
  }

  update(audio: AudioContext, state: State, yaw: number) {
    const now = audio.currentTime
    if (state.id !== this.world) {
      this.stop()
      this.world = state.id
      this.last = now - 1
      this.checkAt = now
    }
    if (now < this.checkAt) return
    this.checkAt = now + .2
    try {
      this.play(audio,state,yaw,now)
    } catch {
      // Audio devices can disappear during a route change. Keep rendering.
      this.checkAt = now + 5
    }
  }

  private play(audio: AudioContext, state: State, yaw: number, now: number) {
    const mix = moanMix(state,yaw)
    if (!mix || this.active.size >= 2 || now-this.last < mix.interval*this.jitter) return
    this.last = now
    this.jitter = .85 + Math.random()*.35
    const voice = audio.createOscillator()
    const throat = audio.createBiquadFilter()
    const level = audio.createGain()
    const stereo = audio.createStereoPanner?.()
    const length = 1.15 + Math.random()*.6
    const pitch = mix.pitch + Math.random()*24
    // A soft vowel-like swell and descending pitch, without a sharp onset.
    voice.type = "sawtooth"
    voice.frequency.setValueAtTime(pitch,now)
    voice.frequency.linearRampToValueAtTime(pitch*1.12,now+length*.32)
    voice.frequency.exponentialRampToValueAtTime(pitch*.72,now+length)
    throat.type = "lowpass"
    throat.Q.value = 3
    throat.frequency.setValueAtTime(mix.muffled?245:620,now)
    throat.frequency.exponentialRampToValueAtTime(mix.muffled?160:320,now+length)
    level.gain.setValueAtTime(0,now)
    level.gain.linearRampToValueAtTime(mix.level,now+length*.3)
    level.gain.linearRampToValueAtTime(0,now+length)
    const release = () => {
      this.active.delete(voice)
      voice.disconnect()
      throat.disconnect()
      level.disconnect()
      stereo?.disconnect()
    }
    try {
      voice.connect(throat).connect(level)
      if (stereo) {
        stereo.pan.value = mix.pan
        level.connect(stereo).connect(gameOutput(audio))
      } else level.connect(gameOutput(audio))
      voice.onended = release
      voice.start(now)
      voice.stop(now+length)
      this.active.add(voice)
    } catch (error) {
      release()
      throw error
    }
  }
}
