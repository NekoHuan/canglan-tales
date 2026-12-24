/* 《蒼嵐物語》js/characters/xingyao.js — 人類角色：星曜（光・聖職治癒）
   classic script；由 humanoid.js 提供的 registerCharacter / H / rig 介面註冊與建模。 */
registerCharacter({
  id: "xingyao",
  name: "星曜",
  elem: "light",
  role: "聖職治癒",
  icon: "✨",
  accent: "#fbbf24",
  accent2: "#fff7d6",
  desc: "星之神殿的年輕聖職者，祈禱時髮梢會亮起細碎星光。她相信每個人心裡都有一顆星，自己的工作就是陪它重新亮起來。",
  affinityWeapon: "mace",
  passive: { name: "星輝祈禱", text: "能量回復 +8%，治療效果 +5%。" },
  scale: 1.02,
  skin: 0xfff0e0,
  hair: { main: 0xf6c453, dark: 0xd9a441, light: 0xffe9a8 },
  eye: { dark: "#92400e", mid: "#f5b921", light: "#fff3c4", glow: "#fbbf24" },
  browColor: "rgba(160,110,40,.85)",
  outfit: {
    top: 0xfffdf4, topDark: 0xe8c96a, trim: 0xf2b84b, accent: 0xfbbf24,
    chestColor: 0xffffff, chestShade: 0xfff3cf,
    skirtType: "long", skirt: 0xfff6dd, skirtDark: 0xe8c96a,
    sheerSkirt: 0xfff3cf, sheerOpacity: 0.40,
    sleeve: "sheer", sleeveColor: 0xfffdf4, sleeveDark: 0xffe9a8,
    bareShoulder: true,
    sock: 0xfffdf4, sockTrim: 0xf2b84b, shoe: 0xd9a441,
    cape: 0xfff3cf, capeDark: 0xe8c96a, gem: 0xfbbf24, capeLen: 1.0,
    capeSheer: 0.38
  },
  backdrop: {},
  /* build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上，兩種讀法皆可） */
  build: Object.assign(function (H, rig) {
    var hair = 0xf6c453, hairDark = 0xd9a441, hairLight = 0xffe9a8;
    var white = 0xfffdf4, cream = 0xfff3cf, gold = 0xf2b84b, deepGold = 0xd9a441;

    /* ---- 髮型分層：姬式瀏海＋長臉側髮＋及腰金髮 ---- */
    if (H.hairCap) rig.head.add(H.hairCap(hair, hairDark));
    rig.head.add(H.bangs(hair, hairDark, "hime"));
    rig.head.add(H.sideLocks(hair, 0.62));
    var back = H.longBack(hair, hairDark, 1.02);
    rig.head.add(back);
    rig.addFlow(back, 1.6, 0.7);
    /* 髮尾星光挑染 */
    [-0.14, 0, 0.14].forEach(function (x, i) {
      rig.head.add(H.sph(0.07, hairLight, x, -0.52 - (i === 1 ? 0.1 : 0), -0.17, 0.85, 1.5, 0.7));
    });

    /* ---- 星星頭飾＋光環 ---- */
    var halo = H.halo(gold, 0.23); /* 合照星星光環頭飾 */
    halo.position.set(0, 0.54, -0.02);
    rig.head.add(halo); rig.addFlow(halo, 0.2, 0.15);
    [-1, 1].forEach(function (s) {
      var st = H.star(0.075, gold);
      st.position.set(0.19 * s, 0.34, 0.12);
      st.rotation.z = 0.3 * s;
      rig.head.add(st);
      var st2 = H.star(0.045, hairLight);
      st2.position.set(0.24 * s, 0.22, 0.1);
      st2.rotation.z = -0.4 * s;
      rig.head.add(st2);
      /* 星星耳墜 */
      var ear = H.star(0.04, gold);
      ear.position.set(0.21 * s, -0.04, 0.03);
      rig.head.add(ear);
      rig.head.add(H.sph(0.018, white, 0.21 * s, 0.05, 0.03));
    });
    var foreheadGem = H.gem(0xfbbf24, 0.04);
    foreheadGem.position.set(0, 0.36, 0.2);
    rig.head.add(foreheadGem);

    /* ---- 聖職服專屬件：金領、胸前星徽、腰鏈 ---- */
    var collar = H.torus(0.125, 0.03, gold, 0, 0.56, 0.01);
    collar.rotation.x = Math.PI / 2 - 0.15;
    rig.torso.add(collar);
    var chestStar = H.star(0.1, gold);
    chestStar.position.set(0, 0.42, 0.155);
    rig.torso.add(chestStar);
    var chestGem = H.gem(0xfff3cf, 0.045);
    chestGem.position.set(0, 0.42, 0.19);
    rig.torso.add(chestGem);
    /* 肩部小翼片 */
    [-1, 1].forEach(function (s) {
      for (var w = 0; w < 3; w++) {
        var feather = H.cone(0.045, 0.24 - w * 0.04, w === 1 ? cream : white,
          (0.24 + w * 0.035) * s, 0.52 - w * 0.045, -0.06, 8);
        feather.rotation.z = (-1.25 + w * 0.28) * s;
        feather.scale.set(1, 1, 0.35);
        rig.torso.add(feather);
      }
    });
    var waist = H.torus(0.18, 0.035, deepGold, 0, 0.1, 0);
    waist.rotation.x = Math.PI / 2;
    waist.scale.set(1, 0.82, 1);
    rig.torso.add(waist);
    for (var b = 0; b < 9; b++) {
      var ba = -1.1 + b * 0.275;
      rig.torso.add(H.sph(0.02, b % 2 ? gold : white,
        Math.sin(ba) * 0.185, 0.045 - Math.cos(ba * 1.6) * 0.02, Math.cos(ba) * 0.16));
    }
    var waistStar = H.star(0.06, gold);
    waistStar.position.set(0, 0.08, 0.2);
    rig.torso.add(waistStar);

    /* ---- 長裙前垂片＋裙襬星飾 ---- */
    var front = H.panel(0.78, 0.26, white, cream, 0.3);
    front.position.set(0, 0.04, 0.18);
    rig.hips.add(front);
    rig.addFlow(front, 0.2, 0.4);
    [-1, 1].forEach(function (s) {
      var side = H.panel(0.7, 0.22, cream, 0xe8c96a, 0.4);
      side.position.set(0.18 * s, 0.04, 0.05);
      side.rotation.y = 0.8 * s;
      rig.hips.add(side);
      rig.addFlow(side, s > 0 ? 1.0 : 1.9, 0.45);
    });
    for (var i = 0; i < 7; i++) {
      var a = -1.05 + i * 0.35;
      var hs = H.star(i % 2 ? 0.04 : 0.055, i % 2 ? hairLight : gold);
      hs.position.set(Math.sin(a) * 0.3, -0.66 + (i % 2) * 0.07, Math.cos(a) * 0.27);
      hs.rotation.y = a;
      rig.hips.add(hs);
    }
    var frontStar = H.star(0.07, gold);
    frontStar.position.set(0, -0.55, 0.3);
    rig.hips.add(frontStar);

    /* ---- 金手環（雙腕） ---- */
    [rig.foreL, rig.foreR].forEach(function (fore) {
      var cuff = H.torus(0.065, 0.02, gold, 0, -0.2, 0);
      cuff.rotation.x = Math.PI / 2;
      fore.add(cuff);
      var charm = H.star(0.04, gold);
      charm.position.set(0, -0.28, 0.05);
      fore.add(charm);
    });
      /* 合照精修：金色長捲髮雙側捲束、透紗披帛、白金禮服前垂星紋 */
    [-1, 1].forEach(function (sd) {
      var curl2 = H.curl(hair, hairDark, 0.66, sd);
      curl2.position.set(sd * 0.20, 0.28, 0.05);
      rig.head.add(curl2); rig.addFlow(curl2, sd > 0 ? 0.7 : 1.4, 0.45);
      var shawl = H.sheerPanel(0.72, 0.20, 0xfffdf4, 0xffe9a8, 0.42, 1.0);
      shawl.position.set(sd * 0.20, 0.50, -0.06);
      shawl.rotation.set(0.10, sd * -0.45, sd * 0.18);
      rig.torso.add(shawl); rig.addFlow(shawl, sd > 0 ? 0.3 : 1.0, 0.5);
    });
    var gownFront = H.sheerPanel(0.80, 0.32, 0xffffff, 0xffe9a8, 0.40, 0.5);
    gownFront.position.set(0, 0.10, 0.20); gownFront.rotation.x = 0.05;
    rig.hips.add(gownFront); rig.addFlow(gownFront, 0.5, 0.35);
    [-0.10, 0.10].forEach(function (fx) {
      var gs = H.star(0.045, gold);
      gs.position.set(fx, -0.42, 0.30); gs.rotation.y = fx * 2;
      rig.hips.add(gs);
    });
  }, { height: 1.03, shoulder: 0.87, hip: 0.96 })
});
