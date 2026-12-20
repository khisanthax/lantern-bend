import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { migrateWorldMemberships, membershipSchema } from "../infrastructure/login/world-membership.mjs"

test("atomic membership migration retains original rows and supports more than one world per player",()=>{
  const db=new DatabaseSync(":memory:")
  const sql=(query,...args)=>db.prepare(query).all(...args)
  db.exec("CREATE TABLE lb_worlds(id TEXT PRIMARY KEY,owner TEXT NOT NULL UNIQUE,name TEXT NOT NULL,seed TEXT NOT NULL,ready INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL); CREATE TABLE lb_members(person TEXT PRIMARY KEY,world TEXT NOT NULL,role TEXT NOT NULL,joined INTEGER NOT NULL)")
  db.exec("CREATE TABLE lb_world_reset(epoch TEXT PRIMARY KEY,finished INTEGER NOT NULL); INSERT INTO lb_world_reset VALUES('2026-12-20-fresh-worlds',1)")
  db.exec("CREATE TABLE lb_invites(id TEXT PRIMARY KEY,digest TEXT NOT NULL UNIQUE,world TEXT NOT NULL,inviter TEXT NOT NULL,issued INTEGER NOT NULL,expires INTEGER NOT NULL,status TEXT NOT NULL,redeemed TEXT); INSERT INTO lb_invites VALUES('invite1','digest1','world1','player1',10,1000,'waiting',NULL)")
  const invites=sql("SELECT * FROM lb_invites")
  sql("INSERT INTO lb_worlds VALUES('world1','player1','Home','seed',1,1)")
  sql("INSERT INTO lb_members VALUES('player1','world1','owner',1)")
  sql("INSERT INTO lb_members VALUES('player2','world1','helper',2)")
  const worlds=sql("SELECT * FROM lb_worlds"),members=sql("SELECT * FROM lb_members")
  db.exec("BEGIN")
  try{migrateWorldMemberships(sql);for(const ddl of membershipSchema)sql(ddl);db.exec("COMMIT")}catch(e){db.exec("ROLLBACK");throw e}
  assert.deepEqual(sql("SELECT * FROM lb_worlds"),worlds)
  assert.deepEqual(sql("SELECT * FROM lb_members"),members)
  assert.equal(sql("SELECT finished FROM lb_world_reset")[0].finished,1)
  assert.deepEqual(sql("SELECT * FROM lb_invites"),invites)
  sql("INSERT INTO lb_worlds VALUES('world2','player1','Second','seed',1,3)")
  sql("INSERT INTO lb_members VALUES('player1','world2','owner',3)")
  sql("INSERT INTO lb_members VALUES('player2','world2','builder',4)")
  assert.equal(sql("SELECT count(*) AS n FROM lb_members WHERE person='player2'")[0].n,2)
  assert.throws(()=>sql("INSERT INTO lb_members VALUES('player2','world2','helper',5)"))
  migrateWorldMemberships(sql)
  assert.equal(sql("SELECT count(*) AS n FROM lb_members")[0].n,4)
  assert.deepEqual(sql("SELECT * FROM lb_members_prior_single"),members)
  assert.deepEqual(sql("SELECT * FROM lb_worlds_prior_single"),worlds)
  assert.deepEqual(sql("SELECT * FROM lb_invites"),invites)
})
