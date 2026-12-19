import { player } from "./player";
import type { View } from "./view";
import "./username.css";
const adjectives =
  "Amber Blue Cedar Clover Coral Honey Jade Maple Misty Moss Peach River Silver Sky Sunny Willow".split(
    " ",
  );
const animals =
  "Badger Bear Bunny Cat Duck Finch Fox Frog Koala Mouse Otter Owl Panda Robin Tiger Turtle".split(
    " ",
  );
function valid(n: unknown): n is string {
  if (typeof n !== "string") return false;
  const [a, b] = n.split(" ");
  return (
    adjectives.includes(a) &&
    animals.includes(b) &&
    /^[A-Za-z]+ [A-Za-z]+( [0-9]{2,8})?$/.test(n)
  );
}
const key = "lb-local-nickname-v1";
const stored = player ? null : localStorage.getItem(key);
let name = player ? "Player" : valid(stored) ? stored : "Cedar Fox",
  managed = false,
  loading = false;
const badge = document.createElement("div");
badge.id = "player-tag";
badge.textContent = name;
badge.hidden = true;
document.body.append(badge);
let last = "";
export function placeName(view: View, dead: boolean) {
  const hide = dead || !!view.preview || view.span > 50;
  if (hide) {
    if (!badge.hidden) badge.hidden = true;
    return;
  }
  const h = view.hero.position;
  const q = view.screen(h, h.y - view.height + 2.14);
  const x = Math.round(q.x),
    y = Math.round(q.y) - 5;
  const offscreen = x < 0 || x > innerWidth || y < 24 || y > innerHeight;
  if (offscreen !== badge.hidden) badge.hidden = offscreen;
  if (offscreen) return;
  const transform =
    "translate3d(" + x + "px," + y + "px,0) translate(-50%,-100%)";
  if (transform !== last) {
    badge.style.transform = transform;
    last = transform;
  }
}
function show(next: string) {
  name = next;
  badge.textContent = name;
  document
    .querySelectorAll("[data-name-label]")
    .forEach((el) => (el.textContent = name));
}
async function sync(base?: string) {
  if (loading) return;
  loading = true;
  try {
    if (!player) {
      if (base && valid(base)) {
        localStorage.setItem(key, base);
        show(base);
      }
      return;
    }
    const r = await fetch("/access/nickname", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player, base, previous: name }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw Error();
    const result = await r.json();
    if (!valid(result.name)) throw Error();
    managed = result.managed === true;
    show(result.name);
  } finally {
    loading = false;
  }
}
let pending: Promise<void> | undefined;
function refreshName() {
  return (pending ??= sync().finally(() => {
    pending = undefined;
  }));
}
export function initName() {
  if (!player) return;
  const refresh = () => {
    if (!document.hidden && !loading) void refreshName().catch(() => {});
  };
  refresh();
  document.addEventListener("visibilitychange", refresh);
}
export function displayName() {
  return name;
}
export async function editName(box: HTMLElement) {
  box.textContent = "Loading username…";
  if (player && name === "Player") {
    try {
      await refreshName();
    } catch {}
    if (name === "Player") {
      box.textContent = "Username unavailable. Close this menu and try again.";
      return;
    }
  }
  const title = document.createElement("strong");
  title.textContent = name;
  title.dataset.nameLabel = "";
  const note = document.createElement("p");
  note.textContent = managed
    ? "Manager assigned"
    : player
      ? "Unique number assigned"
      : "This browser";
  box.replaceChildren(title, note);
  if (managed) return;
  const names = name.split(" ");
  const fields = [adjectives, animals].map((values, i) => {
    const label = document.createElement("label");
    label.textContent = i ? "Animal" : "First word";
    const select = document.createElement("select");
    values.forEach((v) => select.add(new Option(v, v, false, v === names[i])));
    label.append(select);
    box.append(label);
    return select;
  });
  const save = document.createElement("button");
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  save.setAttribute("aria-label","Save username")
  save.textContent = "Save";
  save.onclick = async () => {
    const selected = fields.map((s) => s.value).join(" ");
    save.disabled = true;
    status.textContent = "Saving…";
    try {
      await pending;
      if (loading || managed) throw Error();
      await sync(selected);
      status.textContent = "Saved";
    } catch {
      status.textContent = "Could not save. Reopen Username and try again.";
      if (player) await sync().catch(() => {});
    } finally {
      save.disabled = false;
    }
  };
  box.append(save, status);
}
