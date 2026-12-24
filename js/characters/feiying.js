/* 緋櫻 Feiying — 火・爆發劍士（人類角色，classic script）
   座標約定：角色面向 +z；髮型 helper 已內建 head-group 座標，直接 rig.head.add。
   H.piping 的 points 為父節點局部座標的 [x,y,z] 陣列。
   build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上）。 */
(function () {
  'use strict';

  registerCharacter({
    id: 'feiying',
    name: '緋櫻',
    elem: 'fire',
    role: '爆發劍士',
    icon: '🔥',
    accent: '#e0453a',
    accent2: '#ffb7c5',
    desc: '出身櫻林邊的劍道世家，拔刀的瞬間快得只剩一抹緋紅與散落的花瓣。她性子直率好勝，輸了就纏著對方再戰一場，直到夕陽把雙馬尾染成火焰的顏色。',
    affinityWeapon: '太刀',
    passive: { name: '櫻火心眼', text: '暴擊率 +4%。' },
    scale: 0.98,
    skin: 0xffdfc8,
    skinShade: 0xf3c4a4,
    hair: { main: 0xe02b2b, dark: 0x8f1220, light: 0xff6b5e },
    eye: { dark: '#6b0f1e', mid: '#e83a4a', light: '#ffb3c0', glow: '#ff5e6e' },
    browColor: 'rgba(120,30,35,.9)',
    outfit: {
      top: 0xc22430, topDark: 0x1c1216, trim: 0xffd76a, accent: 0xe0453a,
      chestColor: 0xfff6ee, chestShade: 0xf3d9d2, gem: 0xd92323, gemSize: 0.05,
      skirtType: 'short', skirt: 0x8e1f2a, skirtDark: 0x2a1418,
      sleeve: 'wide', sleeveDark: 0x1c1216,
      sock: 0x1a1216, sockTrim: 0xc22430, shoe: 0x3a1418,
      boot: 0x2a1216, bootLen: 0.22,
      cape: 0x8e2430, capeDark: 0x2a1a22, capeLen: 0
    },
    backdrop: { bg: 0xf6d9d2, sun: 0xffe3c2, hemi: 0xffe8dd },

    build: Object.assign(function (H, rig) {
      var RED = 0xc22e3a, RED_D = 0x6e1f28, BLACK = 0x2a1a22, PINK = 0xffb7c5;
      var SAKURA = 0xff8fab, WHITE = 0xfff6ee, GOLD = 0xffd76a;
      var HAIR = 0xe02b2b, HAIR_D = 0x8f1220;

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
      // 一朵櫻花：五片扁瓣 + 金色花心（以微小球體為 group 承載子件）
      function sakura(parent, size, x, y, z, rx, ry, rz) {
        var g = put(parent, H.sph(0.001, PINK, 0, 0, 0), x, y, z, rx, ry, rz);
        for (var i = 0; i < 5; i++) {
          var a = (i / 5) * Math.PI * 2;
          g.add(H.sph(size, SAKURA, Math.cos(a) * size * 1.15, Math.sin(a) * size * 1.15, 0, 1, 1, 0.35));
        }
        g.add(H.sph(size * 0.55, GOLD, 0, 0, size * 0.4));
        return g;
      }

      /* ---------- 髮型：姬式瀏海 + 深棕紅雙馬尾 ---------- */
      if (H.hairCap) rig.head.add(H.hairCap(HAIR, HAIR_D));
      rig.head.add(H.bangs(HAIR, HAIR_D, 'hime'));
      rig.head.add(H.sideLocks(HAIR, 0.42));
      [-1, 1].forEach(function (s) {
        var tail = H.twinTail(HAIR, HAIR_D, s, 0.80);
        rig.head.add(tail);
        rig.addFlow(tail, s > 0 ? 0.4 : 1.1, 0.8);
        // 馬尾根部的緋紅髮圈與小櫻花
        put(rig.head, H.torus(0.055, 0.02, RED, 0, 0, 0), s * 0.205, 0.40, -0.02, 0.3, s * 0.5, s * 0.4);
        sakura(rig.head, 0.032, s * 0.23, 0.45, 0.06, 0, s * 0.6, s * 0.3);
      });
      // 櫻花髮簪（右側斜插）：金簪 + 大櫻花 + 垂珠
      put(rig.head, H.cyl(0.008, 0.008, 0.3, GOLD, 0, 0, 0, 8), 0.20, 0.46, 0.02, 0, 0, 1.15);
      sakura(rig.head, 0.05, 0.27, 0.52, 0.05, 0.1, 0.7, 0.2);
      put(rig.head, H.gem(RED, 0.026), 0.30, 0.40, 0.07);
      put(rig.head, H.gem(PINK, 0.02), 0.31, 0.34, 0.07);
      [-1, 1].forEach(function (s) {
        put(rig.head, H.gem(RED, 0.028), s * 0.215, 0.07, 0.02);
      });

      /* ---------- 上身：和風交領 + 黑色頸圈 ---------- */
      ring(rig.torso, 0.095, 0.018, BLACK, 0, 0.60, 0.01, 1, 0.85);
      sakura(rig.torso, 0.03, 0, 0.565, 0.15);
      // 交領白邊（左右斜交）與緋紅鑲邊
      rig.torso.add(H.piping([[-0.085, 0.60, 0.115], [0.01, 0.47, 0.155], [0.10, 0.36, 0.13]], 0.02, WHITE));
      rig.torso.add(H.piping([[0.085, 0.60, 0.12], [-0.01, 0.47, 0.16], [-0.10, 0.36, 0.135]], 0.02, WHITE));
      rig.torso.add(H.piping([[-0.085, 0.585, 0.125], [0.01, 0.455, 0.165], [0.10, 0.345, 0.14]], 0.009, RED));
      sakura(rig.torso, 0.042, -0.09, 0.40, 0.145, 0, -0.35, 0);
      put(rig.torso, H.cone(0.028, 0.1, GOLD, 0, 0, 0, 10), 0.02, 0.37, 0.155, Math.PI, 0, 0);

      /* ---------- 腰：寬腰封（obi）+ 背後大蝴蝶結 + 垂帶 ---------- */
      var obi = put(rig.hips, H.cyl(0.195, 0.205, 0.17, BLACK, 0, 0, 0, 20), 0, 0.14, 0);
      obi.scale.set(1, 1, 0.82);
      ring(rig.hips, 0.198, 0.014, GOLD, 0, 0.22, 0, 1, 0.82);
      ring(rig.hips, 0.208, 0.014, RED, 0, 0.06, 0, 1, 0.82);
      sakura(rig.hips, 0.04, 0, 0.14, 0.175);
      var obiBow = put(rig.hips, H.bow(RED, RED_D, 1.9, GOLD), 0, 0.16, -0.21, -0.15, Math.PI, 0);
      rig.addFlow(obiBow, 0.2, 0.25);
      [-1, 1].forEach(function (s) {
        var tailRibbon = put(rig.hips, H.panel(0.4, 0.09, RED, RED_D, 1.2),
          s * 0.09, 0.12, -0.22, 0.1, Math.PI + s * 0.25, s * 0.12);
        rig.addFlow(tailRibbon, s > 0 ? 0.7 : 1.4, 0.55);
      });

      /* ---------- 和風短裙裙襬（y≈-0.13、半徑≈0.38）：緋邊 + 散落櫻瓣 ---------- */
      ring(rig.hips, 0.38, 0.016, RED, 0, -0.135, 0, 1, 0.92);
      for (var i = 0; i < 10; i++) {
        var a = (i / 10) * Math.PI * 2 + 0.3;
        var py = -0.01 - (i % 3) * 0.04;
        var pr = 0.27 + (0.15 - py) * 0.35;
        put(rig.hips, H.sph(0.026, i % 2 ? PINK : SAKURA, 0, 0, 0, 1, 1.3, 0.35),
          Math.sin(a) * pr, py, Math.cos(a) * pr * 0.92, 0.3, a, 0.4);
      }

      /* ---------- 寬袖袖口、腿環、鞋帶 ---------- */
      [rig.foreL, rig.foreR].forEach(function (fore, idx) {
        ring(fore, 0.055, 0.02, BLACK, 0, -0.02, 0);
        ring(fore, 0.052, 0.01, GOLD, 0, -0.06, 0);
        if (idx === 1) sakura(fore, 0.036, 0.055, -0.03, 0.03, 0, 1.0, 0);
      });
      // 左大腿緋紅腿環 + 鈴鐺
      ring(rig.legL, 0.068, 0.016, RED, 0, -0.17, 0);
      put(rig.legL, H.sph(0.03, GOLD, 0, 0, 0), 0, -0.17, 0.075);
      [rig.shinL, rig.shinR].forEach(function (shin) {
        ring(shin, 0.058, 0.014, RED, 0, -0.04, 0);
        put(shin, H.box(0.09, 0.022, 0.02, RED_D, 0, 0, 0), 0, -0.40, 0.075, 0, 0, 0.5);
        put(shin, H.box(0.09, 0.022, 0.02, RED_D, 0, 0, 0), 0, -0.40, 0.078, 0, 0, -0.5);
        sakura(shin, 0.026, 0, -0.40, 0.095);
      });
          /* 合照精修：腰間紅寶石金飾＋雙流蘇、和風前垂片、大櫻花髮飾 */
      ring(rig.hips, 0.075, 0.013, GOLD, 0, 0.14, 0.185);
      put(rig.hips, H.gem(0xd92323, 0.052), 0, 0.14, 0.20);
      [-1, 1].forEach(function (sd) {
        var tas = put(rig.hips, H.tassel(0xc22430, GOLD, 0.17),
          sd * 0.055, 0.10, 0.185);
        rig.addFlow(tas, sd > 0 ? 0.5 : 1.2, 0.6);
        var front = put(rig.hips, H.panel(0.46, 0.15, RED, BLACK, 1.1),
          sd * 0.13, 0.02, 0.14, 0.06, sd * -0.35, sd * 0.08);
        rig.addFlow(front, sd > 0 ? 0.8 : 1.5, 0.5);
      });
      put(rig.head, H.flower(0xffb7c5, GOLD, 0.045), -0.20, 0.44, 0.10, 0, -0.5, 0.2);
      put(rig.head, H.gemDrop(0xff8fab, 0.02, GOLD, 0.07), -0.23, 0.40, 0.09);
    }, { height: 0.99, shoulder: 0.92, hip: 0.98 })
  });
})();
