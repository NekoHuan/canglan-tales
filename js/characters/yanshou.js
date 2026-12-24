/* 《蒼嵐物語》js/characters/yanshou.js — 人類角色：岩守（岩・坦克守護）
   classic script；由 humanoid.js 提供的 registerCharacter / H / rig 介面註冊與建模。 */
registerCharacter({
  id: "yanshou",
  name: "岩守",
  elem: "rock",
  role: "坦克守護",
  icon: "🪨",
  accent: "#d97706",
  accent2: "#92400e",
  desc: "古代遺跡的年輕守衛，肩膀寬得能替所有人擋下落石。話不多，但只要他站在隊伍最前面，大家就知道這一仗穩了。",
  affinityWeapon: "hammer",
  passive: { name: "磐岩守護", text: "生命上限 +6%。" },
  scale: 1.05,
  skin: 0xf2c49b,
  hair: { main: 0x4a2f1d, dark: 0x2c1a0e, light: 0x7a5230 },
  eye: { dark: "#713f12", mid: "#d97706", light: "#fcd34d", glow: "#f59e0b" },
  outfit: {
    top: 0x8a5a33, topDark: 0x5b3a1e, trim: 0xf2b84b, accent: 0xd97706,
    skirtType: "pants", skirt: 0x6b4a2f, skirtDark: 0x453019,
    sleeve: "armor", sock: 0x453019, shoe: 0x3a2812,
    cape: 0x9c6b3f, capeDark: 0x5b3a1e, gem: 0xf59e0b, capeLen: 0.5
  },
  backdrop: {},
  /* build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上，兩種讀法皆可） */
  build: Object.assign(function (H, rig) {
    var hair = 0x4a2f1d, hairDark = 0x2c1a0e, hairLight = 0x7a5230;
    var brown = 0x8a5a33, darkBrown = 0x5b3a1e, gold = 0xf2b84b;
    var steel = 0x9aa3ad, steelDark = 0x6b7280, amber = 0xf59e0b;

    /* ---- 髮型分層：俐落短髮＋不規則瀏海 ---- */
    if (H.hairCap) rig.head.add(H.hairCap(hair, hairDark));
    rig.head.add(H.bangs(hair, hairDark, "messy"));
    rig.head.add(H.shortBack(hair, hairDark));
    /* 頭頂髮束尖角，做出少年感剪影 */
    [[-0.09, 0.42, 0.02, 0.5], [0.0, 0.45, -0.02, 0.1], [0.1, 0.42, 0.0, -0.45]].forEach(function (t) {
      var spike = H.cone(0.055, 0.17, hair, t[0], t[1], t[2], 8);
      spike.rotation.z = t[3];
      spike.scale.set(1, 1, 0.7);
      rig.head.add(spike);
    });
    rig.head.add(H.sph(0.06, hairLight, -0.13, 0.34, 0.1, 1, 0.7, 0.8));

    /* ---- 額帶＋琥珀石（單耳耳釘） ---- */
    var band = H.torus(0.205, 0.03, darkBrown, 0, 0.3, 0.01);
    band.rotation.x = Math.PI / 2 - 0.22;
    rig.head.add(band);
    var bandTrim = H.torus(0.208, 0.012, gold, 0, 0.325, 0.015);
    bandTrim.rotation.x = Math.PI / 2 - 0.22;
    rig.head.add(bandTrim);
    var bandGem = H.gem(amber, 0.045);
    bandGem.position.set(0, 0.34, 0.2);
    rig.head.add(bandGem);
    rig.head.add(H.sph(0.022, gold, -0.205, 0.06, 0.02));
    var earGem = H.gem(amber, 0.026);
    earGem.position.set(-0.21, -0.02, 0.02);
    rig.head.add(earGem);

    /* ---- 鎧甲專屬件：胸甲、琥珀核心、腰帶 ---- */
    rig.torso.add(H.sph(0.21, steel, 0, 0.36, 0.06, 1.05, 1.15, 0.72));
    rig.torso.add(H.sph(0.19, steelDark, 0, 0.16, 0.05, 1.0, 0.85, 0.68));
    var chestTrim = H.torus(0.15, 0.018, gold, 0, 0.42, 0.16);
    chestTrim.rotation.x = 0.25;
    chestTrim.scale.set(1.15, 0.8, 1);
    rig.torso.add(chestTrim);
    var core = H.gem(amber, 0.065);
    core.position.set(0, 0.38, 0.22);
    rig.torso.add(core);
    [-1, 1].forEach(function (s) {
      var clasp = H.gem(gold, 0.04);
      clasp.position.set(0.17 * s, 0.52, 0.13);
      rig.torso.add(clasp);
      /* 腹甲分段線 */
      rig.torso.add(H.box(0.2, 0.018, 0.02, gold, 0, 0.24, 0.185));
    });
    var belt = H.torus(0.2, 0.05, darkBrown, 0, 0.06, 0);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.82, 1);
    rig.torso.add(belt);
    rig.torso.add(H.box(0.1, 0.075, 0.035, gold, 0, 0.06, 0.19));
    var buckleGem = H.gem(amber, 0.035);
    buckleGem.position.set(0, 0.06, 0.215);
    rig.torso.add(buckleGem);
    /* 腰側小包 */
    rig.hips.add(H.box(0.11, 0.13, 0.07, brown, -0.24, -0.08, 0.05));
    rig.hips.add(H.box(0.115, 0.045, 0.075, darkBrown, -0.24, -0.03, 0.05));

    /* ---- 大型肩甲：雙層甲片＋岩刺 ---- */
    [[rig.armL, -1], [rig.armR, 1]].forEach(function (pair) {
      var arm = pair[0], s = pair[1];
      arm.add(H.sph(0.15, steel, 0.03 * s, 0.05, 0, 1.15, 0.8, 1.1));
      arm.add(H.sph(0.13, steelDark, 0.05 * s, -0.05, 0, 1.1, 0.7, 1.05));
      var rim = H.torus(0.14, 0.018, gold, 0.05 * s, -0.1, 0);
      rim.rotation.x = Math.PI / 2;
      arm.add(rim);
      var shard = H.cone(0.05, 0.18, 0xb45309, 0.08 * s, 0.18, -0.03, 6);
      shard.rotation.z = -0.35 * s;
      arm.add(shard);
      var shard2 = H.cone(0.035, 0.12, gold, 0.02 * s, 0.17, 0.07, 6);
      shard2.rotation.z = -0.15 * s;
      arm.add(shard2);
    });

    /* ---- 前臂護腕＋護手 ---- */
    [rig.foreL, rig.foreR].forEach(function (fore) {
      fore.add(H.cyl(0.085, 0.075, 0.2, steelDark, 0, -0.13, 0, 12));
      var cuff = H.torus(0.082, 0.016, gold, 0, -0.22, 0);
      cuff.rotation.x = Math.PI / 2;
      fore.add(cuff);
      fore.add(H.sph(0.055, brown, 0, -0.29, 0.01, 1, 0.8, 1.1));
    });

    /* ---- 膝甲＋脛甲 ---- */
    [rig.shinL, rig.shinR].forEach(function (shin) {
      shin.add(H.sph(0.085, steel, 0, -0.02, 0.06, 1, 0.9, 0.7));
      var kneeGem = H.gem(amber, 0.03);
      kneeGem.position.set(0, -0.02, 0.13);
      shin.add(kneeGem);
      shin.add(H.cyl(0.075, 0.065, 0.24, steelDark, 0, -0.26, 0.02, 12));
      var shinTrim = H.torus(0.07, 0.014, gold, 0, -0.37, 0.02);
      shinTrim.rotation.x = Math.PI / 2;
      shin.add(shinTrim);
    });
  }, { height: 1.04, shoulder: 1.22, hip: 1.05 })
});
