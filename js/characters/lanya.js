/* 嵐牙 Lanya — 男主角（白上衣金飾，金棕短髮琥珀瞳）
   模型：CC0 VRoid Sakurada Fumiriya，tools/slim_vrm.py 重映射白＋金黃。
   build 為程序 fallback（模型載入失敗時），不綁屬性。 */
registerCharacter({
  id: "lanya",
  name: "嵐牙",
  icon: "🌾",
  accent: "#c08a2d",
  accent2: "#fff6e0",
  desc: "守護妹妹的少年，話不多，劍卻比誰都快。",
  scale: 1.04,
  headScale: 0.96,
  skin: 0xffe8d6,
  hair: { main: 0xc79a4b, dark: 0x8a6224, light: 0xe8c87a },
  eye: { dark: "#6b3d00", mid: "#c07f1a", light: "#ffdf9e", glow: "#ffb84d" },
  browColor: "rgba(120,80,30,.9)",
  outfit: {
    top: 0xfffaf0, topDark: 0xe0d0ae, trim: 0xc08a2d, accent: 0xc08a2d,
    chestColor: 0xffffff, chestShade: 0xece0c4,
    skirtType: "shorts", skirt: 0xf5ecd8, skirtDark: 0xd8c8a4,
    sleeve: "puff", sock: 0xffffff, sockTrim: 0xc08a2d,
    shoe: 0x5a3d22, cape: 0xfff6e0, capeDark: 0xe0d0ae,
    gem: 0xc08a2d, capeLen: 0.5
  },
  backdrop: {},
  build: Object.assign(function (H, rig) {
    var HAIR = 0xc79a4b, HAIR_D = 0x8a6224;
    if (H.hairCap) rig.head.add(H.hairCap(HAIR, HAIR_D));
    rig.head.add(H.bangs(HAIR, HAIR_D, "messy"));
    rig.head.add(H.sideLocks(HAIR, 0.22));
  }, { height: 1.05, shoulder: 1.05, hip: 0.9 })
});
