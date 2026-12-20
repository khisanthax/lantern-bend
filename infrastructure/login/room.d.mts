import type { SharedGame } from "../../game/src/room"
import type { RoomStore } from "./room-store.mjs"

type Attachment = { id: string; world: string; wire?: number }
type Socket = { close(code: number, reason?: string): void }
type AttachedSocket = Socket & { deserializeAttachment(): Attachment }
type Directory = { idFromName(name: string): unknown; get(id: unknown): { fetch(url: string, init: RequestInit): Promise<Response> } }

export class SharedRoom {
  constructor(context: { storage: ConstructorParameters<typeof RoomStore>[0] }, env: { LB_SHARED_MODE: string; PLAYERS?: Directory })
  game?: SharedGame
  sockets: Map<string, { info: Attachment; ws: Socket }>
  persist(): Promise<void>
  check(id: string): Promise<boolean>
  webSocketMessage(socket: AttachedSocket, data: string): Promise<void>
  webSocketClose(socket: AttachedSocket, code: number, reason: string): Promise<void>
}
