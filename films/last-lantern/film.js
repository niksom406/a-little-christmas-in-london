// The last lantern: a robin wakes an old street lamp, and the street answers.
film({
  title: 'The last lantern', seconds: 9, stage: '3d', size: [1080, 1350],
  look: { light: 'pool', from: [-2.2, 4.4, 3.4], angle: .30, key: '#c9d8ff', keyP: 4.6, fill: '#3a4f86', fillP: .55, rim: '#9db8ff', rimP: 2.0, backdrop: '#141d3c', top: '#070b1c', haze: .045, edge: .42, accent: '#ffd08a', font: 'Baskerville, Georgia, serif' },
  lens: { blur: .5, bloom: .55 },

  moves: {
    'robin.x': [{ t: 0, v: -3 }, { t: .9, v: -3 }, { t: 2.3, v: -.19, ease: 'out', sound: 'flutter', db: 2, at: 1.5, len: 1.5 }],
    'robin.y': [{ t: 0, v: 1.3 }, { t: .9, v: 1.3 }, { t: 1.9, v: .22, ease: 'io', quiet: 'same flight as robin.x' }, { t: 2.3, v: 0, ease: 'fall', sound: 'tap', db: 3 }],
    'flap': [{ t: 0, v: 1 }, { t: 1.7, v: 1 }, { t: 2.45, v: 0, ease: 'io', quiet: 'same flight as robin.x' }],
    'arm': [{ t: 2.28, v: 0 }, { t: 2.42, v: -.045, ease: 'out', quiet: 'the landing' }, { t: 3.2, v: -.012, ease: 'settle', quiet: 'the landing' }],
    'snowcap': [{ t: 2.42, v: 0 }, { t: 3.15, v: 1, ease: 'in', sound: 'slide', db: -5 }],
    'peck': [{ t: 0, v: 0 }, { t: 3.4, v: 0 }, { t: 4.5, v: 1, ease: 'snap', pull: .38, wind: .62, sound: 'tap', db: 5, pitch: 1.4 }, { t: 5.0, v: 0, ease: 'io', quiet: 'returning from the tap' }],
    'flame': [{ t: 4.62, v: 0 }, { t: 5.15, v: 1.4, ease: 'io', sound: 'spark', db: 1, at: 'start' }, { t: 5.75, v: 1, ease: 'soft', quiet: 'the flame steadying' }],
    'fluff': [{ t: 5.3, v: 0 }, { t: 6.0, v: 1, ease: 'out', sound: 'paper', db: -7 }, { t: 7.0, v: .45, ease: 'soft', quiet: 'feathers settling' }],
    'turn': [{ t: 6.7, v: 0 }, { t: 7.5, v: 1, ease: 'io', quiet: 'a small turn of the head' }],
  },
  follows: {
    swing: { of: 'arm', swing: .85, damp: .10, gain: 3.4 },
    tap: { of: 'peck', swing: 1.1, damp: .12, gain: .10 },
    tail: { of: 'robin.y', swing: 2.4, damp: .22, gain: .8 },
  },
  light: {
    key: [{ t: 0, v: 1 }, { t: 3.9, v: 1 }, { t: 5.2, v: .34 }],
    rim: [{ t: 0, v: 1 }, { t: 5.2, v: .55 }],
    lamp: [{ t: 4.62, v: 0 }, { t: 5.0, v: 1.35, ease: 'out' }, { t: 5.7, v: 1 }],
    backdrop: [{ t: 0, v: 1 }, { t: 5, v: .8 }],
  },
  focus: [{ t: 0, on: 'lantern' }, { t: 1.6, on: 'robin', over: .7 }, { t: 4.4, on: 'lantern', over: .5 }],
  camera: [
    { t: 0, look: [.12, 1.72, 0], from: [-.32, -.02, 1], wide: 3.3 }, { t: 2.4, look: [.0, 1.88, 0], from: [-.20, .02, 1], wide: 2.5 },
    { t: 4.7, look: [-.08, 1.95, 0], from: [-.06, .05, 1], wide: 1.72 }, { t: 5.6, look: [-.08, 1.95, 0], from: [-.02, .05, 1], wide: 1.72 }, { t: 9, look: [.0, 1.98, 0], from: [.12, .04, 1], wide: 2.35, ease: 'soft' },
  ],
  sound: { bed: 'night', hush: [[3.7, 4.55]], cues: [
    { t: 4.56, s: 'glass', db: 1, for: 'the lantern rings from the tap' }, { t: 5.2, s: 'chime', db: -2, for: 'the flame catches' }, { t: 5.5, s: 'tick', db: 2, pitch: .8, for: 'first window' }, { t: 5.95, s: 'tick', db: 1, pitch: .9, for: 'windows' }, { t: 6.4, s: 'shimmer', db: -7, for: 'the whole street' }] },
  words: [{ t: 6.5, text: 'There is always\n*one more light.*', y: .70, size: 92, weight: 400, track: 0 }],

  setup(D) {
    const T = D.THREE, iron = D.mat('#39404e', { rough: .46, metal: .7 }), edge = D.mat('#5a6376', { rough: .34, metal: .75 }), brass = D.mat('#a9793a', { rough: .3, metal: 1 }), snow = D.mat('#dfe8fb', { rough: .95 });
    D.floor('#2f3b5e', { rough: 1 });
    // post, collar rings and the arm with its scroll
    D.post = D.group([.78, 0, 0]);
    D.add(D.turned([[0, 0], [.17, 0], [.17, .08], [.13, .12], [.13, .42], [.09, .48], [.075, .56], [.058, .6], [.05, 2.5], [.07, 2.53], [.07, 2.58], [.045, 2.62], [.03, 2.7], [0, 2.74]]), iron, [0, 0, 0], D.post);
    for (const y of [.5, 1.3, 2.32]) D.add(new T.TorusGeometry(.062, .014, 12, 40), edge, [0, y, 0], D.post).rotation.x = Math.PI / 2;
    D.add(new T.SphereGeometry(.05, 24, 16), brass, [0, 2.76, 0], D.post);
    D.add(new T.SphereGeometry(.075, 24, 12, 0, 7, 0, 1.4), snow, [0, 2.765, 0], D.post).scale.y = .6;
    D.arm = D.group([.78, 2.42, 0]);
    D.add(D.tube([[0, 0, 0], [-.5, .015, 0], [-1.0, .0, 0], [-1.38, .02, 0]], .022), iron, [0, 0, 0], D.arm);
    D.add(new T.SphereGeometry(.036, 20, 14), brass, [-1.4, .022, 0], D.arm);
    const scroll = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 9.5, r = .13 * (1 - i / 52); scroll.push([-.30 + Math.cos(a - .4) * r, -.17 + Math.sin(a - .4) * r, 0]); }
    D.add(D.tube(scroll, .011, 160), edge, [0, 0, 0], D.arm); D.add(D.tube([[0, -.34, 0], [-.12, -.30, 0], [-.19, -.20, 0]], .013), edge, [0, 0, 0], D.arm); D.add(D.tube([[-.34, -.05, 0], [-.45, -.015, 0], [-.58, -.005, 0]], .012), edge, [0, 0, 0], D.arm);
    D.armSnow = D.add(new T.CapsuleGeometry(.021, .34, 8, 16), snow, [-.32, .021, 0], D.arm); D.armSnow.rotation.z = Math.PI / 2;
    // the lantern hangs from the arm: ring, crown, tapered cage, glass, candle
    D.lan = D.group([-.72, -.01, 0], D.arm); D.mark('lantern', D.lan);
    D.add(new T.TorusGeometry(.028, .007, 10, 28), brass, [0, -.03, 0], D.lan); D.add(new T.TorusGeometry(.024, .006, 10, 28), brass, [0, -.075, 0], D.lan).rotation.y = Math.PI / 2;
    const L = D.group([0, -.1, 0], D.lan); L.rotation.y = .42;
    const four = (r0, r1, h) => new T.CylinderGeometry(r0, r1, h, 4, 1).rotateY(Math.PI / 4);
    D.add(D.turned([[0, .0], [.02, .0], [.034, -.03], [.05, -.045], [.05, -.06], [0, -.06]]), brass, [0, 0, 0], L);
    D.add(four(.06, .235, .13), iron, [0, -.12, 0], L); D.add(four(.25, .25, .018), edge, [0, -.193, 0], L); D.add(four(.215, .215, .02), iron, [0, -.21, 0], L);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { D.add(D.tube([[x * .142, -.215, z * .142], [x * .098, -.56, z * .098]], .0095, 8), iron, [0, 0, 0], L); D.add(new T.SphereGeometry(.016, 14, 10), brass, [x * .168, -.186, z * .168], L); }
    D.glass = D.mat('#a9c0e8', { rough: .08, transparent: true, opacity: .24, side: T.DoubleSide, clearcoat: 1 }); D.pane = D.add(new T.CylinderGeometry(.198, .137, .345, 4, 1, true).rotateY(Math.PI / 4), D.glass, [0, -.388, 0], L); D.pane.castShadow = false;
    D.add(four(.165, .165, .02), edge, [0, -.565, 0], L); D.add(four(.14, .07, .045), iron, [0, -.597, 0], L); D.add(D.turned([[0, 0], [.028, -.006], [.02, -.03], [.012, -.045], [0, -.06]]), brass, [0, -.617, 0], L);
    D.wax = D.mat('#efe3cc', { rough: .6, emissive: new T.Color('#ff9a3c'), emissiveIntensity: 0 }); D.add(D.turned([[0, 0], [.036, 0], [.036, .13], [.03, .14], [.012, .132], [0, .132]]), D.wax, [0, -.555, 0], L); D.add(new T.CylinderGeometry(.003, .003, .03, 6), iron, [0, -.41, 0], L);
    D.fire = D.glow('#ffb04d', 0); D.core = D.glow('#ffe9b8', 0); D.flameG = D.group([0, -.40, 0], L);
    D.add(D.lathe([[0, 0], [.022, .02], [.026, .045], [.013, .09], [0, .125]]), D.fire, [0, 0, 0], D.flameG); D.add(D.lathe([[0, .006], [.011, .02], [.012, .036], [.005, .06], [0, .075]]), D.core, [0, 0, .012], D.flameG);
    D.warm = new T.PointLight('#ffab52', 0, 0, 1.3); D.warm.position.set(0, -.34, .02); L.add(D.warm);
    // halo you can see in the snowy air
    const hc = document.createElement('canvas'); hc.width = hc.height = 128; { const g = hc.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,190,110,.55)'); q.addColorStop(.35, 'rgba(255,150,70,.16)'); q.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    D.halo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(hc), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false })); D.halo.position.set(.06, 2.0, -.25); D.halo.scale.set(2.1, 2.1, 1); D.scene.add(D.halo);
    D.cap = D.group([0, 0, 0], L); D.add(four(.045, .2, .1), snow, [0, -.098, 0], D.cap); D.add(new T.SphereGeometry(.05, 20, 12), snow, [0, -.052, 0], D.cap).scale.y = .5;

    // the robin, facing the lantern (+x). Feathers are painted on by where each point sits.
    D.robin = D.group(); D.bird = D.group([0, .135, 0], D.robin); D.mark('robin', D.bird);
    const back = new T.Color('#6e5236'), red = new T.Color('#d2461a'), belly = new T.Color('#ece3d3'), grey = new T.Color('#8d93a0');
    const ss = (a, b, x) => { const k = D.clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    const feathered = (r, sx, sy, sz, ox, oy) => { const g = new T.SphereGeometry(r, 64, 48), p = g.attributes.position, c = new Float32Array(p.count * 3), k = new T.Color(); for (let i = 0; i < p.count; i++) { let x = p.getX(i) * sx, y = p.getY(i) * sy, z = p.getZ(i) * sz; const n = 1 + .012 * Math.sin(x * 160 + y * 90) * Math.sin(z * 150 + y * 70); x *= n; y *= n; z *= n; p.setXYZ(i, x, y, z); const X = x + ox, Y = y + oy;
        k.copy(back); k.lerp(belly, ss(.03, -.05, Y + X * .1)); const d = Math.hypot((X - .105) / .105, (Y - .045) / .115); k.lerp(grey, .7 * ss(1.35, 1.0, d) * ss(-.1, .02, X)); k.lerp(red, ss(1.06, .86, d)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
    D.fea = D.mat('#ffffff', { rough: .92, vertexColors: true, sheen: .5 });
    D.torso = D.add(feathered(.125, 1.12, 1, .96, 0, 0), D.fea, [0, 0, 0], D.bird); D.head = D.group([.062, .105, 0], D.bird); D.add(feathered(.082, 1.04, .98, .96, .062, .105), D.fea, [0, 0, 0], D.head);
    const dark = D.mat('#14100d', { rough: .12, clearcoat: 1 }), horn = D.mat('#3a322b', { rough: .4 }), wingM = D.mat('#5a4129', { rough: .85, side: T.DoubleSide }), wing2 = D.mat('#7b5f40', { rough: .85 });
    for (const s of [-1, 1]) { D.add(new T.SphereGeometry(.0125, 18, 14), dark, [.040, .020,   .062 * s], D.head); D.add(new T.SphereGeometry(.0032, 8, 6), D.glow('#ffffff', 1.6), [.0465, .0262, .0708 * s], D.head); }
    const bk = D.add(new T.ConeGeometry(.0125, .052, 16), horn, [.104, .002, 0], D.head); bk.rotation.z = -Math.PI / 2 - .06; bk.scale.z = .8;
    D.wings = [-1, 1].map((s) => { const g = D.group([.03, .035, .098 * s], D.bird); g.userData.s = s; const w = D.add(new T.SphereGeometry(.1, 32, 20), wingM, [-.065, -.022, .006 * s], g); w.scale.set(1.12, .52, .17); w.rotation.z = .28; const c = D.add(new T.SphereGeometry(.062, 24, 16), wing2, [-.022, .002, .014 * s], g); c.scale.set(1.0, .62, .2); c.rotation.z = .2; for (let i = 0; i < 4; i++) { const f = D.add(new T.CapsuleGeometry(.0075, .09, 6, 10), i % 2 ? wing2 : wingM, [-.13, -.036 - i * .010, .012 * s], g); f.rotation.z = Math.PI / 2 + .26 + i * .04; f.scale.z = .5; } return g; });
    D.tailG = D.group([-.118, -.012, 0], D.bird); for (let i = -1; i <= 1; i++) { const f = D.add(new T.CapsuleGeometry(.017, .12, 6, 12), i ? wingM : wing2, [-.062, -.004 * Math.abs(i), i * .013], D.tailG); f.rotation.set(0, i * .09, Math.PI / 2); f.scale.z = .45; }
    D.legs = [-1, 1].map((s) => { const g = D.group([.006, -.108, .034 * s], D.bird); D.add(D.tube([[0, .02, 0], [-.006, -.012, 0], [.004, -.036, 0]], .0038, 10), horn, [0, 0, 0], g); for (const a of [-.4, 0, .4]) D.add(D.tube([[.004, -.036, 0], [.022, -.030, a * .03], [.030, -.044, a * .05]], .003, 8), horn, [0, 0, 0], g); return g; });

    // the street behind: brick fronts, snowy roofs, doors, and windows waiting to be lit
    D.win = []; const wood = D.mat('#1a2036', { rough: .8 });
    [[-2.9, -4.4, 1.7, 2.7, '#33304a'], [-1.05, -5.2, 1.6, 3.3, '#2b3150'], [.75, -5.0, 1.7, 2.9, '#3a3148'], [2.6, -4.3, 1.8, 3.1, '#2c3350']].forEach(([x, z, w, h, c], i) => { const g = D.group([x, 0, z]); D.add(D.box(w, h, 1.2, .03), D.mat(c, { rough: .95 }), [0, h / 2, 0], g);
      const roof = D.add(D.plate([[-w / 2 - .1, 0], [w / 2 + .1, 0], [0, .8]], 1.36, .02), D.mat('#1c2238', { rough: .9 }), [0, h, 0], g); const rs = D.add(D.plate([[-w / 2 - .14, .02], [-w / 2 - .1, -.03], [0, .76], [w / 2 + .1, -.03], [w / 2 + .14, .02], [0, .92]], 1.42, .03), D.mat('#8fa2cc', { rough: 1 }), [0, h, 0], g); void roof; void rs;
      D.add(D.box(.2, .55, .2, .02), D.mat('#262a42', { rough: .9 }), [w * .3, h + .62, 0], g); D.add(D.box(.25, .06, .25, .02), D.mat('#8fa2cc', { rough: 1 }), [w * .3, h + .92, 0], g);
      D.add(D.box(.5, .95, .06, .02), D.mat(['#5a1f2a', '#1f4a40', '#5a1f2a', '#28406e'][i], { rough: .5 }), [-w * .22, .5, .6], g); D.add(new T.TorusGeometry(.11, .035, 10, 28), D.mat('#2f6a4c', { rough: 1 }), [-w * .22, .68, .65], g);
      for (let r = 1; r < 3; r++) for (let k = 0; k < 2; k++) { const y = .62 + r * .82; if (y > h - .3) continue; const m = D.glow('#ffa550', 0), px = (k - .5) * w * .5; D.add(D.box(.44, .56, .05, .01), wood, [px, y, .6], g); D.add(new T.PlaneGeometry(.35, .47), m, [px, y, .632], g); D.add(D.box(.02, .47, .02, .004), wood, [px, y, .645], g); D.add(D.box(.35, .02, .02, .004), wood, [px, y + .05, .645], g); D.add(D.box(.5, .045, .1, .02), D.mat('#8fa2cc', { rough: 1 }), [px, y - .3, .64], g); D.win.push({ m, at: 5.42 + D.rnd(i * 9 + r * 3 + k) * 1.5 + i * .06 }); } });
    // a snowy fir and a bank of snow
    const fir = D.group([-1.55, 0, -1.9]); for (let i = 0; i < 6; i++) { const rag = (g, a) => { const q = g.attributes.position; for (let k = 0; k < q.count; k++) { const u = Math.atan2(q.getZ(k), q.getX(k)), h = 1 + a * Math.sin(u * 11 + i * 2) + a * .6 * Math.sin(u * 17 + i * 5); q.setXYZ(k, q.getX(k) * h, q.getY(k) - a * .35 * (h - 1), q.getZ(k) * h); } g.computeVertexNormals(); return g; }; D.add(rag(new T.ConeGeometry(.62 - i * .092, .55, 90, 4), .11), D.mat('#1d4038', { rough: .95 }), [0, .42 + i * .27, 0], fir); D.add(rag(new T.ConeGeometry(.50 - i * .078, .34, 90, 2), .17), D.mat('#6d80ab', { rough: 1 }), [0, .555 + i * .27, 0], fir); }
    for (const [x, z, s] of [[-2, -1.2, 1.1], [1.7, -1.5, 1.3], [.8, .1, .32], [-.4, -2.6, 1.2]]) { const b = D.add(new T.SphereGeometry(s, 40, 20), D.mat('#3f4d75', { rough: 1 }), [x, -s * .16, z]); b.scale.y = .34; }
    // falling snow, three depths of it
    D.N = 260; D.flakes = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), D.mat('#e6eeff', { rough: 1, emissive: new T.Color('#8fa8e0'), emissiveIntensity: .35 }), D.N); D.flakes.frustumCulled = false; D.scene.add(D.flakes); D.dummy = new T.Object3D();
    D.bits = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), snow, 26); D.bits.frustumCulled = false; D.scene.add(D.bits);
  },

  draw(t, m, D) {
    D.arm.rotation.z = -m.arm * .9; const armY = 2.42 + m.arm * 1.05;
    D.lan.rotation.z = .02 * Math.sin(t * 1.25) + m.swing * 1.0 + m.tap - D.arm.rotation.z; D.lan.rotation.x = .012 * Math.sin(t * .9 + 1);
    // snow leaves the roof in one slide, then as crumbs
    const s = m.snowcap; D.cap.position.set(s * .10, -s * .24 - Math.max(0, s - .4) * .5, s * .16); D.cap.rotation.z = -s * .5; D.cap.scale.setScalar(Math.max(.001, 1 - s * s * .999));
    for (let i = 0; i < 26; i++) { const a = t - 2.72 - D.rnd(i) * .3, on = a > 0 && a < 1.1; D.dummy.position.set(.06 + (D.rnd(i + 30) - .5) * .34 + (D.rnd(i + 60) - .5) * a * .4, 2.12 - .3 * a - 2.2 * a * a, .12 + D.rnd(i + 90) * .16); D.dummy.scale.setScalar(on ? (.007 + .014 * D.rnd(i + 120)) * (1 - a / 1.1) : .0001); D.dummy.updateMatrix(); D.bits.setMatrixAt(i, D.dummy.matrix); } D.bits.instanceMatrix.needsUpdate = true;
    // robin
    const fly = m.flap, beat = Math.sin(t * 46) * fly, x = m['robin.x'], pk = m.peck, puff = 1 + .11 * m.fluff + .012 * Math.sin(t * 5.5);
    D.robin.position.set(x + (1 - fly) * .0, armY + .036 + m['robin.y'] + .03 * beat * fly, 0); D.robin.rotation.y = -.34 * (1 - fly) - .1; D.bird.rotation.z = .26 * (1 - fly) + fly * .15 - pk * 1.0; D.bird.position.x = pk * .04; D.bird.position.y = .135 - Math.max(0, pk) * .05;
    D.torso.scale.set(puff, puff, puff * 1.02); D.head.rotation.set(0, -.75 * m.turn + .16 * D.wander(t * 1.2, 3) * (1 - fly), -.12 - pk * .42 + .08 * D.wander(t * 1.5, 8) * (1 - fly)); D.head.position.y = .105 + .012 * m.fluff;
    for (const w of D.wings) { w.position.z = w.userData.s * .098 * (1 + .16 * m.fluff); w.rotation.x = w.userData.s * -(fly * (1.15 + beat * 1.0) + .10 * m.fluff * (1 + Math.sin(t * 34) * .5)); w.rotation.y = w.userData.s * fly * .35; }
    D.tailG.rotation.z = .16 + m.tail * .9 + .05 * Math.sin(t * 2.6); for (const l of D.legs) { l.rotation.z = fly * 1.1 - D.bird.rotation.z * (1 - fly); }
    // light
    const f = Math.max(0, m.flame), fl = f * (1 + .07 * Math.sin(t * 17) + .05 * Math.sin(t * 29 + 1)), lamp = m['light.lamp'] * (1 + .04 * Math.sin(t * 17) + .03 * Math.sin(t * 29 + 1));
    D.flameG.scale.set(Math.max(.001, Math.min(1.1, .4 + f * .6)) * (f > .001 ? 1 : .001), Math.max(.001, fl), Math.max(.001, Math.min(1.1, f))); D.flameG.rotation.z = .07 * Math.sin(t * 6) - D.lan.rotation.z; D.fire.power(4.2 * f); D.core.power(7 * f);
    D.warm.intensity = 2.3 * lamp; D.wax.emissiveIntensity = .9 * lamp; D.halo.material.opacity = .62 * lamp; D.glass.opacity = .24 - .07 * lamp;
    for (const w of D.win) { const k = D.part(t, w.at, w.at + .45, 'out'); w.m.power(.015 + k * (.42 + .03 * Math.sin(t * 3 + w.at * 9))); }
    for (let i = 0; i < D.N; i++) { const sp = .28 + .3 * D.rnd(i + 700), y = 4 - ((t * sp + D.rnd(i) * 4.4) % 4.4), z = D.rnd(i + 200) * 5.2 - 3.9; D.dummy.position.set((D.rnd(i + 400) - .5) * (4.6 - z * .6) + .13 * Math.sin(t * .8 + i), y, z); D.dummy.scale.setScalar(.007 + .011 * D.rnd(i + 900) ** 2); D.dummy.updateMatrix(); D.flakes.setMatrixAt(i, D.dummy.matrix); } D.flakes.instanceMatrix.needsUpdate = true;
  },
});
