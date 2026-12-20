import test from "node:test"
import assert from "node:assert/strict"
import { bindingTypes, inspectBindings, checkTransition } from "../infrastructure/login/rollout.mjs"

const current = {
  stage: "verify",
  host: "preview.invalid",
  name: "lantern-bend-development",
  etag: "revision",
  gateHash: "bundle",
}
const complete = {
  host: current.host,
  etag: current.etag,
  googleLive: true,
  managedLive: true,
  managedReturn: true,
  familyFallback: true,
  unauthorizedBlocked: true,
  sameBuild: true,
}

test("retiring the family code requires both live login paths on the exact verified revision", () => {
  checkTransition({ ...current, stage: "game" }, "verify", "bundle")
  checkTransition(current, "players", "bundle", complete)
  for (const key of Object.keys(complete))
    assert.throws(() => checkTransition(current, "players", "bundle", { ...complete, [key]: null }))
  assert.throws(() => checkTransition(current, "players", "changed", complete))
  assert.throws(() => checkTransition({ ...current, stage: "game" }, "players", "bundle", complete))
  assert.throws(() => checkTransition({ ...current, name: "lantern-bend-production" }, "verify", "bundle"))
  assert.throws(() => checkTransition({ ...current, stage: "players" }, "verify", "bundle"))
})

test("login rollout admits neither shared storage nor an unexpected Worker", () => {
  const target = { name: current.name, vars: { LB_ENVIRONMENT: "development", LB_SAVE_NAMESPACE: "local" } }
  for (const stage of ["game", "verify", "players"]) {
    const vars = { ...target.vars, LB_MODE: stage, LB_PREVIEW_HOST: current.host }
    const bindings = bindingTypes(stage).map((spec) => {
      const [type, name] = spec.split("/")
      return { type, name, text: vars[name], class_name: name === "PLAYERS" ? "PlayerDirectory" : undefined }
    })
    inspectBindings({ bindings }, stage, current.host, target)
    assert.equal(
      bindings.some((b) => b.name === "LB_GATE_KEY"),
      stage !== "players",
    )
    assert.throws(() =>
      inspectBindings({ bindings: [...bindings, { type: "d1", name: "DB" }] }, stage, current.host, target),
    )
    if (stage === "players") {
      // Omitting a previously deployed secret may leave its binding in place.
      for (const name of ["LB_GATE_KEY", "LB_CODE_MAC"]) {
        const retained = [...bindings, { type: "secret_text", name }]
        assert.throws(() => inspectBindings({ bindings: retained }, stage, current.host, target))
      }
    }
    if (stage !== "game") {
      bindings.find((b) => b.name === "PLAYERS").script_name = "external"
      assert.throws(() => inspectBindings({ bindings }, stage, current.host, target))
    }
  }
})

test("shared-room rollout requires separately pinned development namespace and exact access mode",()=>{
 const target={name:current.name,vars:{LB_ENVIRONMENT:"development",LB_SAVE_NAMESPACE:"local"}}
 for(const mode of ["enabled","disabled"]){
  const vars={...target.vars,LB_MODE:"players",LB_PREVIEW_HOST:current.host,LB_SHARED_MODE:mode}
  const bindings=bindingTypes("players",mode).map(spec=>{const [type,name]=spec.split("/");return {type,name,text:vars[name],class_name:name==="PLAYERS"?"PlayerDirectory":name==="ROOMS"?"SharedRoom":undefined,namespace_id:name==="PLAYERS"?"directory-fixture":name==="ROOMS"?"room-fixture":undefined}})
  inspectBindings({bindings},"players",current.host,target,mode)
  assert.throws(()=>inspectBindings({bindings},"players",current.host,target,mode==="enabled"?"disabled":"enabled"))
  assert.throws(()=>inspectBindings({bindings},"players",current.host,target))
  for(const change of [{namespace_id:"directory-fixture"},{script_name:"other-worker"},{class_name:"PlayerDirectory"},{environment:"production"},{namespace_id:undefined}]){
   const wrong=bindings.map(b=>b.name==="ROOMS"?{...b,...change}:b)
   assert.throws(()=>inspectBindings({bindings:wrong},"players",current.host,target,mode))
  }
 }
 assert.throws(()=>bindingTypes("verify","enabled"))
})
