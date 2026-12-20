import type { RoomArchive } from "../../game/src/room"
type Storage={sql:{exec(query:string,...args:any[]):{toArray():any[]}};transactionSync<T>(fn:()=>T):T}
type Receipt={person:string;seq:number;accepted:boolean}
export function digest(text:string):Promise<string>
export function seedDigest(copy?:unknown):Promise<string>
export class RoomStore{
 constructor(storage:Storage)
 meta():{id:string;owner:string;seed:string}|undefined
 load():Promise<RoomArchive|undefined>
 backup(revision:number):Promise<RoomArchive|undefined>
 resetApplied(epoch:string):boolean
 reset(archive:RoomArchive,seed:string,epoch:string):Promise<boolean>
 restoreIsolated(value:unknown,seed:string):Promise<void>
 commit(archive:RoomArchive,expected:number,receipt?:Receipt,initial?:string):Promise<number>
}
