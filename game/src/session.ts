import { apply, type Action, type Game, type Membership, type Stamp } from "./sim"

// Local input uses the same actor, sequence and world boundary as a future transport.
export interface CommandPort {
  readonly member: Membership
  send(command: Stamp): boolean
}
export function localSession(game: Game): CommandPort {
  const member: Membership = { player: game.s.p.id, world: game.s.id, role: "owner" }
  return {
    member,
    send(stamp) {
      if (game.s.id !== member.world || stamp.actor !== member.player) return false
      return apply(game, stamp)
    },
  }
}
export function dispatch(port: CommandPort, game: Game, action: Action) {
  return port.send({ actor: port.member.player, tick: game.s.tick, seq: game.s.seq + 1, action })
}
