// All non-dialogue game audio passes through one persistent gain, including fading tracks.
const outputs = new WeakMap<AudioContext, GainNode>()
export function gameOutput(context: AudioContext) {
  let output = outputs.get(context)
  if (!output) {
    output = context.createGain()
    output.connect(context.destination)
    outputs.set(context, output)
  }
  return output
}
