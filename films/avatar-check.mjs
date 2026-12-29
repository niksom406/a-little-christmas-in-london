// `node films/avatar-check.mjs`: how the two characters walk. Planted feet do not slide, nothing sinks into the ground, knees bend in the air, arms go with the other leg.
import assert from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { fileURLToPath } from "node:url";
registerHooks({
  resolve: (s, c, next) => (s.startsWith(".") && c.parentURL?.endsWith(".ts") && existsSync(fileURLToPath(new URL(s + ".ts", c.parentURL))) ? { url: new URL(s + ".ts", c.parentURL).href, shortCircuit: true } : next(s, c)),
  load: (u, c, next) => (u.endsWith(".ts") ? { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(fileURLToPath(u), "utf8")) } : next(u, c)),
});
const { Gait, turnTo } = await import(new URL("../src/worlds/MiniatureLondon/avatar/avatar-animation.ts", import.meta.url).href);
const { BUILDS } = await import(new URL("../src/worlds/MiniatureLondon/avatar/builds.ts", import.meta.url).href);
const plan = await import(new URL("../src/worlds/MiniatureLondon/plan.ts", import.meta.url).href);
const verbose = process.argv.includes("-v");
const bad = [];
const ok = (c, m) => c || bad.push(m);

/** Walks a route and measures. `drive(t)` gives speed and heading. */
function run(name, who, drive, secs, { start = { x: 0, z: 0, turn: 0 }, ground = () => 0, fps = 60 } = {}) {
  const b = BUILDS[who];
  const g = new Gait(b, ground);
  let [x, z, turn] = [start.x, start.z, start.turn];
  g.place(x, z, turn);
  const m = { slip: 0, sink: 0, stretch: 0, knee: [9, 0], hip: [9, -9], jump: 0, air: 0, both: 0, opposite: 0, n: 0, steps: 0, gears: new Set(), len: [] };
  g.onStep = () => m.steps++;
  const last = g.feet.map((f) => ({ ...f }));
  const mark = g.feet.map(() => null);
  let hip = g.pose.y;
  for (let i = 0; i < secs * fps; i++) {
    const { v, to = turn, walk = v > 0 } = drive(i / fps);
    turn += turnTo(turn, to) * (1 - Math.exp(-7 / fps));
    x += (Math.sin(turn) * v) / fps;
    z += (Math.cos(turn) * v) / fps;
    g.step(1 / fps, x, z, turn, walk);
    m.gears.add(g.gear);
    const down = g.feet.map((f, j) => {
      const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
      if (f.down && last[j].down) m.slip = Math.max(m.slip, Math.hypot(f.x - last[j].x, f.z - last[j].z));
      if (!f.down || !last[j].down) m.jump = Math.max(m.jump, Math.hypot(f.x - last[j].x, f.z - last[j].z, f.y + f.lift - last[j].y - last[j].lift) * fps);
      if (f.down && !last[j].down) (mark[j] && m.len.push(Math.hypot(f.x - mark[j].x, f.z - mark[j].z)), (mark[j] = { x: f.x, z: f.z }));
      // heel and ball over the ground they are above
      const [fore, up] = g.ankle(f.roll);
      for (const [d, h] of [[-b.heel, -b.ankle], [b.ball, -b.ankle]]) {
        const px = fore + d * Math.cos(f.roll) - h * Math.sin(f.roll) * 1;
        const py = f.y + f.lift + up + h * Math.cos(f.roll) + d * Math.sin(f.roll);
        m.sink = Math.max(m.sink, (f.down ? f.y : ground(f.x + s * px, f.z + c * px)) - py);
      }
      const [hx, hz] = g.hipAt(f.side);
      const d = Math.hypot(f.x + s * fore - hx, f.z + c * fore - hz, g.pose.y - (f.y + f.lift + up));
      const leg = b.thigh + b.shin;
      if (f.down) m.stretch = Math.max(m.stretch, d - leg);
      const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (b.thigh ** 2 + b.shin ** 2 - Math.min(d, leg) ** 2) / (2 * b.thigh * b.shin))));
      if (i > fps * 1.5 && v) m.knee = [Math.min(m.knee[0], knee), Math.max(m.knee[1], knee)];
      Object.assign(last[j], f);
      return f.down;
    });
    if (i > fps * 1.5 && v) {
      m.hip = [Math.min(m.hip[0], g.pose.y - g.y), Math.max(m.hip[1], g.pose.y - g.y)];
      m.n++;
      m.air += !down[0] && !down[1];
      m.both += down[0] && down[1];
      // the left arm is forward when the right foot is
      const fore = (f) => (f.x - x) * Math.sin(turn) + (f.z - z) * Math.cos(turn);
      const legs = fore(g.feet[0]) - fore(g.feet[1]);
      const arms = g.pose.arm[0] - g.pose.arm[1];
      if (Math.abs(legs) > 0.25) m.opposite += legs * arms < 0 ? 1 : -1;
    }
    const l = i > 3 ? Math.abs(g.pose.y - hip) * fps : 0;
    if (l > (m.lurch ?? 0)) (m.lurch = l), (m.when = `${(i / fps).toFixed(2)}s ${g.gear} ${g.pose.y > hip ? "up" : "down"} phase ${g.phase.toFixed(2)}`);
    hip = g.pose.y;
  }
  m.end = { gear: g.gear, speed: g.speed, apart: Math.hypot(g.feet[0].x - g.feet[1].x, g.feet[0].z - g.feet[1].z), roll: Math.max(...g.feet.map((f) => Math.abs(f.roll))) };
  const deg = (r) => Math.round((r * 180) / Math.PI);
  if (verbose) console.log(`${who} ${name}`.padEnd(26), `slip ${(m.slip * 1000).toFixed(2)}mm sink ${(m.sink * 1000).toFixed(1)}mm stretch ${(m.stretch * 1000).toFixed(1)}mm knee ${m.knee.map(deg)} hip ${m.hip.map((q) => (q * 100).toFixed(1))}cm air ${((m.air / m.n) * 100 || 0).toFixed(0)}% both ${((m.both / m.n) * 100 || 0).toFixed(0)}% foot ${m.jump.toFixed(1)}m/s lurch ${m.lurch.toFixed(2)}m/s (${m.when}) stride ${(m.len.slice(2, -2).reduce((a, q) => a + q, 0) / Math.max(1, m.len.length - 4)).toFixed(2)} steps ${m.steps} end ${m.end.gear} ${m.end.apart.toFixed(2)} [${[...m.gears]}]`);
  const at = `${who}, ${name}:`;
  ok(m.slip < 1e-6, `${at} a planted foot slid ${(m.slip * 1000).toFixed(2)} mm`);
  ok(m.sink < 0.012, `${at} a boot sank ${(m.sink * 100).toFixed(1)} cm`);
  ok(m.stretch < 0.002, `${at} a planted leg is ${(m.stretch * 100).toFixed(1)} cm too short`);
  ok(m.lurch < 1.7, `${at} the hips jump (${m.lurch.toFixed(2)} m/s)`);
  return m;
}
const ramp = (v, up, until, total = 1e9) => (t) => ({ v: t < 0.3 ? 0 : v * Math.min(1, (t - 0.3) / up) * (t > until ? Math.max(0, 1 - (t - until) / 0.35) : 1), walk: t > 0.3 && t < until && t < total });

