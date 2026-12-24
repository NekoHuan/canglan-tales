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
  scale: 1.03,
  skin: 0xf6cfa8,
  browColor: "rgba(74,47,29,.95)",
  hair: { main: 0x3a2618, dark: 0x211408, light: 0x6b4a2f },
  eye: { dark: "#713f12", mid: "#d97706", light: "#fcd34d", glow: "#f59e0b" },
  outfit: {
    top: 0x6b4423, topDark: 0x3d2812, trim: 0xf2b84b, accent: 0xd97706,
    chestColor: 0x2a2018, chestShade: 0x1c150f,
    skirtType: "pants", skirt: 0x1a1611, skirtDark: 0x100d0a,
    pantsSash: false, backBow: false, beltGem: false,
    sleeve: "coat", sock: 0x453019, shoe: 0x4a2f18,
    boot: 0x4a2f18, bootLen: 0.30,
    cape: 0x6b4423, capeDark: 0x3d2812, gem: 0xf59e0b, gemSize: 0.06,
    capeLen: 0
  },
  backdrop: {},
  /* build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上，兩種讀法皆可） */
  build: Object.assign(function (H, rig) {
    var hair = 0x3a2618, hairDark = 0x211408, hairLight = 0x6b4a2f;
    var brown = 0x6b4423, darkBrown = 0x3d2812, gold = 0xf2b84b;
    var steel = 0x8a6a42, steelDark = 0x4a3420, amber = 0xf59e0b; /* 鎧甲紋改棕金 */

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
    /* 合照無額帶：只留一枚金髮夾 */
    var hairClip = H.box(0.07, 0.018, 0.02, gold, -0.15, 0.38, 0.13);
    hairClip.rotation.z = 0.4; rig.head.add(hairClip);
    rig.head.add(H.sph(0.022, gold, -0.205, 0.06, 0.02));
    var earGem = H.gem(amber, 0.026);
    earGem.position.set(-0.21, -0.02, 0.02);
    rig.head.add(earGem);

    /* ---- 鎧甲專屬件：胸甲、琥珀核心、腰帶 ---- */
    rig.torso.add(H.sph(0.19, steel, 0, 0.36, 0.05, 1.0, 1.15, 0.62));
    rig.torso.add(H.sph(0.17, steelDark, 0, 0.16, 0.04, 0.95, 0.85, 0.60));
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
      arm.add(H.sph(0.115, steel, 0.03 * s, 0.05, 0, 1.15, 0.8, 1.1));
      arm.add(H.sph(0.10, steelDark, 0.05 * s, -0.05, 0, 1.1, 0.7, 1.05));
      var rim = H.torus(0.11, 0.015, gold, 0.05 * s, -0.1, 0);
      rim.rotation.x = Math.PI / 2;
      arm.add(rim);
      var shoulderArc = H.arc(0.10, 0.012, gold, 3.6, 0.04 * s, 0.10, 0.02);
      shoulderArc.rotation.set(0.4, s * 0.5, s * 0.6);
      arm.add(shoulderArc);
    });

    /* ---- 前臂護腕＋護手 ---- */
    [rig.foreL, rig.foreR].forEach(function (fore) {
      fore.add(H.cyl(0.068, 0.060, 0.2, steelDark, 0, -0.13, 0, 12));
      var cuff = H.torus(0.066, 0.014, gold, 0, -0.22, 0);
      cuff.rotation.x = Math.PI / 2;
      fore.add(cuff);
      fore.add(H.sph(0.055, brown, 0, -0.29, 0.01, 1, 0.8, 1.1));
    });

    /* ---- 膝甲＋脛甲 ---- */
    [rig.shinL, rig.shinR].forEach(function (shin) {
      shin.add(H.sph(0.068, steel, 0, -0.02, 0.05, 1, 0.9, 0.7));
      var kneeGem = H.gem(amber, 0.03);
      kneeGem.position.set(0, -0.02, 0.13);
      shin.add(kneeGem);
      shin.add(H.cyl(0.062, 0.055, 0.24, steelDark, 0, -0.26, 0.02, 12));
      var shinTrim = H.torus(0.058, 0.012, gold, 0, -0.37, 0.02);
      shinTrim.rotation.x = Math.PI / 2;
      shin.add(shinTrim);
    });
      /* 合照精修：棕金長外套雙尾＋鎧甲紋金線＋胸前琥珀菱形寶石 */
    [-1, 1].forEach(function (sd) {
      var coatTail = H.panel(0.78, 0.20, brown, darkBrown, 0.9);
      coatTail.position.set(sd * 0.13, 0.14, -0.16);
      coatTail.rotation.set(0.08, sd * 0.30, sd * 0.05);
      rig.hips.add(coatTail); rig.addFlow(coatTail, sd > 0 ? 0.5 : 1.2, 0.55);
      var coatTrim = H.panel(0.80, 0.215, gold, gold, 0.9);
      coatTrim.position.set(sd * 0.13, 0.135, -0.175);
      coatTrim.rotation.copy(coatTail.rotation);
      rig.hips.add(coatTrim);
      rig.torso.add(H.piping([[sd * 0.05, 0.56, 0.13], [sd * 0.14, 0.40, 0.12],
        [sd * 0.15, 0.18, 0.11]], 0.009, gold));
    });
    var amberCore = H.gem(amber, 0.062);
    amberCore.position.set(0, 0.40, 0.20); amberCore.scale.set(0.85, 1.35, 0.7);
    rig.torso.add(amberCore);
  }, { height: 1.04, shoulder: 1.08, hip: 0.98 })
});
