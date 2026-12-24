/* 《蒼嵐物語》js/characters/senluo.js — 人類角色：森蘿（草・弓箭控制）
   classic script；由 humanoid.js 提供的 registerCharacter / H / rig 介面註冊與建模。 */
registerCharacter({
  id: "senluo",
  name: "森蘿",
  elem: "grass",
  role: "弓箭控制",
  icon: "🌿",
  accent: "#22c55e",
  accent2: "#facc15",
  desc: "在翠影森林長大的小小弓手，能聽懂藤蔓與小鳥的悄悄話。她的箭從不傷人性命，只會把搗蛋的怪物綁在樹上反省。",
  affinityWeapon: "bow",
  passive: { name: "森之祝福", text: "經驗值獲得 +5%。" },
  scale: 0.90,
  headScale: 1.0,
  skin: 0xffe8d6,
  hair: { main: 0x57b84a, dark: 0x2e7d32, light: 0xa8e063 },
  eye: { dark: "#14532d", mid: "#2fbf4f", light: "#d8ffd0", glow: "#4ade80" },
  browColor: "rgba(46,110,55,.9)",
  outfit: {
    top: 0x3f9142, topDark: 0x256b33, trim: 0xfacc15, accent: 0x57b84a,
    chestColor: 0xfdf6e3, chestShade: 0xe8dcc0,
    skirtType: "shorts", skirt: 0xfdf6e3, skirtDark: 0xe8dcc0,
    sleeve: "puff", sock: 0x2e6b3e, sockStyle: "knee", sockTrim: 0xfdf6e3,
    shoe: 0x8a5a33, boot: 0x8a5a33, bootLen: 0.16, backBow: false,
    cape: 0x57b84a, capeDark: 0x2e7d32, gem: 0x4ade80, capeLen: 0.52
  },
  backdrop: {},
  /* build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上，兩種讀法皆可） */
  build: Object.assign(function (H, rig) {
    var hair = 0x57b84a, hairDark = 0x2e7d32, hairLight = 0xa8e063;
    var leaf = 0x3f8f4f, leafLight = 0x7cc47f, cream = 0xfdf6e3;
    var pink = 0xf9a8d4, yellow = 0xfacc15, brown = 0x8a5a33;

    /* ---- 髮型分層：蓬鬆瀏海＋雙丸子＋臉側捲髮束 ---- */
    if (H.hairCap) rig.head.add(H.hairCap(hair, hairDark));
    rig.head.add(H.bangs(hair, hairDark, "messy"));
    rig.head.add(H.sideLocks(hair, 0.34));
    [-1, 1].forEach(function (s) {
      var sideCurl = H.curl(hair, hairDark, 0.30, s);
      sideCurl.position.set(s * 0.20, 0.32, 0.05);
      rig.head.add(sideCurl);
      /* 丸子旁的捲髮小球，做出蓬鬆捲度 */
      rig.head.add(H.sph(0.055, hairLight, 0.2 * s, 0.3, 0.06));
      rig.head.add(H.sph(0.048, hair, 0.23 * s, 0.2, 0.1));
      rig.head.add(H.sph(0.042, hairLight, 0.22 * s, 0.1, 0.12));
      /* 丸子上的小花 */
      rig.head.add(H.sph(0.032, pink, 0.17 * s, 0.42, 0.1));
      rig.head.add(H.sph(0.02, yellow, 0.17 * s, 0.44, 0.13));
    });
    /* 腮紅 */
    [-1, 1].forEach(function (s) {
      rig.head.add(H.sph(0.045, 0xfda4af, 0.125 * s, 0.08, 0.175, 1, 0.55, 0.35));
    });

    /* ---- 藤蔓花冠：藤環＋葉片＋小花 ---- */
    var crown = H.torus(0.2, 0.022, leaf, 0, 0.33, 0.01);
    crown.rotation.x = Math.PI / 2 - 0.32;
    rig.head.add(crown);
    for (var i = 0; i < 9; i++) {
      var a = -1.25 + i * 0.31;
      var lf = H.cone(0.038, 0.11, i % 2 ? leafLight : leaf,
        Math.sin(a) * 0.21, 0.36 + Math.cos(a) * 0.045, Math.cos(a) * 0.19, 8);
      lf.rotation.set(-0.5, 0, -a * 0.9);
      lf.scale.set(1, 1, 0.4);
      rig.head.add(lf);
      if (i % 2 === 0) {
        rig.head.add(H.sph(0.03, i % 4 ? cream : pink,
          Math.sin(a + 0.15) * 0.215, 0.385 + Math.cos(a) * 0.045, Math.cos(a + 0.15) * 0.195));
        rig.head.add(H.sph(0.016, yellow,
          Math.sin(a + 0.15) * 0.225, 0.39 + Math.cos(a) * 0.045, Math.cos(a + 0.15) * 0.205));
      }
    }
    var crownGem = H.gem(0x4ade80, 0.04);
    crownGem.position.set(0, 0.42, 0.2);
    rig.head.add(crownGem);

    /* ---- 森系洋裝專屬件：葉片領、橡實墜飾、腰後大蝴蝶結 ---- */
    for (var c = 0; c < 7; c++) {
      var ca = -1.0 + c * 0.33;
      var cl = H.cone(0.045, 0.13, c % 2 ? leafLight : leaf,
        Math.sin(ca) * 0.145, 0.5, Math.cos(ca) * 0.135, 8);
      cl.rotation.set(2.75, 0, -ca * 0.8);
      cl.scale.set(1, 1, 0.4);
      rig.torso.add(cl);
    }
    var cord = H.torus(0.09, 0.012, brown, 0, 0.47, 0.1);
    cord.rotation.x = 0.5;
    rig.torso.add(cord);
    rig.torso.add(H.sph(0.04, 0xc98a4b, 0, 0.38, 0.185, 0.85, 1.1, 0.85));
    rig.torso.add(H.cone(0.042, 0.045, brown, 0, 0.425, 0.185, 10));
    var belt = H.torus(0.175, 0.038, brown, 0, 0.1, 0);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.82, 1);
    rig.torso.add(belt);
    rig.torso.add(H.box(0.07, 0.055, 0.03, yellow, 0, 0.1, 0.175));

    /* ---- 背後箭袋＋箭矢（弓手剪影） ---- */
    var quiver = H.cyl(0.075, 0.06, 0.42, brown, 0.13, 0.32, -0.2, 12);
    quiver.rotation.z = 0.32;
    rig.torso.add(quiver);
    var quiverBand = H.torus(0.078, 0.016, leaf, 0.065, 0.47, -0.2);
    quiverBand.rotation.set(Math.PI / 2, 0, 0.32);
    rig.torso.add(quiverBand);
    for (var q = 0; q < 3; q++) {
      var qx = 0.02 + q * 0.045;
      var shaft = H.cyl(0.011, 0.011, 0.3, 0xd9b380, qx, 0.62, -0.2 + (q - 1) * 0.03, 6);
      shaft.rotation.z = 0.32;
      rig.torso.add(shaft);
      var fletch = H.cone(0.035, 0.1, q === 1 ? pink : leafLight, qx - 0.045, 0.76, -0.2 + (q - 1) * 0.03, 8);
      fletch.rotation.z = 0.32 + Math.PI;
      fletch.scale.set(1, 1, 0.35);
      rig.torso.add(fletch);
    }

    /* ---- 裙襬葉片裙片＋小花點綴 ---- */
    [-1, 0, 1].forEach(function (s) {
      var p = H.panel(0.34, 0.2, leafLight, leaf, 0.45);
      p.position.set(0.16 * s, 0.02, s === 0 ? 0.18 : 0.08);
      p.rotation.y = 0.7 * s;
      rig.hips.add(p);
      rig.addFlow(p, 0.8 + s * 0.7, 0.5);
    });
    for (var f = 0; f < 6; f++) {
      var fa = -1.0 + f * 0.4;
      rig.hips.add(H.sph(0.026, f % 2 ? pink : cream,
        Math.sin(fa) * 0.26, -0.3 - (f % 2) * 0.05, Math.cos(fa) * 0.24));
    }

    /* ---- 藤蔓手環與腳環 ---- */
    [rig.foreL, rig.foreR].forEach(function (fore) {
      var vine = H.torus(0.06, 0.016, leaf, 0, -0.19, 0);
      vine.rotation.x = Math.PI / 2;
      fore.add(vine);
      var vl = H.cone(0.03, 0.08, leafLight, 0.05, -0.23, 0.03, 8);
      vl.rotation.z = 2.4;
      vl.scale.set(1, 1, 0.4);
      fore.add(vl);
    });
    [rig.shinL, rig.shinR].forEach(function (shin) {
      var anklet = H.torus(0.062, 0.015, leaf, 0, -0.34, 0);
      anklet.rotation.x = Math.PI / 2;
      shin.add(anklet);
      shin.add(H.sph(0.024, pink, 0.045, -0.37, 0.04));
    });
      /* 合照精修：頭頂葉芽、白燈籠褲（掛腿）、奶白泡泡袖、綠斗篷前片 */
    [-1, 1].forEach(function (sd) {
      var sprout = H.leaf(0x7cc47f, 0.07);
      sprout.position.set(sd * 0.045, 0.48, 0.02);
      sprout.rotation.z = sd * -0.55;
      rig.head.add(sprout);
      var lantern = H.lanternLeg(cream, leaf);
      (sd < 0 ? rig.legL : rig.legR).add(lantern);
      var puff = H.sph(0.082, cream, sd * 0.015, -0.05, 0, 1, 1.1, 1);
      (sd < 0 ? rig.armL : rig.armR).add(puff);
      var capelet2 = H.panel(0.42, 0.17, 0x57b84a, 0x2e7d32, 1.3);
      capelet2.position.set(sd * 0.16, 0.56, 0.04);
      capelet2.rotation.set(0.12, sd * -0.4, sd * 0.10);
      rig.torso.add(capelet2); rig.addFlow(capelet2, sd > 0 ? 0.4 : 1.1, 0.35);
    });
    var crownFlower = H.flower(0xffffff, yellow, 0.04);
    crownFlower.position.set(0.17, 0.40, 0.13);
    crownFlower.rotation.y = 0.5;
    rig.head.add(crownFlower);
  }, { height: 0.9, shoulder: 0.84, hip: 0.90 })
});