for (const who of ["her", "him"]) {
  const strides = [];
  for (const v of [0.6, 1.1, 1.6, 2.0]) {
    const m = run(`walk ${v}`, who, ramp(v, 0.4, 8), 10);
    strides.push(m.len.slice(3, -3).reduce((a, q) => a + q, 0) / (m.len.length - 6));
    ok(m.air === 0, `${who}, walk ${v}: both feet off the ground in a walk`);
    ok(m.both / m.n > 0.08 && m.both / m.n < 0.5, `${who}, walk ${v}: both feet down ${((m.both / m.n) * 100).toFixed(0)}% of the time`);
    ok(m.opposite > m.n * 0.3, `${who}, walk ${v}: arms do not go against the legs`);
    ok(m.end.gear === "idle" && m.end.apart < 0.32 && m.end.roll < 0.02, `${who}, walk ${v}: does not come to a proper stand`);
    if (v > 1) ok(m.knee[0] < 0.25 && m.knee[1] > 0.8 && m.knee[1] < 1.35, `${who}, walk ${v}: knees from ${m.knee.map((q) => ((q * 180) / Math.PI).toFixed(0))} degrees`);
    if (v > 1) ok(m.hip[1] - m.hip[0] > 0.015 && m.hip[1] - m.hip[0] < 0.075, `${who}, walk ${v}: hips go up and down ${((m.hip[1] - m.hip[0]) * 100).toFixed(1)} cm`);
    ok(["idle", "start", "walk", "stop"].every((q) => m.gears.has(q)), `${who}, walk ${v}: gears ${[...m.gears]}`);
  }
  ok(strides.every((s, i) => !i || s > strides[i - 1] + 0.1), `${who}: strides do not grow with speed (${strides.map((s) => s.toFixed(2))})`);
  ok(run("run", who, ramp(3.5, 0.6, 6), 8).air > 0, `${who}: a run without a moment in the air`);
  run("at 25 fps", who, ramp(1.6, 0.4, 6), 8, { fps: 25 });
  run("turn on the spot", who, (t) => ({ v: 0, to: t > 1 ? 2.6 : 0 }), 5);
  run("back and forth", who, (t) => ({ v: 1.6 * Math.max(0.15, Math.cos(Math.min(1.5, Math.abs((t % 2.5) - 0.3) < 0.3 ? 1.4 : 0))), to: Math.floor(t / 2.5) % 2 ? Math.PI * 0.98 : 0 }), 11);
  run("in a circle", who, (t) => ({ v: 1.6, to: t * 0.8 }), 12);
  run("against a wall", who, (t) => ({ v: t > 3 ? 0 : 1.6, walk: true }), 6);
  // up the real steps to the red door, and over a kerb
  const { TOWNHOUSE: h, DOORSTEP } = plan;
  const up = run("up the steps", who, (t) => ({ v: t > 3.0 ? 0 : 1.05 }), 5, { start: { ...DOORSTEP, turn: h.turn + Math.PI }, ground: plan.footing });
  ok(up.end.gear === "idle", `${who}: does not come to a stand at the door`);
  run("down the steps", who, (t) => ({ v: t > 3.4 ? 0 : 1.05 }), 5, { start: { x: h.x + Math.sin(h.turn) * 0.6, z: h.z + Math.cos(h.turn) * 0.6, turn: h.turn }, ground: plan.footing });
  run("over the kerb", who, (t) => ({ v: t > 6 ? 0 : 1.6 }), 8, { start: { x: -36, z: -18, turn: -1.2 }, ground: plan.footing });
}
assert.equal(bad.length, 0, `\n${bad.join("\n")}`);
console.log("ok: no foot slides or sinks; both walk, turn, run, climb and stop");
