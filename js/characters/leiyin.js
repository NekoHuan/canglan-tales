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
    hair: { main: 0x241a33, dark: 0x120d1e, light: 0x9b5cff },
    eye: { dark: '#2c1060', mid: '#7b3fe8', light: '#d0a8ff', glow: '#b07bff' },
    outfit: {
      top: 0x2e2440, topDark: 0x171126, trim: 0x9b5cff, accent: 0xffd23d,
      chestColor: 0x1c1628, chestShade: 0x2e2440, gem: 0xffd23d,
      skirtType: 'pants', skirt: 0x241c33, skirtDark: 0x140f20,
      sleeve: 'armor', sock: 0x1c1628, shoe: 0x2e2440,
      cape: 0x2e2440, capeDark: 0x171126, capeLen: 0
    },
    backdrop: { bg: 0x2c2440, sun: 0xcdb4ff, hemi: 0x8f7fc0 },

    build: Object.assign(function (H, rig) {
      var PURPLE = 0x9b5cff, PURPLE_D = 0x4a2a8a, LILAC = 0xd0a8ff, YELLOW = 0xffd23d;
      var BLACK = 0x171126, JACKET = 0x2e2440, SILVER = 0xc9c2d9;
      var HAIR = 0x241a33, HAIR_D = 0x120d1e;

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
      var pony = H.ponytail(HAIR, HAIR_D, 0.58);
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
        put(rig.head, H.cyl(0.085, 0.085, 0.055, JACKET, 0, 0, 0, 20),
          s * 0.23, 0.20, 0, 0, 0, Math.PI / 2);
        put(rig.head, H.torus(0.062, 0.013, PURPLE, 0, 0, 0),
          s * 0.262, 0.20, 0, 0, Math.PI / 2, 0);
        put(rig.head, H.star(0.038, YELLOW), s * 0.268, 0.20, 0, 0, s * Math.PI / 2, 0);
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
      put(rig.torso, H.star(0.05, YELLOW), -0.10, 0.47, 0.13, 0, -0.35, 0.2);
      // 肩甲：扁球 + 紫色尖刺（armor 袖的肩部強化）
      [-1, 1].forEach(function (s) {
        var pad = put(rig.torso, H.sph(0.105, JACKET, 0, 0, 0, 1.15, 0.62, 1.05), s * 0.235, 0.52, 0);
        pad.rotation.z = s * -0.25;
        put(rig.torso, H.cone(0.032, 0.13, PURPLE, 0, 0, 0, 8), s * 0.30, 0.58, -0.02, 0, 0, s * -0.7);
        put(rig.torso, H.torus(0.085, 0.012, PURPLE, 0, 0, 0), s * 0.25, 0.50, 0, Math.PI / 2.4, 0, s * 0.3);
      });
      // 外套右側較長的不對稱下襬（單側垂片，剪影識別）
      var hem = put(rig.hips, H.panel(0.42, 0.16, JACKET, PURPLE_D, 1.2), 0.17, 0.16, 0.02, 0.05, -0.5, 0.06);
      rig.addFlow(hem, 0.5, 0.45);
      put(rig.hips, H.star(0.036, YELLOW), 0.21, -0.20, 0.075, 0, 0.5, 0);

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
    }, { height: 1.04, shoulder: 1.02, hip: 0.94 })
  });
})();
