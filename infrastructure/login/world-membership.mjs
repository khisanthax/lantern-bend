// Run only inside the directory's synchronous storage transaction. Retain the
// previous membership rows as private migration evidence; the original names
// continue as the authoritative tables with their new composite keys.
export function migrateWorldMemberships(sql) {
  sql("CREATE TABLE IF NOT EXISTS lb_membership_release(version INTEGER PRIMARY KEY)")
  if (sql("SELECT 1 FROM lb_membership_release WHERE version=2").length) return

  sql("CREATE TABLE lb_worlds_multi(id TEXT PRIMARY KEY,owner TEXT NOT NULL,name TEXT NOT NULL,seed TEXT NOT NULL,ready INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL)")
  sql("CREATE TABLE lb_members_multi(person TEXT NOT NULL,world TEXT NOT NULL,role TEXT NOT NULL,joined INTEGER NOT NULL,PRIMARY KEY(person,world))")
  sql("INSERT INTO lb_worlds_multi SELECT id,owner,name,seed,ready,created FROM lb_worlds")
  sql("INSERT INTO lb_members_multi SELECT person,world,role,joined FROM lb_members")
  for(const table of ["lb_worlds","lb_members"]){
    if(sql("SELECT * FROM "+table+" EXCEPT SELECT * FROM "+table+"_multi").length||
       sql("SELECT * FROM "+table+"_multi EXCEPT SELECT * FROM "+table).length)
      throw Error("Shared membership migration mismatch")
  }
  sql("ALTER TABLE lb_worlds RENAME TO lb_worlds_prior_single")
  sql("ALTER TABLE lb_members RENAME TO lb_members_prior_single")
  sql("ALTER TABLE lb_worlds_multi RENAME TO lb_worlds")
  sql("ALTER TABLE lb_members_multi RENAME TO lb_members")
  sql("CREATE INDEX lb_worlds_owner_multi ON lb_worlds(owner)")
  sql("CREATE INDEX lb_members_world_multi ON lb_members(world)")
  sql("INSERT INTO lb_membership_release VALUES(2)")
}

export const membershipSchema = [
  "CREATE TABLE IF NOT EXISTS lb_world_create_requests(person TEXT NOT NULL,request TEXT NOT NULL,world TEXT NOT NULL,seed TEXT NOT NULL,PRIMARY KEY(person,request))",
  "CREATE TABLE IF NOT EXISTS lb_world_last(person TEXT PRIMARY KEY,world TEXT NOT NULL,played INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS lb_invite_codes(digest TEXT PRIMARY KEY,invite TEXT NOT NULL UNIQUE)",
  "CREATE TABLE IF NOT EXISTS lb_world_history(person TEXT NOT NULL,world TEXT NOT NULL,name TEXT NOT NULL,owner_name TEXT NOT NULL,joined INTEGER NOT NULL,PRIMARY KEY(person,world))",
]
export function backfillWorldHistory(sql){
  sql("INSERT OR IGNORE INTO lb_world_history SELECT m.person,w.id,w.name,COALESCE(p.alias,'Player'),m.joined FROM lb_members m JOIN lb_worlds w ON w.id=m.world JOIN people p ON p.id=w.owner")
}
