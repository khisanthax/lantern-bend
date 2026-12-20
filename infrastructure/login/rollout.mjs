// Pure checks shared by the read-only status tool and the private operator.
// No credentials, provider settings, or upload permissions in this module.
import assert from "node:assert/strict"

export const directoryTag = "development-players-v1"
export const sharedTag = "development-shared-worlds-v1"
export function bindingTypes(stage,sharedMode) {
  assert(["game", "probe", "verify", "players"].includes(stage))
  const types = [
    "assets/ASSETS",
    "plain_text/LB_ENVIRONMENT",
    "plain_text/LB_PREVIEW_HOST",
    "plain_text/LB_SAVE_NAMESPACE",
  ]
  if (stage !== "players") types.push("secret_text/LB_GATE_KEY", "secret_text/LB_CODE_MAC")
  if (stage === "verify" || stage === "players")
    types.push(
      "plain_text/LB_MODE",
      "secret_text/LB_APPROVALS",
      "secret_text/LB_LOGIN_KEY",
      "secret_text/LB_GOOGLE_CLIENT",
      "durable_object_namespace/PLAYERS",
    )
  if(sharedMode!==undefined){
    assert(stage==="players"&&["enabled","disabled"].includes(sharedMode))
    types.push("plain_text/LB_SHARED_MODE","durable_object_namespace/ROOMS")
  }
  return types.sort()
}

export function inspectBindings(settings, stage, host, target,sharedMode) {
  const bindings = settings.bindings
  assert.deepEqual(bindings.map((b) => b.type + "/" + b.name).sort(), bindingTypes(stage,sharedMode))
  const get = (name) => bindings.find((b) => b.name === name)
  assert(target.name === "lantern-bend-development" && target.vars.LB_ENVIRONMENT === "development")
  assert(get("LB_ENVIRONMENT").text === "development" && get("LB_PREVIEW_HOST").text === host)
  assert(get("LB_SAVE_NAMESPACE").text === target.vars.LB_SAVE_NAMESPACE)
  if (get("PLAYERS")) {
    const obj = get("PLAYERS")
    assert(get("LB_MODE").text === stage && obj.class_name === "PlayerDirectory")
    assert(!obj.script_name || obj.script_name === target.name)
    assert(!obj.environment || obj.environment === "development")
  }
  if(sharedMode!==undefined){
    const obj=get("ROOMS")
    assert(get("LB_SHARED_MODE").text===sharedMode&&obj.class_name==="SharedRoom")
    assert(!obj.script_name||obj.script_name===target.name)
    assert(!obj.environment||obj.environment==="development")
    assert(obj.namespace_id&&obj.namespace_id!==get("PLAYERS").namespace_id)
  }
}

export function checkTransition(current, mode, codeHash, proof) {
  assert(current.name === "lantern-bend-development" && current.etag && current.host)
  if (mode === "verify") {
    assert(current.stage === "game" || current.stage === "verify")
    return
  }
  assert(mode === "players" && current.stage === "verify")
  assert(current.gateHash === codeHash && codeHash)
  assert(proof && proof.etag === current.etag && proof.host === current.host)
  assert(proof.googleLive === true && proof.managedLive === true && proof.managedReturn === true)
  assert(proof.familyFallback === true && proof.unauthorizedBlocked === true && proof.sameBuild === true)
}
