/* 《蒼嵐物語》js/characters/chaoge.js — 人類角色：潮歌（水・治癒輔助）
   classic script；由 humanoid.js 提供的 registerCharacter / H / rig 介面註冊與建模。 */
registerCharacter({
  id: "chaoge",
  name: "潮歌",
  elem: "water",
  role: "治癒輔助",
  icon: "💧",
  accent: "#38bdf8",
  accent2: "#2dd4bf",
  desc: "星湖湖畔的歌姬，歌聲能引動潮汐、撫平傷口。她總說湖水記得每一位旅人的名字，所以從不讓任何人在她的歌聲裡倒下。",
  affinityWeapon: "orb",
  passive: { name: "潮汐歌謠", text: "治療效果 +10%。" },
  scale: 1.0,
  skin: 0xffe3d0,
  hair: { main: 0x5fc3ec, dark: 0x2b8fd6, light: 0xbdeaff },
  eye: { dark: "#075985", mid: "#1e9be0", light: "#bae6fd", glow: "#38bdf8" },
  browColor: "rgba(43,110,150,.85)",
  outfit: {
    top: 0xf4fbff, topDark: 0x2b8fd6, trim: 0xe8f4ff, accent: 0x2563eb,
    chestColor: 0xffffff, chestShade: 0xd6ecff,
    skirtType: "long", skirt: 0x7cc7ec, skirtDark: 0x2f7fc4,
    sheerSkirt: 0xa8dcff, sheerOpacity: 0.45,
    sleeve: "sheer", sleeveColor: 0xd6f0ff, sleeveDark: 0x7cc7ec,
    bareShoulder: true,
    sock: 0xeaf7ff, sockTrim: 0x5fc3ec, shoe: 0x2b8fd6,
    cape: 0xbdeaff, capeDark: 0x5fc3ec, gem: 0x1e7bff, gemSize: 0.05,
    capeLen: 0.95, capeSheer: 0.40
  },
  backdrop: {},
  /* build 同時是建模函式與體型參數（height/shoulder/hip 掛在函式上，兩種讀法皆可） */
  build: Object.assign(function (H, rig) {
    var hair = 0x5fc3ec, hairDark = 0x2b8fd6, hairLight = 0xbdeaff;
    var white = 0xf4fbff, blue = 0x2b8fd6, deep = 0x2f7fc4, teal = 0x5fc3ec;
    var pearl = 0xfff8ee, silver = 0xd9f2ff;

    /* ---- 髮型分層：側分瀏海＋臉側髮束＋波浪長髮 ---- */
    if (H.hairCap) rig.head.add(H.hairCap(hair, hairDark));
    rig.head.add(H.bangs(hair, hairDark, "side"));
    rig.head.add(H.sideLocks(hair, 0.58));
    var back = H.longBack(hair, hairDark, 0.98);
    rig.head.add(back);
    rig.addFlow(back, 0.4, 0.7);
    /* 長髮上的波浪挑染：兩排交錯的小髮浪球，營造海浪捲度 */
    for (var i = 0; i < 5; i++) {
      var wy = 0.12 - i * 0.2, sway = (i % 2 ? 1 : -1) * 0.035;
      rig.head.add(H.sph(0.085, i % 2 ? hairLight : hair, -0.15 + sway, wy, -0.17, 0.8, 1.25, 0.7));
      rig.head.add(H.sph(0.085, i % 2 ? hair : hairLight, 0.15 - sway, wy - 0.06, -0.17, 0.8, 1.25, 0.7));
    }

    /* ---- 海浪髮飾（右側）：浪花捲＋水滴寶石＋珍珠串 ---- */
    var wave = H.torus(0.085, 0.03, teal, 0.19, 0.34, 0.1);
    wave.rotation.set(0.3, -0.5, 0.7);
    rig.head.add(wave);
    var wave2 = H.torus(0.055, 0.024, hairLight, 0.24, 0.42, 0.08);
    wave2.rotation.set(0.3, -0.5, 1.4);
    rig.head.add(wave2);
    var drop = H.gem(0x38bdf8, 0.05);
    drop.position.set(0.17, 0.26, 0.16);
    drop.scale.set(0.8, 1.35, 0.8);
    rig.head.add(drop);
    rig.head.add(H.sph(0.028, pearl, 0.26, 0.3, 0.12));
    rig.head.add(H.sph(0.022, pearl, 0.29, 0.23, 0.1));

    /* ---- 珍珠耳環（雙耳垂墜） ---- */
    [-1, 1].forEach(function (s) {
      rig.head.add(H.sph(0.02, silver, 0.205 * s, 0.1, 0.02));
      rig.head.add(H.sph(0.026, pearl, 0.21 * s, 0.02, 0.02));
      rig.head.add(H.sph(0.032, pearl, 0.21 * s, -0.07, 0.02));
      var d = H.gem(0x7dd3fc, 0.03);
      d.position.set(0.21 * s, -0.15, 0.02);
      d.scale.set(0.75, 1.3, 0.75);
      rig.head.add(d);
    });

    /* ---- 歌姬服專屬件：水波領口、胸前蝴蝶結、腰封 ---- */
    var collar = H.torus(0.13, 0.032, teal, 0, 0.56, 0.01);
    collar.rotation.x = Math.PI / 2 - 0.18;
    rig.torso.add(collar);
    for (var c = 0; c < 7; c++) {
      var a = -0.9 + c * 0.3;
      rig.torso.add(H.sph(0.032, c % 2 ? white : hairLight,
        Math.sin(a) * 0.14, 0.52 - Math.abs(c - 3) * 0.012, Math.cos(a) * 0.13));
    }
    var bow = H.bow(blue, hairLight, 1.0, 0x38bdf8);
    bow.position.set(0, 0.42, 0.16);
    rig.torso.add(bow);
    var sash = H.torus(0.185, 0.045, teal, 0, 0.1, 0);
    sash.rotation.x = Math.PI / 2;
    sash.scale.set(1, 0.82, 1);
    rig.torso.add(sash);
    var sashGem = H.gem(0x2dd4bf, 0.045);
    sashGem.position.set(0, 0.1, 0.19);
    rig.torso.add(sashGem);
    /* 肩部浪花鰭片 */
    [-1, 1].forEach(function (s) {
      var fin = H.cone(0.07, 0.24, silver, 0.24 * s, 0.52, -0.02, 10);
      fin.rotation.z = -1.15 * s;
      fin.scale.set(1, 1, 0.35);
      rig.torso.add(fin);
      var fin2 = H.cone(0.065, 0.22, teal, 0.27 * s, 0.44, -0.05, 10);
      fin2.rotation.z = -1.35 * s;
      fin2.scale.set(1, 1, 0.35);
      rig.torso.add(fin2);
    });

    /* ---- 長裙浪花裙片：前片＋兩側片，裙襬綴水滴與珍珠 ---- */
    var front = H.panel(0.72, 0.3, white, 0x7cc7ec, 0.35);
    front.position.set(0, 0.04, 0.17);
    rig.hips.add(front);
    [-1, 1].forEach(function (s) {
      var side = H.panel(0.8, 0.26, 0x7cc7ec, deep, 0.4);
      side.position.set(0.17 * s, 0.04, 0.06);
      side.rotation.y = 0.75 * s;
      rig.hips.add(side);
      rig.addFlow(side, s > 0 ? 1.2 : 2.0, 0.45);
    });
    for (var h = 0; h < 9; h++) {
      var ha = -1.15 + h * 0.29;
      var hd = H.gem(h % 2 ? 0x7dd3fc : 0x2dd4bf, 0.032);
      hd.position.set(Math.sin(ha) * 0.3, -0.68 + (h % 2) * 0.05, Math.cos(ha) * 0.27);
      hd.scale.set(0.75, 1.3, 0.75);
      rig.hips.add(hd);
      rig.hips.add(H.sph(0.02, pearl, Math.sin(ha + 0.14) * 0.3, -0.6, Math.cos(ha + 0.14) * 0.27));
    }

    /* ---- 珍珠手鍊（雙腕） ---- */
    [rig.foreL, rig.foreR].forEach(function (fore) {
      var bracelet = H.torus(0.062, 0.018, pearl, 0, -0.2, 0);
      bracelet.rotation.x = Math.PI / 2;
      fore.add(bracelet);
      var charm = H.gem(0x38bdf8, 0.028);
      charm.position.set(0, -0.27, 0.05);
      fore.add(charm);
    });
      /* 合照精修：水藍長捲髮（雙側捲束）、海浪銀飾、珍珠垂串、藍寶石 */
    [-1, 1].forEach(function (sd) {
      var curl = H.curl(hair, hairDark, 0.62, sd);
      curl.position.set(sd * 0.20, 0.30, 0.06);
      rig.head.add(curl); rig.addFlow(curl, sd > 0 ? 0.6 : 1.3, 0.45);
      var waveArc = H.arc(0.07, 0.014, silver, 4.2, sd * 0.19, 0.42, 0.10);
      waveArc.rotation.set(0.2, sd * 0.6, sd * 0.8);
      rig.head.add(waveArc);
    });
    var chestGem2 = H.gem(0x1e7bff, 0.055);
    chestGem2.position.set(0, 0.50, 0.165); rig.torso.add(chestGem2);
    [-0.07, 0, 0.07].forEach(function (px, i) {
      var ps = H.pearlString(7 - Math.abs(i - 1) * 2, 0.017, pearl);
      ps.position.set(px, 0.06, 0.19);
      rig.hips.add(ps); rig.addFlow(ps, 0.4 + i * 0.5, 0.5);
    });
    var sheerFront2 = H.sheerPanel(0.82, 0.36, 0xeaf7ff, 0x7cc7ec, 0.42, 0.5);
    sheerFront2.position.set(0, 0.10, 0.20); sheerFront2.rotation.x = 0.05;
    rig.hips.add(sheerFront2); rig.addFlow(sheerFront2, 0.9, 0.35);
  }, { height: 1.0, shoulder: 0.88, hip: 0.98 })
});
