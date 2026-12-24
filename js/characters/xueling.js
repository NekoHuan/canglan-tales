/* 雪鈴 Xueling — 冰・長槍突進（人類角色，classic script）
   座標約定：角色面向 +z；髮型 helper 已內建 head-group 座標，直接 rig.head.add。
   H.piping 的 points 為父節點局部座標的 [x,y,z] 陣列。
   build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上）。 */
(function () {
  'use strict';

  registerCharacter({
    id: 'xueling',
    name: '雪鈴',
    elem: 'ice',
    role: '長槍突進',
    icon: '❄️',
    accent: '#7fc7ea',
    accent2: '#ffffff',
    desc: '來自終年落雪的北境神社，槍尖所到之處，雪花會先一步為她開路。她說話輕聲細語，腰間的雪花鈴鐺卻總在戰鬥前清脆作響，像是冬天親自敲響的戰鼓。',
    affinityWeapon: '長槍',
    passive: { name: '雪鈴迴響', text: '能量回復 +10%。' },
    scale: 1.0,
    skin: 0xfff0e6,
    skinShade: 0xf6d3c2,
    browColor: 'rgba(120,140,170,.8)',
    hair: { main: 0xf2f5fb, dark: 0xc3d2e6, light: 0xffffff },
    eye: { dark: '#144a7a', mid: '#3fa9e0', light: '#c8f2ff', glow: '#9fe3ff' },
    outfit: {
      top: 0xeaf6ff, topDark: 0x7fb8dd, trim: 0xd7e6f2, accent: 0x5fb6e8,
      chestColor: 0xffffff, chestShade: 0xdcecf8, gem: 0x2f7bff, gemSize: 0.05,
      skirtType: 'long', skirt: 0xcfe9fa, skirtDark: 0x8fc3e6,
      sheerSkirt: 0xbfe6ff, sheerOpacity: 0.42,
      sleeve: 'sheer', sleeveColor: 0xdff2ff, sleeveDark: 0x9fd0ee,
      bareShoulder: true,
      sock: 0xf4faff, sockTrim: 0x5fb6e8, shoe: 0x7fa8c8,
      cape: 0xdff2ff, capeDark: 0x9fd0ee, capeLen: 0.85, capeSheer: 0.35
    },
    backdrop: { bg: 0xdceef8, sun: 0xffffff, hemi: 0xeaf6ff },

    build: Object.assign(function (H, rig) {
      var ICE = 0x5fb6e8, ICE_D = 0x2e6ea8, PALE = 0xd8f4ff, WHITE = 0xffffff;
      var SILVER = 0xd7e6f2, GOLD = 0xf2d492, HAIR = 0xf2f5fb, HAIR_D = 0xc3d2e6;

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
      // 雪花鈴鐺：冰藍雪花（star）+ 金鈴 + 小冰晶垂墜
      function snowBell(parent, x, y, z, s, ry) {
        put(parent, H.star(0.05 * s, ICE), x, y, z, 0, ry || 0, 0);
        put(parent, H.sph(0.032 * s, GOLD, 0, 0, 0), x, y - 0.055 * s, z + 0.01);
        put(parent, H.cone(0.02 * s, 0.07 * s, PALE, 0, 0, 0, 6), x, y - 0.115 * s, z, Math.PI, 0, 0);
      }

      /* ---------- 髮型：銀白長髮 + 雙丸子頭 + 雪花鈴髮飾 ---------- */
      if (H.hairCap) rig.head.add(H.hairCap(HAIR, HAIR_D));
      rig.head.add(H.bangs(HAIR, HAIR_D, 'straight'));
      rig.head.add(H.sideLocks(HAIR, 0.55));
      var back = H.longBack(HAIR, HAIR_D, 0.98);
      rig.head.add(back);
      rig.addFlow(back, 0.5, 0.7);
      [-1, 1].forEach(function (s) {
        rig.head.add(H.bun(HAIR, HAIR_D, s));
        ring(rig.head, 0.06, 0.013, ICE, s * 0.16, 0.40, -0.01);
        // 丸子旁垂下的冰藍緞帶
        var ribbon = put(rig.head, H.panel(0.3, 0.045, ICE, PALE, 1.6),
          s * 0.21, 0.42, 0.03, 0, s * -0.3, s * 0.08);
        rig.addFlow(ribbon, s > 0 ? 0.8 : 1.5, 0.5);
      });
      snowBell(rig.head, 0.19, 0.34, 0.13, 1.0, 0.5);
      [-1, 1].forEach(function (s) {
        put(rig.head, H.sph(0.026, GOLD, 0, 0, 0), s * 0.215, 0.06, 0.02);
        put(rig.head, H.cone(0.016, 0.055, PALE, 0, 0, 0, 6), s * 0.215, 0.005, 0.02, Math.PI, 0, 0);
      });

      /* ---------- 上身：毛絨領口 + 冰晶胸飾 ---------- */
      for (var i = 0; i < 10; i++) {
        var a = (i / 10) * Math.PI * 2;
        put(rig.torso, H.sph(0.045, WHITE, 0, 0, 0),
          Math.sin(a) * 0.125, 0.585 + Math.cos(a * 2) * 0.008, Math.cos(a) * 0.105);
      }
      put(rig.torso, H.star(0.045, PALE), 0, 0.46, 0.14);
      put(rig.torso, H.gem(ICE, 0.045), 0, 0.46, 0.155);
      // 胸前銀鍊與小鈴
      rig.torso.add(H.piping([[-0.11, 0.55, 0.11], [0, 0.44, 0.16], [0.11, 0.55, 0.11]], 0.007, SILVER));
      put(rig.torso, H.sph(0.028, GOLD, 0, 0, 0), 0, 0.425, 0.16);
      // 衣身冰藍鑲邊（兩道弧線）
      rig.torso.add(H.piping([[-0.13, 0.42, 0.095], [-0.145, 0.26, 0.10], [-0.14, 0.12, 0.095]], 0.01, ICE));
      rig.torso.add(H.piping([[0.13, 0.42, 0.095], [0.145, 0.26, 0.10], [0.14, 0.12, 0.095]], 0.01, ICE));

      /* ---------- 肩部披肩前片 ---------- */
      [-1, 1].forEach(function (s) {
        var capelet = put(rig.torso, H.panel(0.3, 0.19, 0xeaf4fc, 0xb9d2e8, 1.4),
          s * 0.175, 0.60, 0.05, 0.15, s * -0.4, s * 0.12);
        rig.addFlow(capelet, s > 0 ? 0.2 : 0.9, 0.3);
        put(rig.torso, H.star(0.032, ICE), s * 0.16, 0.565, 0.14);
      });

      /* ---------- 腰：冰藍腰封 + 背後大蝴蝶結長垂帶 + 腰鈴 ---------- */
      ring(rig.hips, 0.185, 0.035, ICE_D, 0, 0.175, 0, 1, 0.85);
      ring(rig.hips, 0.188, 0.011, SILVER, 0, 0.215, 0, 1, 0.85);
      snowBell(rig.hips, 0, 0.175, 0.185, 0.9, 0);
      var backBow = put(rig.hips, H.bow(WHITE, 0xb9d2e8, 1.7, ICE), 0, 0.18, -0.20, -0.1, Math.PI, 0);
      rig.addFlow(backBow, 0.4, 0.25);
      [-1, 1].forEach(function (s) {
        var sash = put(rig.hips, H.panel(0.55, 0.085, 0xeaf4fc, ICE, 1.1),
          s * 0.085, 0.14, -0.21, 0.08, Math.PI + s * 0.2, s * 0.1);
        rig.addFlow(sash, s > 0 ? 0.6 : 1.3, 0.55);
      });

      /* ---------- 長裙裙襬（y≈-0.61、半徑≈0.34）：冰晶墜飾一圈 + 雪花紋 ---------- */
      for (var j = 0; j < 12; j++) {
        var b = (j / 12) * Math.PI * 2;
        put(rig.hips, H.cone(0.03, 0.11, j % 2 ? PALE : ICE, 0, 0, 0, 6),
          Math.sin(b) * 0.335, -0.60, Math.cos(b) * 0.31, Math.PI, 0, 0);
        if (j % 2 === 0) {
          put(rig.hips, H.star(0.032, WHITE),
            Math.sin(b) * 0.29, -0.47, Math.cos(b) * 0.27, 0, b, 0);
        }
      }
      ring(rig.hips, 0.315, 0.013, WHITE, 0, -0.55, 0, 1, 0.92);

      /* ---------- 袖口毛邊、手腕鈴、襪口、鞋飾 ---------- */
      [rig.foreL, rig.foreR].forEach(function (fore, idx) {
        ring(fore, 0.056, 0.024, WHITE, 0, -0.03, 0);
        ring(fore, 0.05, 0.01, ICE, 0, -0.075, 0);
        if (idx === 0) put(fore, H.sph(0.028, GOLD, 0, 0, 0), -0.055, -0.06, 0.02);
      });
      [rig.shinL, rig.shinR].forEach(function (shin) {
        ring(shin, 0.058, 0.018, WHITE, 0, -0.045, 0);
        put(shin, H.star(0.03, ICE), 0, -0.045, 0.06);
        put(shin, H.gem(ICE, 0.032), 0, -0.42, 0.09);
      });
          /* 合照精修：雙丸子雪花鈴垂飾、藍寶石胸飾、裙面雪花紋、透紗前片 */
      [-1, 1].forEach(function (sd) {
        put(rig.head, H.snowflake(0xbfe6ff, 0.045), sd * 0.20, 0.40, 0.10, 0, sd * 0.5, 0);
        put(rig.head, H.gemDrop(0x5fb6e8, 0.024, SILVER, 0.10), sd * 0.215, 0.36, 0.09);
        put(rig.head, H.sph(0.028, GOLD, 0, 0, 0), sd * 0.215, 0.24, 0.09);
      });
      put(rig.torso, H.gem(0x2f7bff, 0.055), 0, 0.47, 0.16);
      var sheerFront = put(rig.hips, H.sheerPanel(0.80, 0.34, 0xeaf7ff, 0x9fd0ee, 0.40, 0.5),
        0, 0.10, 0.19, 0.05, 0, 0);
      rig.addFlow(sheerFront, 0.3, 0.35);
      [-0.16, 0, 0.16].forEach(function (fx, i) {
        put(rig.hips, H.snowflake(0xffffff, 0.04), fx, -0.38 - (i % 2) * 0.14,
          0.30 - Math.abs(fx) * 0.25, 0.15, fx * 1.6, 0);
      });
    }, { height: 1.03, shoulder: 0.88, hip: 0.94 })
  });
})();
