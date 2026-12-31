// The stage: one renderer, one plot of land, and a function that sets the whole
// scene from a flat state object. The tour blends between such states.
import * as THREE from 'three';
import { createPost } from './post.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { U, clamp, lerp, rng } from './shared.js';
import { star, museum, mansion, fences, makeSurfaces, STAR } from './houses.js';
import { neighbours, ground, sky, lamps, trees, snowfall, dust, cars, smoke } from './city.js';
import { BASE } from './shots.js'; import { numerals } from './numerals.js'; import { table } from './table.js';

export async function createStage(canvas, base, opts = {}) {
  const coarse = matchMedia('(pointer:coarse)').matches; const low = opts.low ?? (coarse || (navigator.hardwareConcurrency || 8) <= 4);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.capture });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = true;
  const maxPR = opts.pr ?? (low ? 1.5 : 1.75); let pr = Math.min(devicePixelRatio || 1, maxPR);
  const [geo, gmap, plate] = await Promise.all([fetch(base + 'assets/geo.json').then((r) => r.json()), new THREE.TextureLoader().loadAsync(base + 'assets/ground.png'), new THREE.TextureLoader().loadAsync(base + 'assets/img/house-1921.jpg').catch(() => null)]);
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#556', .006); const camera = new THREE.PerspectiveCamera(40, 1, .3, 1600);
  const tick = () => new Promise((r) => (opts.capture ? r() : setTimeout(r, 0)));

  const S = makeSurfaces({ low }); const H = {}; opts.progress?.(.25); await tick();
  H.star = star(geo.house, S, { low }); await tick(); H.museum = museum(S); H.mansion = mansion(S); H.fence = fences(S); opts.progress?.(.5); await tick();
  const skyM = sky(), nb = neighbours(geo), gr = ground(gmap), lp = lamps(); await tick(); const tr = trees({ low }); opts.progress?.(.75); await tick(); const sn = snowfall(low ? 2600 : 6500), du = dust(low ? 160 : 340), ca = cars(), sm = smoke(low ? 50 : 110), sm2 = smoke(low ? 50 : 110, [128, 4, -66], .8);
  scene.add(skyM, nb, gr, lp.group, tr, H.star.group, H.museum.group, H.mansion.group, H.fence.group, sn, du, sm, sm2, ca.group); const nm = numerals(), tb = table(); scene.add(nm.group, tb.group); let numSig = '';
  const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 4096); const sc = sun.shadow.camera; sc.left = sc.bottom = -72; sc.right = sc.top = 72; sc.near = 20; sc.far = 420; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.shadow.radius = 2.2; const hemi = new THREE.HemisphereLight('#fff', '#444', 1); scene.add(sun, sun.target, hemi);

  // The archive photograph, hung in the lane exactly where its camera saw it.
  const EYE = new THREE.Vector3(36.08, 1.35, 15.05), AX = new THREE.Vector3(-.917, 0, .4015).normalize(), F = 1347; let plateM = null;
  if (plate) { plate.colorSpace = THREE.SRGBColorSpace; const d = 13, w = 777 / F * d, h = 1075 / F * d; plateM = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: plate, transparent: true, fog: false, depthWrite: false })); plateM.position.copy(EYE).addScaledVector(AX, d); plateM.position.y += (691 - 538) / F * d; plateM.rotation.y = Math.atan2(-AX.x, -AX.z); plateM.renderOrder = 20; const ed = new THREE.LineSegments(new THREE.EdgesGeometry(plateM.geometry), new THREE.LineBasicMaterial({ color: '#f3e6cc', transparent: true, fog: false })); plateM.add(ed); plateM.userData.edge = ed; scene.add(plateM); }

  // ------------------------------------------------------------ lamps in windows
  const R = rng(1963); const tint = H.star.panes.map(() => { const t = R(); return t < .68 ? [1, .46 + R() * .1, .12 + R() * .07] : t < .9 ? [1, .62, .27] : t < .96 ? [.66, .82, 1] : [1, .42, .20]; }); const wake = H.star.panes.map(() => R()); const level = new Float32Array(H.star.panes.length), goal = new Float32Array(level.length); const claim = new Map(); let glowDirty = true, share = .4, power = 1;
  /** claims: Map(paneId -> brightness 0..1); other windows follow the ambient share */
  function setClaims(map) { claim.clear(); map?.forEach((v, k) => claim.set(k, v)); glowDirty = true; }
  const was = new Uint8Array(level.length), hue = (i) => { if (claim.has(i)) was[i] = 1; else if (level[i] < .02) was[i] = 0; return was[i] ? [1, .50, .15] : tint[i]; };
  function windowsStep(dt, instant) {
    let moving = false; const P = H.star.panes; for (let i = 0; i < P.length; i++) { const g = P[i].door ? .9 * power : claim.has(i) ? claim.get(i) * 1.25 : (wake[i] < share ? .34 + wake[i] * .6 : 0) * power; goal[i] = g; const d = g - level[i]; if (Math.abs(d) > .002) { level[i] = instant ? g : level[i] + d * Math.min(1, dt * (d > 0 ? 7 : 4)); moving = true; H.star.glass.userData.set(i, ...hue(i), level[i]); } else if (level[i] !== g) { level[i] = g; H.star.glass.userData.set(i, ...hue(i), g); } }
    if (moving || glowDirty) { H.star.glass.userData.flush(); glowDirty = false; } }
  const oldLit = (h, k, seed) => { const r = rng(seed); h.panes.forEach((p, i) => { const on = r() < k ? .35 + r() * .55 : 0; h.glass.userData.set(i, 1, .55, .22, on); }); h.glass.userData.flush(); }; let oldA = -1, oldB = -1;

  // ------------------------------------------------------------ post
  const post = createPost(renderer, low);
  let W = 1, Hh = 1; function resize() { W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight; renderer.setPixelRatio(pr); renderer.setSize(W, Hh, false); post.size(Math.round(W * pr), Math.round(Hh * pr)); camera.aspect = W / Hh; for (const p of [sn, du]) (p.material.uniforms.uPx || p.userData.u.uPx).value = Hh * pr; lp.halo.material.uniforms.uPx.value = sm.material.uniforms.uPx.value = sm2.material.uniforms.uPx.value = tb.px.value = Hh * pr; dirty = true; }
  let dirty = true;

  // ------------------------------------------------------------ state
  const s = structuredClone(BASE); const pos = new THREE.Vector3(...s.pos), tgt = new THREE.Vector3(...s.tgt); const orbit = new OrbitControls(camera, opts.orbitEl || canvas); orbit.enabled = false; orbit.enableDamping = true; orbit.maxPolarAngle = 1.5; orbit.minDistance = 26; orbit.maxDistance = 130; orbit.enablePan = false; let free = false; const C = new THREE.Color(); const last = {}; const mouse = { x: 0, y: 0, tx: 0, ty: 0 }; const isPortrait = () => W / Hh < .9; let dir = 1;
  function apply(n, instant) {
    Object.assign(s, n); U.uSkyTop.value.copy(s.skyTop); U.uSkyHor.value.copy(s.skyHor); U.uFogC.value.copy(s.fogC); scene.fog.color.copy(s.fogC); scene.fog.density = U.uFogD.value = s.fog;
    U.uSnow.value = s.snow; U.uFall.value = s.fall; U.uLeaf.value = s.leaf; U.uAutumn.value = s.autumn; U.uStar.value = s.star > .5 ? 1 : clamp(s.star * 2 - .1); U.uNight.value = s.night; U.uCity.value = s.city; U.uEraH.value = s.eraH; U.uModern.value = s.modern; U.uCobble.value = s.cobble; U.uFront.value = s.front; U.uLampOn.value = s.lamp; lp.bulb.color.setRGB(1, .62, .28).multiplyScalar(.15 + 2.6 * s.lamp);
    H.museum.uB.value = s.museum; H.mansion.uB.value = s.mansion; H.fence.old.value = s.fenceOld; H.fence.now.value = s.fenceNow; H.star.uB.value = s.star; H.star.solar.value = s.solar; du.userData.u.uDust.value = s.dust; sm.userData.u.uSmoke.value = s.smoke; du.visible = s.dust > .01; sm.visible = s.smoke > .01; sm2.userData.u.uSmoke.value = s.smoke2; sm2.visible = s.smoke2 > .01; sn.visible = s.fall > .01;
    H.museum.group.visible = s.museum > .001; H.mansion.group.visible = s.mansion > .001; H.star.group.visible = s.star > .001; ca.soviet.visible = s.cars > .5 && s.cars < 1.5; ca.modern.visible = s.cars > 1.5; share = s.home; power = s.glow;
    if (oldA !== s.oldLit) { oldLit(H.museum, s.oldLit, 5); oldLit(H.mansion, s.oldLit * 1.2, 8); oldA = s.oldLit; } void oldB;
    const a = s.az, e = s.el; const sd = [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]; sun.position.set(sd[0] * 190, Math.max(sd[1], .10) * 190, sd[2] * 190); sun.color.copy(s.sunC); sun.intensity = s.sun; skyM.material.uniforms.uSun.value.set(...sd); skyM.material.uniforms.uSunC.value.copy(s.sunC).multiplyScalar(s.sunSky); skyM.material.uniforms.uCloud.value = s.cloud;
    for (const h of [H.star, H.museum, H.mansion]) { h.glass.uniforms.uSun.value.set(...sd); h.glass.uniforms.uSunC.value.copy(s.sunC).multiplyScalar(s.sunSky); }
    hemi.color.copy(s.skyTop).lerp(C.copy(s.skyHor), .38); const lu = hemi.color.r * .3 + hemi.color.g * .59 + hemi.color.b * .11; hemi.color.lerp(C.setRGB(lu * .94, lu, lu * 1.12), .5); hemi.groundColor.copy(s.fogC); const lg = s.fogC.r * .3 + s.fogC.g * .59 + s.fogC.b * .11; hemi.groundColor.lerp(C.setRGB(lg, lg, lg * 1.06), .5).multiplyScalar(.62); hemi.intensity = s.amb; post.u.uExp.value = s.exp; post.u.uBloom.value = s.bloom; post.u.uOld.value = s.old; post.u.uVig.value = s.vig; post.u.uSat.value = s.sat; post.u.uAO.value = s.ao; post.u.uMist.value = s.mist; post.u.uMistC.value.copy(s.fogC).lerp(C.copy(s.skyHor), .45); post.u.uAp.value = s.ap; post.aoR = s.aoR; nm.mat.color.copy(s.numC); tb.set(s.table); { const sig = nm.set(s.nums || []); if (sig !== numSig) { numSig = sig; renderer.shadowMap.needsUpdate = true; } }
    if (plateM) { plateM.material.opacity = s.plate; plateM.visible = s.plate > .004; plateM.userData.edge.material.opacity = s.plate * .8; }
    if (Math.abs(sc.right - s.shR) > .5) { sc.left = sc.bottom = -s.shR; sc.right = sc.top = s.shR; sc.updateProjectionMatrix(); sun.shadow.normalBias = .06 * s.shR / 72; }
    const key = [s.shR, s.az, s.el, s.star, s.museum, s.mansion, s.leaf, s.fenceNow, s.fenceOld, s.eraH, s.modern, s.front, s.solar, s.cars].map((v) => v.toFixed(3)).join(); if (key !== last.key) { last.key = key; renderer.shadowMap.needsUpdate = true; } void instant;
  }
  const _p = new THREE.Vector3(), _t = new THREE.Vector3(); let clock = 0; let fov = s.fov, sx = 0, sy = 0; let fx = null;
  function frame(dt, instant) {
    clock += dt; U.uTime.value = clock; U.uClear.value = lerp(U.uClear.value, free ? 1 : 0, Math.min(1, dt * 3)); post.u.uTime.value = clock; post.u.uBloom.value = s.bloom; windowsStep(dt, instant); tb.step(instant ? 9 : dt); const k = instant ? 1 : 1 - Math.exp(-dt * 4.2);
    if (free) { if (aim) orbit.target.lerp(aim, 1 - Math.exp(-dt * 2.5)); orbit.update(); if (nb.userData.clear(camera.position, orbit.target, dt)) renderer.shadowMap.needsUpdate = true; camera.fov = fov = lerp(fov, isPortrait() ? 52 : 40, k); sx = lerp(sx, 0, k); sy = lerp(sy, 0, k); }
    else {
      mouse.x = lerp(mouse.x, mouse.tx, instant ? 1 : 1 - Math.exp(-dt * 2)); mouse.y = lerp(mouse.y, mouse.ty, instant ? 1 : 1 - Math.exp(-dt * 2));
      _p.fromArray(s.pos); _t.fromArray(s.tgt); const por = isPortrait(); if (por && s.pull) { const d = _p.clone().sub(_t); _p.copy(_t).add(d.multiplyScalar(s.pull)); }
      pos.lerp(_p, k); tgt.lerp(_t, k); const d = _t.copy(tgt).sub(pos); const L = d.length(); const rx = new THREE.Vector3().crossVectors(d, camera.up).normalize(); const sway = s.sway; camera.position.copy(pos).addScaledVector(rx, mouse.x * L * .022 * sway + Math.sin(clock * .13) * L * .004 * sway).add(new THREE.Vector3(0, -mouse.y * L * .012 * sway, 0)); if (camera.position.y < 1.2) camera.position.y = 1.2; camera.lookAt(tgt); fov = lerp(fov, por ? s.fov * (s.fovP || 1.2) : s.fov, k); camera.fov = fov; sx = lerp(sx, por ? 0 : s.sx * dir, k); sy = lerp(sy, por ? s.syP : s.sy, k);
    }
    camera.setViewOffset(W, Hh, -sx * W, -sy * Hh, W, Hh); camera.updateProjectionMatrix(); post.u.uFocus.value = Math.max(6, (free ? camera.position.distanceTo(orbit.target) : camera.position.distanceTo(tgt)) + s.fd); if (instant) renderer.shadowMap.needsUpdate = true; post.render(scene, camera); fx?.(dt);
  }
  // drop resolution if the machine cannot keep up
  let slow = 0, frames = 0, quick = 0, tries = 0; function pace(dt) {
    if (++frames < 40) return; slow = lerp(slow, dt > .030 ? 1 : 0, .03); quick = dt < .020 ? quick + 1 : 0;
    if (slow > .75 && pr > .8) { pr = Math.max(.75, pr * .8); slow = 0; frames = 0; quick = 0; resize(); if (pr < 1) post.bloom = post.fine = false; }
    else if (quick > 900 && tries < 3 && pr < Math.min(devicePixelRatio || 1, maxPR)) { tries++; pr = Math.min(devicePixelRatio || 1, maxPR, pr / .8); post.bloom = post.fine = true; quick = 0; frames = 0; resize(); } // a busy moment should not cost sharpness for good
  }
  /** Compile every program in parallel before the first frame, for the render targets they will be used with. */
  async function warm(only) {
    nm.set([{ text: '1234567890', at: [0, 0], yaw: 0, h: 1, k: .01 }]);
    if (plate) renderer.initTexture(plate); renderer.initTexture(gmap);
    const shadowScene = new THREE.Scene(); shadowScene.add(new THREE.HemisphereLight()); const jobs = []; const vis = [];
    scene.traverse((o) => { if (!o.isMesh || (only && !only(o))) return; if (o.castShadow) { const m = new THREE.Mesh(o.geometry, o.customDepthMaterial || new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })); if (o.isInstancedMesh) { const im = new THREE.InstancedMesh(o.geometry, m.material, 1); shadowScene.add(im); } else shadowScene.add(m); } });
    scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; }); renderer.setRenderTarget(post.main); jobs.push(renderer.compileAsync(scene, camera)); vis.forEach(([o, x]) => { o.visible = x; });
    const rt = new THREE.WebGLRenderTarget(4, 4); renderer.setRenderTarget(rt); jobs.push(renderer.compileAsync(shadowScene, camera)); renderer.setRenderTarget(null); jobs.push(post.warm());
    await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 25000))]); rt.dispose();
  }
  const v = new THREE.Vector3(); const project = (p) => { v.set(p[0], p[1], p[2]).project(camera); return { x: (v.x * .5 + .5) * W, y: (-v.y * .5 + .5) * Hh, front: v.z < 1, ndc: [v.x, v.y] }; };
  const facing = (p, n) => (camera.position.x - p[0]) * n[0] + (camera.position.y - p[1]) * n[1] + (camera.position.z - p[2]) * n[2];
  let aim = null; function setFree(on) { free = on; if (!on && nb.userData.clear(camera.position, tgt, -1)) renderer.shadowMap.needsUpdate = true; orbit.enabled = on; if (on) { orbit.target.set(0, 8, 6); orbit.update(); } else { pos.copy(camera.position); tgt.copy(orbit.target); } }
  resize(); opts.progress?.(1);
  return { warm, apply, frame, resize, pace, project, facing, setClaims, stir: tb.stir, setFree, look(p) { aim = new THREE.Vector3(...p); }, state: s, camera, orbit, panes: H.star.panes, renderer, scene, STAR, mouse, get free() { return free; }, setDir(d) { dir = d; }, onFrame(f) { fx = f; }, get size() { return [W, Hh]; }, bulk: { low }, post };
}
