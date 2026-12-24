/* 嵐音 Lanyin — 風・近戰連擊（人類角色，classic script）
   座標約定：角色面向 +z；髮型 helper 已內建 head-group 座標，直接 rig.head.add。
   H.piping 的 points 為父節點局部座標的 [x,y,z] 陣列。
   build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上）。 */
(function () {
  'use strict';

  registerCharacter({
    id: 'lanyin',
    name: '嵐音',
    elem: 'wind',
    role: '近戰連擊',
    icon: '🍃',
    accent: '#2f6fe4',
    accent2: '#ffd76a',
    desc: '在風之原野的鐘塔下長大的少女，總是循著風聲奔跑，替迷路的旅人指引方向。她把雙短劍舞得像兩片追逐的葉子，笑起來時，連衣角的星星髮飾都跟著輕輕搖晃。',
    affinityWeapon: '雙短劍',
    passive: { name: '風行步', text: '移動速度 +4%。' },
    scale: 0.96,
    skin: 0xffe3d0,
    skinShade: 0xf5c9ae,
    hair: { main: 0x141c33, dark: 0x0a1020, light: 0x3d8bff },
    eye: { dark: '#062a7a', mid: '#0f7bff', light: '#7fd4ff', glow: '#57b6ff' },
    browColor: 'rgba(24,32,58,.9)',
    outfit: {
      top: 0xf7f9ff, topDark: 0x22386e, trim: 0xffd76a, accent: 0x2f6fe4,
      chestColor: 0xffffff, chestShade: 0xdfe8fb, gem: 0xffd76a,
      skirtType: 'pleated', skirt: 0x1e3570, skirtDark: 0x12224e,
      sleeve: 'puff', sock: 0xffffff, sockStyle: 'ankle', sockTrim: 0x2f6fe4,
      shoe: 0x1c2a52, boot: 0x1c2a52, bootLen: 0.20,
      cape: 0x24479c, capeDark: 0x142a5e, capeLen: 0.72, capeW: 0.56
    },
    backdrop: { bg: 0xbfd9f2, sun: 0xfff2d8, hemi: 0xdceeff },

    build: Object.assign(function (H, rig) {
      var NAVY = 0x22386e, NAVY_D = 0x16264a, BLUE = 0x2f8bff, SKY = 0x8fd0ff;
      var WHITE = 0xffffff, GOLD = 0xffd76a, HAIR = 0x141c33, HAIR_D = 0x0a1020;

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

      /* ---------- 髮型：側分瀏海 + 藍色挑染 + 長後髮 + 側髮束 ---------- */
      if (H.hairCap) rig.head.add(H.hairCap(HAIR, HAIR_D));
      rig.head.add(H.bangs(HAIR, HAIR_D, 'side'));
      rig.head.add(H.sideLocks(HAIR, 0.38));
      var back = H.longBack(HAIR, HAIR_D, 0.55); /* 合照及肩髮 */
      rig.head.add(back);
      rig.addFlow(back, 0, 0.7);

      // 瀏海側一束藍色挑染（招牌識別）：短束貼額前 + 長束垂到肩
      put(rig.head, H.panel(0.24, 0.055, BLUE, SKY, 1.6), 0.115, 0.40, 0.185, 0.08, 0, 0.14);
      var streak = put(rig.head, H.panel(0.46, 0.045, BLUE, SKY, 1.8), 0.205, 0.34, 0.10, 0, -0.25, 0.05);
      rig.addFlow(streak, 0.6, 0.5);
      // 頭頂一小撮呆毛
      put(rig.head, H.panel(0.16, 0.035, HAIR, BLUE, 2.2), -0.03, 0.46, 0.02, -0.5, 0, -0.35);

      // 星星髮飾（左側）+ 小星耳環
      put(rig.head, H.star(0.06, GOLD), -0.17, 0.40, 0.15, 0, -0.35, 0.2);
      put(rig.head, H.gem(SKY, 0.028), -0.17, 0.40, 0.175);
      put(rig.head, H.star(0.03, GOLD), -0.215, 0.08, 0.02, 0, -Math.PI / 2, 0);
      put(rig.head, H.gem(BLUE, 0.026), 0.215, 0.09, 0.02);

      /* ---------- 上身：白襯衫 + 深藍背心洋裝 + 星星領結 ---------- */
      ring(rig.torso, 0.105, 0.032, WHITE, 0, 0.585, 0.01, 1, 0.85);
      put(rig.torso, H.bow(NAVY, BLUE, 0.95, GOLD), 0, 0.50, 0.17);
      // 背心前片兩側金邊（V 形鑲邊）與一排星形鈕扣
      rig.torso.add(H.piping([[-0.055, 0.56, 0.13], [-0.13, 0.38, 0.12], [-0.14, 0.16, 0.11]], 0.011, GOLD));
      rig.torso.add(H.piping([[0.055, 0.56, 0.13], [0.13, 0.38, 0.12], [0.14, 0.16, 0.11]], 0.011, GOLD));
      [0.42, 0.32, 0.22].forEach(function (y) {
        put(rig.torso, H.star(0.026, GOLD), 0, y, 0.145);
      });
      put(rig.torso, H.star(0.04, SKY), -0.095, 0.44, 0.13, 0, -0.3, 0);

      /* ---------- 短斗篷：肩部前片 + 星星斗篷扣與金鍊 ---------- */
      [-1, 1].forEach(function (s) {
        var flap = put(rig.torso, H.panel(0.44, 0.18, 0x24479c, NAVY_D, 1.4),
          s * 0.175, 0.58, 0.07, 0.12, s * -0.35, s * 0.10);
        rig.addFlow(flap, s > 0 ? 0.3 : 0.9, 0.35);
        put(rig.torso, H.star(0.038, GOLD), s * 0.155, 0.555, 0.15);
      });
      rig.torso.add(H.piping([[-0.155, 0.555, 0.15], [-0.07, 0.50, 0.175], [0, 0.49, 0.18],
        [0.07, 0.50, 0.175], [0.155, 0.555, 0.15]], 0.008, GOLD));

      /* ---------- 腰飾與百褶裙裙邊（裙襬 y≈-0.25、半徑≈0.37） ---------- */
      ring(rig.hips, 0.185, 0.028, NAVY_D, 0, 0.17, 0, 1, 0.88);
      put(rig.hips, H.star(0.045, GOLD), 0, 0.17, 0.185);
      put(rig.hips, H.gem(SKY, 0.03), 0, 0.17, 0.205);
      // 腰側小鈴鐺與緞帶垂飾
      put(rig.hips, H.sph(0.032, GOLD, 0, 0, 0), -0.20, 0.10, 0.05);
      var ribbon = put(rig.hips, H.panel(0.22, 0.05, BLUE, SKY, 1.6), -0.205, 0.12, 0.03, 0, 0.4, 0.08);
      rig.addFlow(ribbon, 1.2, 0.5);
      // 裙襬一圈小星星（前半圈最明顯）
      for (var i = 0; i < 9; i++) {
        var a = (i / 8 - 0.5) * Math.PI * 1.5;
        put(rig.hips, H.star(0.03, i % 2 ? SKY : GOLD),
          Math.sin(a) * 0.34, -0.20, Math.cos(a) * 0.315, 0, a, 0);
      }
      ring(rig.hips, 0.345, 0.012, GOLD, 0, -0.225, 0, 1, 0.92);

      /* ---------- 袖口、手腕、襪口、鞋飾 ---------- */
      [rig.foreL, rig.foreR].forEach(function (fore, idx) {
        ring(fore, 0.05, 0.018, WHITE, 0, -0.03, 0);
        ring(fore, 0.047, 0.01, BLUE, 0, -0.075, 0);
        if (idx === 0) put(fore, H.star(0.03, GOLD), -0.05, -0.05, 0.025, 0, -0.8, 0);
      });
      [rig.shinL, rig.shinR].forEach(function (shin) {
        ring(shin, 0.058, 0.015, BLUE, 0, -0.045, 0);
        put(shin, H.star(0.03, GOLD), 0, -0.045, 0.06);
        put(shin, H.bow(NAVY, BLUE, 0.55, SKY), 0, -0.42, 0.085);
      });
          /* 合照精修：髮尾藍挑染（雙側）、銀星髮飾垂珠、右腿腿環星吊飾 */
      [-1, 1].forEach(function (sd) {
        var tip = put(rig.head, H.panel(0.34, 0.06, BLUE, SKY, 1.8),
          sd * 0.19, 0.30, -0.06, 0, sd * 0.5, sd * 0.06);
        rig.addFlow(tip, sd > 0 ? 0.4 : 1.0, 0.5);
      });
      put(rig.head, H.star(0.045, 0xdfe9ff), -0.185, 0.34, 0.14, 0, -0.4, 0.15);
      put(rig.head, H.gemDrop(SKY, 0.022, GOLD, 0.06), -0.20, 0.30, 0.13);
      put(rig.legR, H.thighRing(0x5b4632, SKY, true), 0, -0.33, 0);
      put(rig.torso, H.star(0.05, GOLD), 0, 0.545, 0.165); /* 斗篷金星扣 */
    }, { height: 0.97, shoulder: 0.90, hip: 0.94 })
  });
})();
