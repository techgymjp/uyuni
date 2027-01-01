// 「最後の一台」の決まりごと。画面から独立させて、確認できるようにしてある。単位はメートルと秒。
// 向き h は、0で奥（-z）。右へ曲がると減る。
export const PEOPLE = 10, DAY = 90, INN_R = 17, WALL_R = 7.5;
const DIST = [85, 120, 145, 170, 190, 220, 245, 265, 290, 310];
export const topSpeed = n => 34 * (1 - .045 * n);
const turnTo = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createRide(rnd = Math.random) {
  const g = { x: 0, z: -24, h: 0, v: 0, vx: 0, vz: 0, steer: 0, time: 0, aboard: 0, home: 0, done: false, people: [], rocks: [], pools: [], wet: false, bumpAt: -9, last: 0 };
  const near = (x, z, r, list) => list.some(o => Math.hypot(o.x - x, o.z - z) < r + (o.r || 0));
  // 人は四方に散らす。最初の1人だけは、必ず正面に見える
  let a = rnd() * .3 - .15;
  DIST.forEach((d, i) => { g.people.push({ x: -Math.sin(a) * d, z: -Math.cos(a) * d, state: 0, seed: rnd() }); a += 2.4 + (rnd() - .5) * .7; });
  const scatter = (n, r0, r1, list, gap, make) => { for (let k = 0, i = 0; i < n && k < 900; k++) { const t = rnd() * 6.283, d = 42 + 330 * Math.sqrt(rnd()), x = Math.sin(t) * d, z = Math.cos(t) * d, r = r0 + rnd() * (r1 - r0); if (near(x, z, r + 11, g.people) || near(x, z, r + gap, g.rocks) || near(x, z, r + gap, g.pools) || Math.abs(x) < 9 && z < 0 && z > -110) continue; list.push(make(x, z, r)); i++; } };
  scatter(46, 1, 1, g.rocks, 7, (x, z, r) => ({ x, z, r: 1.1, kind: rnd() < .68 ? 'pile' : 'cactus', seed: rnd(), s: 1 + rnd() * .7 }));
  scatter(22, 5, 11, g.pools, 5, (x, z, r) => ({ x, z, r, seed: rnd() }));

  // steer は -1（左）〜 1（右）。起きたことを順に返す
  g.step = (dt, steer) => {
    const ev = []; if (g.done) return ev; g.time += dt;
    g.steer += (Math.max(-1, Math.min(1, steer)) - g.steer) * (1 - Math.exp(-dt * 11));
    const wasWet = g.wet; g.wet = g.pools.some(p => Math.hypot(p.x - g.x, p.z - g.z) < p.r * .86);
    if (g.wet && !wasWet) ev.push({ type: 'pool' });
    const top = topSpeed(g.aboard) * (1 - Math.abs(g.steer) * .2) * (g.wet ? .3 : 1);
    g.v += (top - g.v) * (1 - Math.exp(-dt * (g.v > top ? (g.wet ? 3.2 : 1.6) : .85 - g.aboard * .03)));
    g.h -= g.steer * dt * (1.9 - .022 * Math.abs(g.v)) * Math.min(1, Math.abs(g.v) / 6) * (1 - g.aboard * .02);
    const grip = 1 - Math.exp(-dt * 4.2), dx = -Math.sin(g.h) * g.v, dz = -Math.cos(g.h) * g.v; // 少し横すべりする
    g.vx += (dx - g.vx) * grip; g.vz += (dz - g.vz) * grip; g.x += g.vx * dt; g.z += g.vz * dt;
    const hit = (o, r) => {
      const ex = g.x - o.x, ez = g.z - o.z, d = Math.hypot(ex, ez) || 1; if (d >= r) return;
      const nx = ex / d, nz = ez / d, into = -(g.vx * nx + g.vz * nz); g.x = o.x + nx * r; g.z = o.z + nz * r; if (into <= 0) return;
      const keep = Math.max(.25, 1 - into / 30); g.vx = (g.vx + nx * into * 1.5) * keep; g.vz = (g.vz + nz * into * 1.5) * keep; g.v *= Math.max(.15, 1 - into / 24);
      // 正面からぶつかって動けなくならないよう、向きも少し逃がす
      const side = Math.sign(turnTo(Math.atan2(-nx, -nz) - g.h)) || 1; g.h += side * Math.min(.5, into * .03);
      if (into > 4 && g.time - g.bumpAt > .4) { g.bumpAt = g.time; ev.push({ type: 'bump', power: Math.min(1, into / 22) }); }
    };
    hit({ x: 0, z: 0 }, WALL_R + 1.2); for (const o of g.rocks) hit(o, o.r * o.s + 1.15);
    const far = Math.hypot(g.x, g.z); if (far > 430) { g.h += turnTo(Math.atan2(g.x, g.z) - g.h) * Math.min(1, dt * 2.5); } // 湖の端では、自然に戻る向きになる
    for (const p of g.people) if (p.state === 0 && Math.hypot(p.x - g.x, p.z - g.z) < 5.2) { p.state = 1; g.aboard++; g.v *= .62; ev.push({ type: 'pick', p }); }
    if (g.aboard && Math.hypot(g.x, g.z) < INN_R) { const n = g.aboard; g.home += n; g.aboard = 0; for (const p of g.people) if (p.state === 1) p.state = 2; ev.push({ type: 'home', n }); }
    const left = Math.ceil(DAY - g.time); if (left !== g.last && left <= 10 && left > 0) ev.push({ type: 'tick', left }); g.last = left;
    if (g.home === PEOPLE || g.time >= DAY) { g.done = true; ev.push({ type: 'end', all: g.home === PEOPLE }); }
    return ev;
  };
  // お手本の運転。load 人まで乗せたら帰る
  g.auto = (load = 4) => {
    const left = DAY - g.time, back = Math.hypot(g.x, g.z), rest = g.people.filter(p => p.state === 0); let t = { x: 0, z: 0 };
    if (g.aboard < load && rest.length) { const b = rest.map(p => [Math.hypot(p.x - g.x, p.z - g.z) + Math.hypot(p.x, p.z) * .25, p]).sort((u, v) => u[0] - v[0])[0][1]; if (!g.aboard || (Math.hypot(b.x - g.x, b.z - g.z) + Math.hypot(b.x, b.z)) / 22 < left - 2) t = b; }
    let e = turnTo(Math.atan2(g.x - t.x, g.z - t.z) - g.h);
    for (const o of [...g.rocks, ...g.pools]) { const ox = o.x - g.x, oz = o.z - g.z, d = Math.hypot(ox, oz); if (d > 38 || d > Math.hypot(t.x - g.x, t.z - g.z)) continue; const b = turnTo(Math.atan2(-ox, -oz) - g.h), w = Math.atan2(o.r * (o.s || 1) + 3, d); if (Math.abs(b) < w) e = b + (b > 0 ? -w : w) * 1.3; }
    return Math.max(-1, Math.min(1, -e * 2.4));
  };
  return g;
}
export const bearing = (g, o) => turnTo(Math.atan2(g.x - o.x, g.z - o.z) - g.h); // 正が左
