/* 嵐音 Lanyin — 女主角（白金洋裝，金髮琥珀瞳）
   模型：CC0 VRoid Shino，tools/slim_vrm.py 重映射白＋金黃旅行者色系。
   build 為程序 fallback（模型載入失敗時），不綁屬性。 */
registerCharacter({
  id: "lanyin",
  name: "嵐音",
  icon: "🌼",
  accent: "#d9a441",
  accent2: "#fff6e0",
  desc: "與哥哥一起踏上旅途的少女，笑聲像風鈴一樣清脆。",
  scale: 0.98,
  headScale: 1.0,
  skin: 0xfff0e6,
  hair: { main: 0xf2d492, dark: 0xc79a4b, light: 0xfff0c0 },
  eye: { dark: "#7a4a00", mid: "#d99a26", light: "#ffe9b0", glow: "#ffcf6e" },
  browColor: "rgba(160,110,40,.85)",
  outfit: {
    top: 0xfffaf0, topDark: 0xe8dcc0, trim: 0xd9a441, accent: 0xd9a441,
    chestColor: 0xffffff, chestShade: 0xf0e4c8,
    skirtType: "long", skirt: 0xfffaf0, skirtDark: 0xe8dcc0,
    sleeve: "puff", sock: 0xffffff, sockTrim: 0xd9a441,
    shoe: 0x6b4a2a, cape: 0xfff6e0, capeDark: 0xe8dcc0,
    gem: 0xd9a441, capeLen: 0.6
  },
  backdrop: {},
  build: Object.assign(function (H, rig) {
    var HAIR = 0xf2d492, HAIR_D = 0xc79a4b, GOLD = 0xd9a441;
    if (H.hairCap) rig.head.add(H.hairCap(HAIR, HAIR_D));
    rig.head.add(H.bangs(HAIR, HAIR_D, "straight"));
    rig.head.add(H.sideLocks(HAIR, 0.5));
    var back = H.longBack(HAIR, HAIR_D, 0.95);
    rig.head.add(back);
    if (rig.addFlow) rig.addFlow(back, 0.5, 0.7);
    if (H.star) {
      var s = H.star(0.045, GOLD);
      s.position.set(0.17, 0.30, 0.10);
      rig.head.add(s);
    }
  }, { height: 1.0, shoulder: 0.9, hip: 0.95 })
});
