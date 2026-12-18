// Only authenticated HTML supplies this opaque storage namespace. It is never a credential.
export const player = document.querySelector<HTMLMetaElement>('meta[name="lb-player"]')?.content
if (player !== undefined && !/^[A-Z2-9]{26}$/.test(player)) throw Error("Invalid player context")
export const prefix = player ? player + ":" : ""

export function guardPlayer(persist: () => Promise<void>) {
  if (!player) return
  let pending = false
  let leaving = false
  const leave = async () => {
    if (leaving) return
    leaving = true
    document.body.style.visibility = "hidden"
    await persist()
    location.replace("/players")
  }
  async function check() {
    if (pending || leaving || document.hidden) return
    pending = true
    try {
      const response = await fetch("/access/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      })
      if (!response.ok || (await response.json()).id !== player) return await leave()
      document.body.style.visibility = ""
    } catch {
      await leave()
    } finally {
      pending = false
    }
  }
  window.addEventListener("storage", (event) => {
    if (event.key === "lb-session-change") void leave()
  })
  window.addEventListener("pagehide", () => (document.body.style.visibility = "hidden"))
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) void check()
  })
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) document.body.style.visibility = "hidden"
    else void check()
  })
  setInterval(check, 60000)
}
