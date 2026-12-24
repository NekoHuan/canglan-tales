/* 雷音 Leiyin — 雷・居合瞬身（人類角色，classic script）
   座標約定：角色面向 +z；髮型 helper 已內建 head-group 座標，直接 rig.head.add。
   H.piping 的 points 為父節點局部座標的 [x,y,z] 陣列。
   build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上）。 */
(function () {
  'use strict';

  registerCharacter({
    id: 'leiyin',
    name: '雷音',
    elem: 'thunder',
    role: '居合瞬身',
    icon: '⚡',
    accent: '#9b5cff',
    accent2: '#ffd23d',
    desc: '總是戴著耳機在屋頂上聽雷聲的少女，拔刀與收刀之間只隔一道紫色電光。她話不多、笑起來卻很帥氣，敵人往往只聽見耳機漏出的節拍，就已經輸了。',
    affinityWeapon: '太刀',
    passive: { name: '雷光瞬步', text: '暴擊率 +3%，移動速度 +2%。' },
    scale: 1.01,
    skin: 0xffdfc8,
    skinShade: 0xf3c4a4,
    browColor: 'rgba(50,35,80,.9)',
    hair: { main: 0x2a1a44, dark: 0x150e28, light: 0xa855f7 },
    eye: { dark: '#3b0a6e', mid: '#9333ea', light: '#e9d5ff', glow: '#c084fc' },
    outfit: {
      top: 0x4c1d95, topDark: 0x171126, trim: 0xa855f7, accent: 0xa855f7,
      chestColor: 0xf5f3ff, chestShade: 0xd9d2f0, gem: 0xa855f7,
      skirtType: 'pants', skirt: 0x14101e, skirtDark: 0x0c0a14,
      pantsSash: false, backBow: false, beltGem: false,
      sleeve: 'jacket', sock: 0x1c1628, shoe: 0x171126,
      boot: 0x1c1428, bootLen: 0.18,
      cape: 0x2e2440, capeDark: 0x171126, capeLen: 0
    },
    backdrop: { bg: 0x2c2440, sun: 0xcdb4ff, hemi: 0x8f7fc0 },

    build: Object.assign(function (H, rig) {
      var PURPLE = 0xa855f7, PURPLE_D = 0x4c1d95, LILAC = 0xe9d5ff, YELLOW = 0xc084fc;
      var BLACK = 0x14101e, JACKET = 0x4c1d95, SILVER = 0xd8d2e8;
      var HAIR = 0x2a1a44, HAIR_D = 0x150e28;

      function put(parent, obj, x, y, z, rx, ry, rz) {
        obj.position.set(x || 0, y || 0, z || 0);
        obj.rotation.set(rx || 0, ry || 0, rz || 0);
        parent.add(obj);
        return obj;
      }
      function ring(parent, r, tube, color, x, y, z, sx, sz) {
        var o = put(parent, H.torus(r, tube, color, 0, 0, 0), x, y, z, Math.PI / 2, 0, 0);
        o.scale.set(sx || 1, sz || 1, 1);
        return o;
      }

      /* ---------- 髮型：凌亂瀏海 + 短後髮 + 高馬尾 + 紫挑染 ---------- */
      if (H.hairCap) rig.head.add(H.hairCap(HAIR, HAIR_D));
      rig.head.add(H.bangs(HAIR, HAIR_D, 'messy'));
      rig.head.add(H.shortBack(HAIR, HAIR_D));
      rig.head.add(H.sideLocks(HAIR, 0.28));
      var pony = H.ponytail(HAIR, HAIR_D, 0.88); /* 合照高馬尾及腰 */
      rig.head.add(pony);
      rig.addFlow(pony, 0.3, 0.85);
      // 馬尾根部的閃電髮圈
      ring(rig.head, 0.065, 0.02, PURPLE, 0, 0.47, -0.10);
      put(rig.head, H.star(0.04, YELLOW), 0.06, 0.49, -0.09, 0, 0.6, 0.3);
      // 紫色挑染：瀏海一束 + 馬尾側一束
      put(rig.head, H.panel(0.26, 0.05, PURPLE, LILAC, 1.6), -0.10, 0.40, 0.185, 0.08, 0, -0.18);
      var streak = put(rig.head, H.panel(0.42, 0.04, PURPLE, LILAC, 1.8), 0.07, 0.44, -0.20, 0.25, 0.3, 0.1);
      rig.addFlow(streak, 0.9, 0.6);

      /* ---------- 耳機髮飾（招牌剪影） ---------- */
      // 頭帶：XY 平面的環，下半弧藏在頭內
      put(rig.head, H.torus(0.255, 0.024, PURPLE_D, 0, 0, 0), 0, 0.225, -0.01, 0, 0, 0);
      put(rig.head, H.torus(0.255, 0.01, PURPLE, 0, 0, 0), 0, 0.23, 0.015, 0, 0, 0);
      [-1, 1].forEach(function (s) {
        // 耳罩本體（圓柱軸轉向 x）+ 發光環 + 閃電標誌
        put(rig.head, H.cyl(0.085, 0.085, 0.055, SILVER, 0, 0, 0, 20),
          s * 0.23, 0.20, 0, 0, 0, Math.PI / 2);
        put(rig.head, H.torus(0.062, 0.013, PURPLE, 0, 0, 0),
          s * 0.262, 0.20, 0, 0, Math.PI / 2, 0);
        put(rig.head, H.bolt(0.045, PURPLE), s * 0.268, 0.20, 0, 0, s * Math.PI / 2, 0);
      });
      // 右側麥克風桿（伸到嘴邊）與左耳單邊耳墜鍊
      rig.head.add(H.piping([[0.24, 0.14, 0.05], [0.20, 0.05, 0.14], [0.10, 0.02, 0.20]], 0.011, BLACK));
      put(rig.head, H.sph(0.024, PURPLE, 0, 0, 0), 0.09, 0.02, 0.205);
      put(rig.head, H.gem(PURPLE, 0.024), -0.215, 0.10, 0.03);
      put(rig.head, H.star(0.03, YELLOW), -0.22, 0.02, 0.03, 0, -Math.PI / 2, 0);

      /* ---------- 上身：紫黑短外套（不對稱下襬） ---------- */
      ring(rig.torso, 0.10, 0.03, BLACK, 0, 0.60, 0.01, 1, 0.85);
      put(rig.torso, H.star(0.034, YELLOW), 0, 0.575, 0.15);
      // 斜拉鍊（紫色鑲邊）+ 胸口閃電徽
      rig.torso.add(H.piping([[-0.07, 0.57, 0.125], [0.0, 0.40, 0.145], [0.07, 0.20, 0.13]], 0.012, PURPLE));
      rig.torso.add(H.piping([[-0.045, 0.57, 0.13], [0.025, 0.40, 0.15], [0.095, 0.20, 0.135]], 0.007, SILVER));
      put(rig.torso, H.bolt(0.065, LILAC), -0.10, 0.47, 0.13, 0, -0.35, 0.15);
      // 肩甲：扁球 + 紫色尖刺（armor 袖的肩部強化）
      [-1, 1].forEach(function (s) {
        var pad = put(rig.torso, H.sph(0.085, JACKET, 0, 0, 0, 1.15, 0.62, 1.05), s * 0.22, 0.52, 0);
        pad.rotation.z = s * -0.25;
        put(rig.torso, H.bolt(0.04, LILAC), s * 0.27, 0.54, 0.05, 0, s * 0.7, 0.2);
        put(rig.torso, H.torus(0.085, 0.012, PURPLE, 0, 0, 0), s * 0.25, 0.50, 0, Math.PI / 2.4, 0, s * 0.3);
      });
      // 外套右側較長的不對稱下襬（單側垂片，剪影識別）
      var hem = put(rig.hips, H.panel(0.42, 0.16, JACKET, PURPLE_D, 1.2), 0.17, 0.16, 0.02, 0.05, -0.5, 0.06);
      rig.addFlow(hem, 0.5, 0.45);
      put(rig.hips, H.bolt(0.05, LILAC), 0.21, -0.20, 0.075, 0, 0.5, 0.1);

      /* ---------- 腰：斜繫腰帶 + 鏈條 + 腿包 ---------- */
      var belt = ring(rig.hips, 0.185, 0.026, BLACK, 0, 0.175, 0, 1, 0.85);
      belt.rotation.z = 0.10;
      put(rig.hips, H.box(0.07, 0.055, 0.025, SILVER, 0, 0, 0), 0.02, 0.165, 0.165, 0, 0, 0.1);
      put(rig.hips, H.gem(PURPLE, 0.028), 0.02, 0.165, 0.19);
      // 左胯垂鏈（兩段弧）
      rig.hips.add(H.piping([[-0.16, 0.16, 0.07], [-0.21, 0.02, 0.10], [-0.14, -0.08, 0.09]], 0.008, SILVER));
      rig.hips.add(H.piping([[-0.16, 0.16, 0.07], [-0.24, 0.04, 0.06], [-0.17, -0.05, 0.05]], 0.008, PURPLE));
      // 右大腿工具包
      ring(rig.legR, 0.078, 0.015, PURPLE_D, 0, -0.24, 0);
      put(rig.legR, H.box(0.10, 0.13, 0.06, JACKET, 0, 0, 0), 0.085, -0.30, 0.02, 0, 0.3, 0);
      put(rig.legR, H.star(0.03, YELLOW), 0.125, -0.27, 0.055, 0, 0.9, 0);

      /* ---------- 袖口、手套、護膝、靴飾 ---------- */
      [rig.foreL, rig.foreR].forEach(function (fore, idx) {
        ring(fore, 0.052, 0.022, BLACK, 0, -0.03, 0);
        ring(fore, 0.049, 0.011, PURPLE, 0, -0.075, 0);
        if (idx === 1) put(fore, H.star(0.032, YELLOW), 0.05, -0.05, 0.025, 0, 0.9, 0);
      });
      [rig.shinL, rig.shinR].forEach(function (shin, idx) {
        // 護膝（扁球）+ 靴口紫邊 + 鞋面閃電
        put(shin, H.sph(0.075, JACKET, 0, 0, 0, 1, 1.1, 0.55), 0, -0.06, 0.055);
        put(shin, H.star(0.034, idx === 0 ? PURPLE : YELLOW), 0, -0.06, 0.105);
        ring(shin, 0.062, 0.016, PURPLE, 0, -0.30, 0);
        put(shin, H.box(0.10, 0.025, 0.02, BLACK, 0, 0, 0), 0, -0.38, 0.075, 0, 0, 0.35);
      });
          /* 合照精修：馬尾紫挑染、褲腳紫綁帶、外套閃電紋、白內搭領口 */
      var ponyStreak = put(rig.head, H.panel(0.72, 0.07, PURPLE, LILAC, 1.2),
        -0.06, 0.46, -0.20, 0.18, 0.25, -0.06);
      rig.addFlow(ponyStreak, 1.1, 0.6);
      [rig.shinL, rig.shinR].forEach(function (shin) {
        put(shin, H.bindings(PURPLE, 0.056, 3), 0, -0.22, 0);
      });
      put(rig.legL, H.bindings(PURPLE_D, 0.066, 2), 0, -0.34, 0);
      [-1, 1].forEach(function (sd) {
        put(rig.torso, H.bolt(0.045, PURPLE), sd * 0.135, 0.30, 0.125, 0, sd * 0.4, 0.1);
      });
    }, { height: 1.04, shoulder: 0.94, hip: 0.92 })
  });
})();
