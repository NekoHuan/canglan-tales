/* 《蒼嵐物語》冒煙測試：node tests/smoke.mjs（無需瀏覽器/套件）
   保護改版最容易悄悄弄壞的四件事：元素克制表、資料完整性、
   存檔遷移、招式表；外加 index 資源版本參數一致性。
   做法：以 vm 載入純資料/純函式檔（config/data/ui-core/save），
   不碰 DOM/THREE（ui/core 載入期只需 G 與 TEST_MODE 兩個 stub）。 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = vm.createContext({ console,
  THREE: { Vector3: class { constructor(x,y,z){ this.x=x; this.y=y; this.z=z; } } },
  SFX: { crit(){}, freeze(){} }, dmgNum: () => {}, ringFx: () => {},
  clearTelegraph: () => {}, enemies: [],
  G: { charId: "lanyin", coins: 0, gems: 0, stars: 0, kills: 0, level: 1, zoneId: "plain",
       playing: true, over: false, time: 0, px: 0, pz: 0, atk: 95, hp: 1200, maxHp: 1200,
       stamina: 100, staminaDelay: 0, staminaExhausted: false, energy: 35,
       zonesVisited: { plain: true }, board: null, tutorial: { done: {} },
       codex: {}, achievements: {},
       stats: { chests: 0, bossKills: 0, eliteKills: 0, swims: 0, boardDone: 0 } },
  toast: () => {}, updateHUD: () => {},
  rand: (a, b) => a, randi: (a, b) => a });
for (const f of ["js/config.js", "js/bus.js", "js/data.js",
                 "js/characters/humanoid.js",
                 "js/characters/lanyin.js", "js/characters/lanya.js",
                 "js/ui/core.js", "js/enemy-behavior.js",
                 "js/save.js", "js/audio.js", "js/progression.js"]) {
  vm.runInContext(readFileSync(join(root, f), "utf8"), ctx, { filename: f });
}
const { CFG, COUNTER, ELEM, ELEM_ORDER, ITEMS, WEAPON_GROW, MONSTER_TYPES,
        ZONES, PORTALS, ZONE_POOLS, BOSS_ELEM, COMBOS, CHARGE_NAMES,
        ULT_DUR_BY, QUESTS, elemMatchOne, migrateSave, SAVE_VERSION,
        MUSIC_ZONES, AUDIO_CFG, setAudioSettings, makeDailyQuests,
        makeRegionalQuests, ensureBoard, acceptBoardQuest, claimBoardQuest,
        boardEvent, boardQuestById, exchangeStar, STAR_EXCHANGE,
        ACHIEVEMENTS, checkAchievements, codexEntries, TUTORIAL_STEPS,
        Bus, COMBAT_STATS, LAKE, CHARACTERS, charById, migrateCharId,
        LEGACY_CHAR_MAP, initialInventory, applyStatus,
        spendStamina, drainStamina, updateStamina, chargeStaminaCost,
        isHeavyCharge, ebOnDamaged, ebThink, ENEMY_BEHAVIOR } = ctx;

let pass = 0, fail = 0;
function ok(cond, label) {
  if (cond) { pass++; }
  else { fail++; console.error("✗ " + label); }
}
function eq(a, b, label) { ok(a === b, `${label}（${a} !== ${b}）`); }

/* ===== 1. 元素克制表：8×8=64 組全查 ===== */
eq(ELEM_ORDER.length, 8, "元素共 8 種");
let combos = 0, strongPairs = 0, weakPairs = 0;
for (const atk of ELEM_ORDER) {
  ok(COUNTER[atk], `COUNTER 有 ${atk}`);
  for (const def of ELEM_ORDER) {
    combos++;
    const r = elemMatchOne(atk, def);
    const c = COUNTER[atk];
    if (atk === def || atk === "light" || def === "light") {
      eq(r.mul, 1, `${atk}→${def} 應 ×1.0`);
      eq(r.kind, "even", `${atk}→${def} 應 even`);
    } else if (c.strong.includes(def)) {
      strongPairs++;
      eq(r.mul, CFG.counter.strong, `${atk}→${def} 克制倍率`);
      eq(r.kind, "strong", `${atk}→${def} 應 strong`);
    } else if (c.weak.includes(def)) {
      weakPairs++;
      eq(r.mul, CFG.counter.weak, `${atk}→${def} 被克倍率`);
      eq(r.kind, "weak", `${atk}→${def} 應 weak`);
    } else {
      eq(r.mul, 1, `${atk}→${def} 無克制應 ×1.0`);
    }
    ok(!(c.strong.includes(def) && c.weak.includes(def)),
       `${atk}→${def} 不可同時克制又被克`);
  }
}
eq(combos, 64, "克制組合共 64 組");
eq(strongPairs, 14, "克制配對數（改表時同步更新此數）");
eq(weakPairs, 11, "被克配對數（改表時同步更新此數）");
eq(CFG.counter.strong, 1.5, "克制傷害 ×1.5");
eq(CFG.counter.weak, 0.7, "被克傷害 ×0.7");

/* ===== 2. 資料完整性：8 武器 / 怪物 / 五 Boss / 六區域 ===== */
const weapons = ITEMS.filter(i => i.slot === "weapon");
eq(weapons.length, 8, "武器共 8 把");
eq(new Set(weapons.map(w => w.elem)).size, 8, "8 把武器各一元素");
for (const w of weapons) {
  ok(ELEM_ORDER.includes(w.elem), `${w.id} 元素合法`);
  ok(w.atk > 0 && w.name && w.wtype, `${w.id} 有攻擊/名稱/種類`);
  const g = WEAPON_GROW[w.id];
  ok(g && g.refineName && g.refinePer > 0, `${w.id} 有精煉被動`);
  ok(g && g.refineSpec && g.refineSpecPer > 0, `${w.id} 有精煉專屬效果`);
}
eq(weapons.find(w => w.id === "w_wind").atk, 24, "疾風雙短劍基礎攻擊 24");
ok(!ITEMS.some(i => i.id === "w_dual"), "炎嵐雙生劍已移除");
eq(new Set(ITEMS.map(i => i.id)).size, ITEMS.length, "裝備 id 無重複");

const monsterIds = Object.keys(MONSTER_TYPES);
ok(monsterIds.length >= 12, `怪物種類充足（${monsterIds.length}）`);
for (const [id, m] of Object.entries(MONSTER_TYPES)) {
  ok(m.name && m.hp > 0 && m.atk > 0 && typeof m.build === "function",
     `怪物 ${id} 資料完整`);
}
const bossIds = monsterIds.filter(id => MONSTER_TYPES[id].boss);
eq(bossIds.length, 5, "區域 Boss 共五隻");
eq(Object.keys(BOSS_ELEM).sort().join(), bossIds.slice().sort().join(),
   "BOSS_ELEM 與五 Boss 一致");
for (const id of bossIds) ok(ELEM_ORDER.includes(BOSS_ELEM[id]), `Boss ${id} 元素合法`);

eq(ZONES.length, 6, "區域共六區");
eq(PORTALS.length, 6, "傳送門共六座");
for (const z of ZONES) {
  ok(ELEM_ORDER.includes(z.elem), `區域 ${z.id} 元素合法`);
  ok(PORTALS.some(p => p.zoneId === z.id), `區域 ${z.id} 有傳送門`);
  const pool = ZONE_POOLS[z.id];
  ok(Array.isArray(pool) && pool.length > 0, `區域 ${z.id} 有怪物池`);
  for (const mid of pool || []) ok(MONSTER_TYPES[mid], `怪物池 ${z.id} 的 ${mid} 存在`);
}
ok(QUESTS.length >= 8, "委託表存在");

/* ===== 3. 招式表：普攻段數/戰技/大招/蓄力齊全 ===== */
for (const e of ELEM_ORDER) {
  const cfg = ELEM[e], combo = COMBOS[e];
  ok(cfg && combo, `${e} 有元素設定與普攻表`);
  eq(combo.length, cfg.stages.length, `${e} 普攻段數與段名一致`);
  eq(combo.length, cfg.stageElems.length, `${e} 普攻段數與段元素一致`);
  combo.forEach((s, i) => {
    ok(s.mult > 0 && s.dur > 0 && s.pose && s.fx, `${e} 第${i + 1}段招式完整`);
    eq(!!s.final, i === combo.length - 1, `${e} 終結段只在最後一段`);
  });
  ok(cfg.skill.name && cfg.skill.cd > 0 && cfg.skill.mult.length === 4,
     `${e} 戰技表完整`);
  ok(cfg.ult.name && cfg.ult.mult.length === 2, `${e} 大招表完整`);
  ok(CHARGE_NAMES[e], `${e} 有蓄力招名`);
  ok(ULT_DUR_BY[e] > 0, `${e} 有大招時長`);
}

/* ===== 4. 存檔遷移模擬（含炎嵐舊存檔） ===== */
eq(SAVE_VERSION, 3, "存檔現行版 v3");
{ // v1 存檔 → v2：進度保留＋體驗欄位補預設
  const s = migrateSave({ v: 1, level: 12, coins: 345,
    inv: { owned: { w_wind: true }, equip: { weapon: "w_fire" } } });
  eq(s.v, SAVE_VERSION, "v1 存檔遷移到 v3");
  eq(s.audio.music, 0.65, "v1→v2 音樂音量預設");
  eq(s.audio.sfx, 0.9, "v1→v2 音效音量預設");
  eq(s.audio.muted, false, "v1→v2 靜音預設關");
  eq(s.board, null, "v1→v2 委託板懶生成");
  ok(s.tutorial.done && s.codex && s.achievements && s.stats,
     "v1→v2 教學/圖鑑/成就/統計補齊");
  eq(s.level, 12, "v1 存檔等級保留");
  eq(s.inv.equip.weapon, "w_fire", "v1 存檔裝備保留");
}
{ // 無版號遠古存檔＋裝備炎嵐雙生劍：逐步遷移、不整包丟棄
  const s = migrateSave({ level: 7, coins: 99,
    inv: { owned: { w_dual: true, w_wind: true },
           equip: { weapon: "w_dual", armor: "a_navy" },
           grow: { w_dual: { lv: 9 }, w_wind: { lv: 3 } },
           dup: { w_dual: 2 } } });
  eq(s.v, SAVE_VERSION, "無版號存檔遷移到現行版");
  eq(s.level, 7, "舊存檔等級保留（不丟棄）");
  eq(s.inv.equip.weapon, "w_wind", "炎嵐裝備中→改裝疾風雙短劍");
  ok(!("w_dual" in s.inv.owned), "炎嵐自 owned 移除");
  ok(!("w_dual" in s.inv.grow), "炎嵐自 grow 移除");
  ok(!("w_dual" in s.inv.dup), "炎嵐自 dup 移除");
  eq(s.inv.grow.w_wind.lv, 3, "其他武器養成保留");
  ok(Array.isArray(s.chests) && Array.isArray(s.starsTaken), "容器欄位補齊");
}
{ // v1 時期殘留炎嵐（移除武器時未升版）：同樣清理
  const s = migrateSave({ v: 1, inv: { equip: { weapon: "w_dual" } } });
  eq(s.inv.equip.weapon, "w_wind", "v1 炎嵐存檔改裝疾風雙短劍");
}
{ // 比現行版新的存檔：盡力沿用，不丟棄
  const s = migrateSave({ v: 99, level: 30, inv: {} });
  ok(s && s.level === 30, "未來版存檔保留進度");
}
{ // v2 自訂音量/進度不被遷移洗掉
  const s = migrateSave({ v: 2, level: 9, charId: "xingyao",
    audio: { music: 0.2, sfx: 0.3, muted: true },
    codex: { slime: 4 }, achievements: { firstKill: 123 } });
  eq(s.audio.music, 0.2, "v2 音量保留");
  eq(s.audio.muted, true, "v2 靜音保留");
  eq(s.codex.slime, 4, "v2 圖鑑保留");
  eq(s.charId, "lanyin", "v2→v3 舊角色遷移嵐音");
}
{ // v2 舊動物角色 → v3 近元素保留角色，進度保留
  const map = { cat: "lanyin", fox: "lanyin", rabbit: "lanyin",
    panda: "lanyin", owl: "lanyin", deer: "lanyin", penguin: "lanyin" };
  for (const [oldId, newId] of Object.entries(map)) {
    const s = migrateSave({ v: 2, level: 15, coins: 777, charId: oldId,
      nickname: "蜜瓜子", inv: { equip: { weapon: "w_fire" } } });
    eq(s.charId, newId, `舊角色 ${oldId} 遷移為 ${newId}`);
    eq(s.level, 15, `舊角色 ${oldId} 遷移等級保留`);
    eq(s.nickname, "蜜瓜子", `舊角色 ${oldId} 遷移暱稱保留`);
    eq(s.inv.equip.weapon, "w_fire", `舊角色 ${oldId} 遷移裝備保留`);
  }
  const s = migrateSave({ v: 1, charId: "cat", level: 3 });
  eq(s.charId, "lanyin", "v1 貓咪存檔一路遷移到嵐音");
  eq(migrateSave({ v: 3, charId: "unknown" }).charId, "unknown",
     "未知 charId 交給 charById 防禦式預設");
}
{ // v3 已移除四位（緋櫻/雷音/潮歌/岩守）→ 近元素保留角色，進度保留
  const removed = { xueling: "lanyin", senluo: "lanyin", xingyao: "lanyin",
    feiying: "lanyin", leiyin: "lanyin", chaoge: "lanyin", yanshou: "lanyin" };
  for (const [oldId, newId] of Object.entries(removed)) {
    const s = migrateSave({ v: 3, level: 21, coins: 555, charId: oldId,
      nickname: "蜜瓜子", inv: { equip: { weapon: "w_ice" } } });
    eq(s.charId, newId, `已移除角色 ${oldId} 存檔遷移為 ${newId}`);
    eq(s.level, 21, `已移除角色 ${oldId} 遷移等級保留`);
    eq(s.coins, 555, `已移除角色 ${oldId} 遷移金幣保留`);
    eq(s.nickname, "蜜瓜子", `已移除角色 ${oldId} 遷移暱稱保留`);
    eq(s.inv.equip.weapon, "w_ice", `已移除角色 ${oldId} 遷移裝備保留`);
  }
}
eq(migrateSave(null), null, "空存檔回 null");
eq(migrateSave("garbage"), null, "損壞存檔回 null");
eq(migrateSave([1, 2]), null, "陣列存檔回 null");
{ const s = migrateSave({}); eq(s.v, SAVE_VERSION, "空物件存檔可遷移"); }

/* ===== 5. index 資源：版本參數統一、檔案存在 ===== */
const html = readFileSync(join(root, "index.html"), "utf8");
const refs = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
ok(refs.length >= 28, `index 引用資源數（${refs.length}）`);
const versions = new Set();
/* 靜態大檔獨立快取、不綁版號（20261226s）：主視覺/three 改版不重下載 */
const UNVERSIONED = new Set(["css/key-visual.css", "js/vendor/three.min.js"]);
for (const r of refs) {
  const [path, query] = r.split("?");
  ok(existsSync(join(root, path)), `資源存在 ${path}`);
  if (UNVERSIONED.has(path)) {
    ok(!query, `靜態大檔不帶版號 ${r}`);
  } else {
    ok(/^v=\d{8}[a-z]$/.test(query || ""), `資源有版本參數 ${r}`);
    versions.add(query);
  }
}
eq(versions.size, 1, "程式與一般樣式同一版本參數");
ok(html.indexOf("css/key-visual.css") < html.indexOf("css/style.css"),
   "key-visual.css 先於 style.css 載入");
ok(html.indexOf("js/save.js") < html.indexOf("js/main/loop.js"),
   "save.js 先於 main/loop.js 載入");
const style = readFileSync(join(root, "css/style.css"), "utf8");
ok(!style.includes("data:image"), "style.css 無內嵌主視覺 base64");
ok(!style.includes("backdrop-filter"), "style.css 無 backdrop-filter");
ok(style.length < 200000, `style.css 體積受控（${style.length} 字元）`);

/* ===== 6. 第二批體驗：BGM 表/委託板/兌換/成就/圖鑑 ===== */
for (const z of ZONES) {
  const mz = MUSIC_ZONES[z.id];
  ok(mz && mz.root > 0 && mz.scale.length >= 5 && mz.prog.length >= 4 && mz.bar > 0,
     `區域 ${z.id} 有 BGM 和弦進行`);
}
setAudioSettings({ music: 2, sfx: -1, muted: true });
eq(AUDIO_CFG.music, 1, "音樂音量夾在 0..1");
eq(AUDIO_CFG.sfx, 0, "音效音量夾在 0..1");
eq(AUDIO_CFG.muted, true, "靜音可設定");
setAudioSettings({ music: 0.65, sfx: 0.9, muted: false });

const daily1 = makeDailyQuests("2026-12-24");
const daily2 = makeDailyQuests("2026-12-24");
eq(daily1.length, 3, "每日委託 3 條");
eq(JSON.stringify(daily1), JSON.stringify(daily2), "每日委託同日確定性生成");
for (const q of daily1) {
  ok(q.need > 0 && q.coins > 0 && q.gems > 0 && q.state === "available",
     `每日委託 ${q.id} 獎勵/狀態完整`);
  if (q.event === "zoneKill")
    ok(ZONES.some(z => z.id === q.zone), `每日區域委託 ${q.id} 區域合法`);
}
const regional = makeRegionalQuests();
eq(regional.length, 6, "區域委託六區各一");
for (const q of regional)
  ok(q.need > 0 && q.coins > 0 && q.text, `區域委託 ${q.id} 完整`);
ok(new Set(regional.map(q => q.event)).size >= 4 &&
   regional.find(q => q.id === "r_lake").event === "swimBuoy" &&
   regional.find(q => q.id === "r_volcano").event === "eliteNoPotion",
   "六區委託各有特色（找居民/夜晚/浮標/不喝藥水/打Boss）");
{ // 接取→進度→完成→領獎→可重複接取（區域委託）
  ctx.G.board = { day: "2026-12-24", daily: makeDailyQuests("2026-12-24"),
                  regional: makeRegionalQuests() };
  // ensureBoard 會因日期非今日重置 daily，但 regional 保留
  const qid = "r_plain";
  ok(acceptBoardQuest(qid), "區域委託可接取");
  boardEvent("npcTalk", { npc: "米菲" });
  boardEvent("npcTalk", { npc: "米菲" }); // 同一位不重複計
  eq(boardQuestById(qid).count, 1, "找居民聊聊同一位不重複計");
  boardEvent("npcTalk", { npc: "阿焰" });
  boardEvent("npcTalk", { npc: "竹翁" });
  eq(boardQuestById(qid).state, "done", "區域委託進度滿→可領獎");
  const coinsBefore = ctx.G.coins;
  ok(claimBoardQuest(qid), "區域委託可領獎");
  ok(ctx.G.coins > coinsBefore, "領獎金幣入帳");
  eq(boardQuestById(qid).state, "available", "區域委託領獎後可重複接取");
  eq(ctx.G.stats.boardDone, 1, "委託完成統計 +1");
  boardEvent("npcTalk", { npc: "星野" });
  eq(boardQuestById(qid).count, 0, "未接取委託不計進度");
}
{ // 星輝兌換出口
  ctx.G.stars = 3; ctx.G.gems = 0;
  ok(exchangeStar("gems"), "星輝可換星石");
  eq(ctx.G.stars, 2, "兌換消耗星輝");
  eq(ctx.G.gems, 40, "兌換星石入帳");
  ok(!exchangeStar("core") === false, "2 星輝可換元素核");
  eq(ctx.G.stars, 0, "元素核兌換消耗 2 星輝");
  ok(!exchangeStar("gems"), "星輝不足不可兌換");
  for (const x of STAR_EXCHANGE) ok(x.cost > 0 && x.name, `兌換項 ${x.id} 完整`);
}
{ // 成就與圖鑑
  ctx.G.kills = 50;
  const got = checkAchievements();
  ok(got.some(a => a.id === "kills50"), "成就依統計解鎖");
  eq(checkAchievements().length, 0, "成就不重複解鎖");
  const entries = codexEntries();
  eq(entries.length, monsterIds.length, "圖鑑涵蓋全部怪物");
  eq(ACHIEVEMENTS.find(a => a.id === "codexAll").target, monsterIds.length,
     "圖鑑全收集成就目標=怪物總數");
  ctx.G.codex = { slime: 3 };
  ok(codexEntries().find(e => e.id === "slime").unlocked, "擊敗後圖鑑解鎖");
  ok(!codexEntries().find(e => e.id === "wolf").unlocked, "未擊敗圖鑑鎖定");
}
eq(TUTORIAL_STEPS.map(s => s.id).join(),
   "move,camera,attack,charge,skill,ult,interact", "開局教學七步依序（原神流程）");
ok(TUTORIAL_STEPS.every(s => s.pc && s.touch), "教學每步有桌機/手機文案");
{ // 技能不跳名稱彈字/橫幅，右下左下不堆提示
  const allJs = [...html.matchAll(/<script src="([^"?]+)/g)]
    .map(m => readFileSync(join(root, m[1]), "utf8")).join("\n");
  for (const dead of ["skillBanner", "ultBanner", "comboName", "skName",
                      "ultName", "keyHints", "bannerStyle"])
    ok(!html.includes(dead) && !allJs.includes(dead) &&
       !readFileSync(join(root, "css/style.css"), "utf8").includes(dead), `無技能名稱彈字殘留 ${dead}`);
  ok(readFileSync(join(root, "css/style.css"), "utf8").includes("#tutorialSnack{left:50%"),
     "教學提示下方中央");
}
for (const id of ["board", "boardContent", "deathOverlay", "btnRevive",
                  "levelBanner", "tutorialSnack", "musicVol", "sfxVol",
                  "muteBar", "npcOptions", "btnBoard"])
  ok(html.includes(`id="${id}"`), `index 有 #${id}`);
ok(html.indexOf("js/progression.js") > html.indexOf("js/ui/hud.js") &&
   html.indexOf("js/progression.js") < html.indexOf("js/enemies.js"),
   "progression.js 載入順序正確");

/* ===== 7. 第三批架構：拆分載入順序/CFG 覆蓋/Bus 訂閱/怪物細節 ===== */
const scriptOrder = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
const SPLIT_GROUPS = [
  ["js/world/terrain.js", "js/world/decor.js", "js/world/atmosphere.js",
   "js/world/village.js"],
  ["js/characters/hero.js", "js/characters/markers.js",
   "js/characters/monster-detail.js"],
  ["js/fx/core.js", "js/fx/particles.js", "js/fx/ribbons.js",
   "js/fx/signatures.js", "js/fx/composite.js", "js/fx/update.js"],
  ["js/combat/attack.js", "js/combat/charge.js", "js/combat/skill.js",
   "js/combat/ult.js", "js/combat/ult-weapons.js"],
  ["js/player/move.js", "js/player/animate.js"],
  ["js/main/loop.js", "js/main/charselect.js", "js/main/start.js",
   "js/main/init.js"]];
for (const group of SPLIT_GROUPS) {
  const idx = group.map(f => scriptOrder.indexOf(f));
  ok(idx.every(i => i >= 0), `拆分子檔都在 index：${group[0]}…`);
  ok(idx.every((v, i) => i === 0 || v === idx[i - 1] + 1),
     `拆分子檔連續且原順序：${group[0]}…`);
}
for (const old of ["js/combat.js", "js/fx.js", "js/world.js",
                   "js/characters.js", "js/main.js", "js/player.js"])
  ok(!scriptOrder.includes(old), `舊巨型檔已移除引用 ${old}`);
eq(CFG.combat.critMul, 1.8, "CFG 暴擊倍率 ×1.8");
eq(CFG.combat.critRateNormal, 0.22, "CFG 普攻暴擊率");
eq(CFG.combat.armorBreakMul, 1.25, "CFG 破防倍率");
eq(CFG.enemy.bossRespawn, 60, "CFG 領完星輝之花 Boss 至少 60 秒才重生");
eq(CFG.enemy.eliteHpMul, 4.2, "CFG 精英血量倍率");
eq(CFG.enemy.waveSize, 14, "CFG 每波擊敗數");
eq(CFG.world.radius, 252, "CFG 世界半徑");
eq(CFG.world.safeR, 32, "CFG 安全圈半徑");
eq(CFG.world.villageR, 32, "CFG 風鈴村城鎮安全區半徑（涵蓋全城）");
eq(LAKE.r, CFG.world.lakeR, "LAKE 半徑走 CFG");
{ // Bus cast/finale 訂閱：統計計數（audio 音色層在 node 靜默）
  const c0 = COMBAT_STATS.casts, f0 = COMBAT_STATS.finales;
  Bus.emit("combat:cast", { elem: "fire", big: false });
  Bus.emit("combat:finale", { elem: "fire", big: false });
  eq(COMBAT_STATS.casts, c0 + 1, "Bus combat:cast 有訂閱者（統計）");
  eq(COMBAT_STATS.finales, f0 + 1, "Bus combat:finale 有訂閱者（統計）");
  ok(COMBAT_STATS.byElem.fire >= 1, "Bus cast 依元素統計");
}
{ // 每種怪物 build 都用了精緻化細節（眼高光為代表）
  const dataSrc = readFileSync(join(root, "js/data.js"), "utf8");
  const detailSrc = readFileSync(
    join(root, "js/characters/monster-detail.js"), "utf8");
  ok((dataSrc.match(/mEyeHi\(g/g) || []).length >= monsterIds.length,
     "每種怪物都有眼睛高光");
  for (const fn of ["mEyeHi", "mCheek", "mSpot", "mGlow", "mClaws", "mTail"])
    ok(detailSrc.includes("function " + fn), `monster-detail 有 ${fn}`);
  ok(html.indexOf("js/characters/monster-detail.js") <
     html.indexOf("js/enemies.js"), "monster-detail 先於 enemies 載入");
}

/* ===== 8. 人類角色系統：男女兩位完整性/無屬性/遷移對照 ===== */
const KEPT_CHAR_IDS = ["lanyin", "lanya"];
const REMOVED_CHAR_IDS = ["xueling", "senluo", "xingyao", "feiying", "leiyin", "chaoge", "yanshou"];
eq(CHARACTERS.length, 2, "人類角色共兩位");
eq(CHARACTERS.map(c => c.id).join(), KEPT_CHAR_IDS.join(),
   "兩角色註冊順序（嵐音/嵐牙）");
eq(new Set(CHARACTERS.map(c => c.id)).size, 2, "兩角色 id 集合無重複");
for (const id of REMOVED_CHAR_IDS) {
  ok(!CHARACTERS.some(c => c.id === id), `已移除角色 ${id} 不在註冊表`);
  ok(KEPT_CHAR_IDS.includes(migrateCharId(id)),
     `已移除角色 ${id} 遷移到保留角色（${migrateCharId(id)}）`);
  ok(!html.includes(`js/characters/${id}.js`),
     `index 不引用已移除角色檔 ${id}.js`);
}
for (const id of KEPT_CHAR_IDS) {
  const modelPath = join(root, "js/models", id + ".js");
  ok(existsSync(modelPath), `VRM 模型檔存在 js/models/${id}.js`);
  if (existsSync(modelPath))
    ok(statSync(modelPath).size < 3 * 1024 * 1024,
       `VRM 模型檔 <3MB js/models/${id}.js（${statSync(modelPath).size} bytes）`);
}
for (const c of CHARACTERS) {
  ok(c.name && c.desc && c.desc.length > 10, `${c.id} 名稱/背景完整`);
  ok(!c.elem && !c.role && !c.affinityWeapon && !c.passive,
     `${c.id} 不綁屬性/職業/親和/被動`);
  ok(typeof c.build === "function", `${c.id} 有專屬 build 模組`);
  ok(c.outfit && c.outfit.skirtType && c.hair && c.eye, `${c.id} 服裝/髮型/眼睛配色完整`);
  ok(c.accent && c.accent2 && c.icon, `${c.id} 選角配色/圖示完整`);
}
for (const [oldId, newId] of Object.entries(LEGACY_CHAR_MAP)) {
  eq(migrateCharId(oldId), newId, `migrateCharId ${oldId}→${newId}`);
  eq(charById(oldId).id, newId, `charById 舊 id ${oldId} 解析為 ${newId}`);
}
eq(ctx.charAffinityMul(), 1, "無親和加成（所有角色數值相同）");
ctx.G.charId = "lanyin";
eq(ctx.charAffinityMul(), 1, "嵐音同樣無親和加成");
eq(ctx.charPassive("energy"), 0, "無職業被動");
ctx.G.charId = "lanya";
eq(ctx.charPassive("xp"), 0, "嵐牙無被動");
ctx.G.charId = "lanyin";
eq(ctx.charPassive("heal"), 0, "嵐音無被動");
ok(!html.includes("testModeBadge") && !html.includes("mapCardDesc"),
   "玩家介面無測試期標籤/地圖長敘述");
{
  /* 地圖傳送原神流程：錨點旁小彈窗，底部整條傳送欄已移除 */
  const mapSrc = readFileSync(join(root, "js/ui/map.js"), "utf8");
  const inputSrc = readFileSync(join(root, "js/input.js"), "utf8");
  ok(!html.includes('id="mapCard"') && html.includes('id="mapPop"') &&
     html.indexOf('id="mapPop"') > html.indexOf('id="mapWrap"') &&
     html.indexOf('id="mapPop"') < html.indexOf('id="card"'),
     "地圖無底部傳送欄，彈窗在地圖區內");
  ok(mapSrc.includes("function positionMapPop") &&
     mapSrc.includes("function deselectMapPortal") &&
     inputSrc.includes("deselectMapPortal()"),
     "彈窗避邊定位＋點地圖其他處關閉");
}
ok(html.indexOf("js/characters/humanoid.js") <
   html.indexOf("js/characters/lanyin.js"), "humanoid 先於角色模組載入");
ok(html.indexOf("js/characters/lanya.js") <
   html.indexOf("js/characters/hero.js"), "角色模組先於 hero 組裝載入");
ok(html.indexOf("js/characters/vrm-loader.js") >= 0 &&
   html.indexOf("js/characters/vrm-loader.js") <
   html.indexOf("js/characters/hero.js"), "vrm-loader 先於 hero 載入");
{
  /* bind(skeleton) 不傳 bindMatrix 會 calculateInverses 覆蓋 IBM，
     蒙皮被二次拉伸（手臂垂地獵奇，2026-12-24 實機回報） */
  const vrmSrc = readFileSync(join(root, "js/characters/vrm-loader.js"), "utf8");
  const binds = vrmSrc.match(/\.bind\(skeleton[^)]*\)/g) || [];
  ok(binds.length >= 2 && binds.every(b => b.includes("new THREE.Matrix4()")),
     `SkinnedMesh bind 皆傳 bindMatrix 不覆蓋 IBM（${binds.join(" / ")}）`);
  /* retarget 參考姿勢須 canonical 擷取，否則載入時機決定姿勢，
     選角垂放變平舉/舉過頭（2026-12-24 實機回報） */
  ok(vrmSrc.includes("setRest(proxy.armR,0,0,0.13)"),
     "retarget 以 canonical rest 擷取 proxy 參考姿勢");
  ok(vrmSrc.includes("ThumbProximal") && vrmSrc.includes("1.18"),
     "手指握拳捲曲包住握把");
  /* 快取模型重掛不可重複疊加 A-pose/握拳，否則選角雙臂舉起
     （2026-12-24 星曜截圖） */
  ok(vrmSrc.includes("_posePrepared"),
     "A-pose 與握拳只套一次（快取重掛不疊加）");
  const heroSrc = readFileSync(join(root, "js/characters/hero.js"), "utf8");
  ok(heroSrc.includes("function syncWeapon") &&
     heroSrc.includes("MiddleProximal"),
     "武器握把對齊掌心並同步 hand 座標系旋轉");
  /* 刃向以指節線為準（左右夾角約 6°），拇指方向鏡像 splay
     約 49°；左手短劍不可反握（一上一下，2026-12-24 截圖） */
  ok(heroSrc.includes("IndexProximal") && heroSrc.includes("LittleProximal") &&
     heroSrc.includes("tilt:1.12"),
     "雙武器刃向以指節線＋tilt 一致朝前下");
  ok(!heroSrc.includes("Math.PI*0.92"),
     "左手短劍不反握，雙刃同向");
  const daggerScale = /daggers:\{scale:([\d.]+)/.exec(heroSrc);
  ok(daggerScale && parseFloat(daggerScale[1]) <= 0.5,
     `雙短劍 VRM 縮放 <=0.5（全長約 0.5m，現 ${daggerScale && daggerScale[1]}）`);
  const loopSrc = readFileSync(join(root, "js/main/loop.js"), "utf8");
  ok(!loopSrc.includes("hero.legR.rotation.x=-0.2"),
     "選角/主畫面待機不抬腳，自然站立");
}
ok(!html.includes('id="charAffinity"') && !html.includes('id="charSpecies"'),
   "選角不顯示屬性/親和/被動欄位");

/* ===== 9. 載入順序：頂層執行不可引用後面檔案的宣告 =====
   classic scripts 函式宣告不跨檔提升：UI_API 物件建立當下引用
   progression.js 的 openBoard 曾在 iPhone Safari 直接 ReferenceError。
   靜態分析：依 index.html 順序收集頂層宣告，逐檔檢查 depth=0 的
   程式行是否引用「宣告在更後面檔案」的名稱（排除 .屬性存取與
   function(){...} 回呼內的延遲引用）。 */
{
  const scripts = [...html.matchAll(/src="(js\/[^"?]+)/g)]
    .map(m => m[1]).filter(f => !f.includes("vendor"));
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/`(?:\\.|[^`\\])*`/g, "``");
  const declaredAt = new Map();
  scripts.forEach((f, i) => {
    const s = strip(readFileSync(join(root, f), "utf8"));
    for (const m of s.matchAll(/^(?:function\s+|var\s+|let\s+|const\s+)([A-Za-z_$][\w$]*)/gm))
      if (!declaredAt.has(m[1])) declaredAt.set(m[1], i);
  });
  const violations = [];
  scripts.forEach((f, i) => {
    const lines = strip(readFileSync(join(root, f), "utf8")).split("\n");
    let depth = 0;
    lines.forEach((line, ln) => {
      if (depth === 0) {
        /* 移除同行 function(){...} 回呼段（延遲執行不算頂層引用） */
        const top = line.replace(/function\s*\([^)]*\)\s*\{[^}]*\}/g, "function(){}");
        for (const m of top.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)(?!\s*:)/g)) {
          const at = declaredAt.get(m[1]);
          if (at !== undefined && at > i)
            violations.push(`${f}:${ln + 1} 頂層引用 ${m[1]}（宣告在 ${scripts[at]}）`);
        }
      }
      depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    });
  });
  eq(violations.length, 0,
     "無頂層跨檔前向引用" + (violations.length ? "：" + violations.join("；") : ""));
  /* iOS 防縮放護欄存在 */
  const core = readFileSync(join(root, "js/core.js"), "utf8");
  const css = readFileSync(join(root, "css/style.css"), "utf8");
  ok(core.includes("gesturestart"), "core 有 gesturestart 防捏合縮放");
  ok(/#game canvas[^{]*\{touch-action:none\}/.test(css),
     "畫布 touch-action:none 防雙指/雙擊縮放");
  ok(/#err\{position:fixed/.test(css), "錯誤條 fixed overlay 不推擠版面");
  /* 表單永遠橫式＋選角暱稱合併（2026-12-24 定案） */
  ok(!html.includes('id="fbOverlay"') && html.includes('id="feedbackInline"') &&
     html.indexOf('id="feedbackInline"') > html.indexOf('id="settingsMain"') &&
     html.indexOf('id="feedbackInline"') < html.indexOf('id="board"'),
     "意見回饋內嵌設定頁，不開額外彈窗");
  ok(html.includes('id="charNickInput"') && html.includes("進入世界"),
     "選角面板含暱稱輸入＋進入世界按鈕");
  ok(!html.includes('id="nickOverlay"'), "暱稱浮層已移除（合併選角畫面）");
  const cs = readFileSync(join(root, "js/main/charselect.js"), "utf8");
  ok(cs.includes("confirmCharacterAndNickname") && !cs.includes("openNickname"),
     "一顆按鈕確認角色＋暱稱進遊戲");
  /* 選角只看人：武器隱藏、手指放鬆，離開選角恢復 */
  const heroSrc = readFileSync(join(root, "js/characters/hero.js"), "utf8");
  const vrmSrc = readFileSync(join(root, "js/characters/vrm-loader.js"), "utf8");
  ok(cs.includes("hero.setWeaponsHidden(true)") &&
     (cs.match(/hero\.setWeaponsHidden\(false\)/g) || []).length >= 2,
     "選角隱藏武器、取消/進世界恢復");
  ok(heroSrc.includes("weaponR.visible=!weaponsHidden") &&
     heroSrc.includes("if(weaponsHidden){orbFloat.visible=false;}"),
     "武器根節點與法器一併隱藏");
  ok(!/scabbard|orientScabbard/.test(heroSrc),
     "刀鞘完全移除：任何狀態都不顯示刀鞘，只顯示武器本體");
  ok(vrmSrc.includes("setFist:function") && vrmSrc.includes("on?1:0.15"),
     "選角手指自然微彎、進世界恢復握拳");
  /* 臉部框架：獨立幾何五官，不再整張臉貼圖 */
  const hum = readFileSync(join(root, "js/characters/humanoid.js"), "utf8");
  ok(hum.includes("function humFaceParts") && hum.includes("function humEye"),
     "五官獨立幾何（humEye/humFaceParts）");
  ok(!hum.includes("humFaceTexture"), "不再球體貼整張臉圖");
  ok(hum.includes("humAddOutline") && hum.includes("angelRing"),
     "inverted hull 描邊＋頭髮 angel ring");
  /* 招式文案定案：玩家可見處不出現戰技/大招/被動專名，只寫戰技/大招/被動效果 */
  const visSrc = ["js/ui/shop.js","js/ui/grow.js","js/ui/hud.js","js/ui/core.js", "js/enemy-behavior.js",
    "js/ui/settings.js","js/combat/skill.js","js/combat/ult.js","js/combat/attack.js",
    "js/combat/charge.js"].map(p=>readFileSync(join(root,p),"utf8")).join("\n");
  ok(!/\.(skill|ult)\.(name|short)/.test(visSrc) && !visSrc.includes("refineName"),
     "玩家可見程式不引用戰技/大招/被動專名");
  ok(!visSrc.includes('textContent="戰技"') && !visSrc.includes('textContent="大招"') &&
     !visSrc.includes('textContent="普攻"') && !visSrc.includes('textContent="蓄力"'),
     "施放不跳技能名稱彈字");
  const descKey={w_wind:"雙短劍",w_fire:"雙手大劍",w_ice:"長槍",w_thunder:"太刀",
    w_water:"法器",w_grass:"長弓",w_rock:"大錘",w_light:"聖錘權杖"};
  ok(weapons.every(w=>w.desc.includes(descKey[w.id]) && !/戰技<|大招</.test(w.desc)),
     "八把武器說明與本體對位且不含招式名");
  /* 設定說明只留操作方式：克制表/養成/區域說明頁全清 */
  ok(!html.includes('data-set="elem"') && !html.includes('data-set="grow"') &&
     !html.includes('data-set="zones"') && html.includes('data-set="ops"'),
     "設定導覽只剩操作方式與意見回饋");
  const setSrc = readFileSync(join(root, "js/ui/settings.js"), "utf8");
  ok(!setSrc.includes("elemChartHtml") && !setSrc.includes("growHtml") &&
     !setSrc.includes("zonesHtml") && setSrc.includes("opsHtml"),
     "克制/養成/區域說明函式已移除");
  /* 全螢幕/PWA：manifest fullscreen+landscape、iOS 主畫面 meta、
     進入世界手勢內請求、設定頁全螢幕按鈕 */
  const manifest = JSON.parse(readFileSync(join(root, "manifest.webmanifest"), "utf8"));
  ok(manifest.name === "蒼嵐物語" && manifest.display === "fullscreen" &&
     manifest.orientation === "landscape" &&
     manifest.icons.some(i => i.sizes === "192x192"),
     "manifest 全螢幕橫式＋圖示");
  ok(html.includes('rel="manifest"') &&
     html.includes('name="apple-mobile-web-app-capable" content="yes"') &&
     html.includes("black-translucent") &&
     html.includes('name="mobile-web-app-capable"') &&
     html.includes('name="theme-color"') &&
     html.includes('rel="apple-touch-icon"'),
     "index 有 manifest 連結與 iOS 全螢幕 meta");
  ok(html.includes('id="fullscreenBtn"'), "設定頁有全螢幕按鈕");
  ok(core.includes("function tryFullscreen") &&
     core.includes("requestFullscreen") &&
     core.includes("function toggleFullscreen"),
     "core 有全螢幕請求/切換（不支援靜默略過）");
  const startSrc = readFileSync(join(root, "js/main/start.js"), "utf8");
  ok(startSrc.includes("tryFullscreen();"),
     "進入世界時在手勢內請求全螢幕");
  const inputSrc = readFileSync(join(root, "js/input.js"), "utf8");
  ok(inputSrc.includes('$("fullscreenBtn").addEventListener'),
     "全螢幕按鈕已綁定");
  /* 武器收納：平常隱藏、攻擊出現、結束約 2.5 秒收起、切換短暫顯示 */
  const loopSrc = readFileSync(join(root, "js/main/loop.js"), "utf8");
  ok(loopSrc.includes("function updateWeaponStow") &&
     loopSrc.includes("weaponStowT=2.5") &&
     loopSrc.includes("G.atkAnim>0") && loopSrc.includes("G.skillAnim>0") &&
     loopSrc.includes("G.ultAnim>0") && loopSrc.includes("chargeState.active"),
     "武器收納計時：攻擊/蓄力/戰技/大招出現、2.5 秒後收起");
  ok(loopSrc.includes("weaponStowPrevType") &&
     loopSrc.includes("Math.max(weaponStowT,1.6)"),
     "切換武器短暫顯示");
  ok(heroSrc.includes("weaponsHidden:function"),
     "hero 暴露 weaponsHidden getter");
  const animSrc = readFileSync(join(root, "js/player/animate.js"), "utf8");
  ok(animSrc.includes("_stowBlend") && animSrc.includes("idleArmW"),
     "收納時待機手臂自然垂放、不套握持姿勢");
  /* 錯誤條：無資訊的遮罩「Script error.」只記 console 不顯示給玩家 */
  ok(core.includes("Script error") && core.includes("masked script error") &&
     core.includes("unhandledrejection"),
     "Script error 遮罩訊息不跳紅條、unhandledrejection 只記 console");
  const audioSrc = readFileSync(join(root, "js/audio.js"), "utf8");
  ok(audioSrc.includes("rp.catch"),
     "AudioContext resume rejection 已 catch（iOS）");
}

  /* 全屏介面（原神式）：面板填滿舞台、不透明、無圓角留白，字體卡片放大 */
  const cssSrc = readFileSync(join(root, "css/style.css"), "utf8");
  const uiSrc = readFileSync(join(root, "css/ui.css"), "utf8");
  ok(uiSrc.includes("#shop,#bag,#forge,#grow,#settings,#board,#map{position:absolute;inset:0") &&
     uiSrc.includes("width:100%;height:100%") && !cssSrc.includes("#shop{") &&
     !cssSrc.includes(".item{"),
     "七介面全屏、介面規則只在 ui.css（style.css 舊介面規則已刪）");
  ok(uiSrc.includes("--u-deep:#14292e") && uiSrc.includes("radial-gradient(ellipse 90% 70%"),
     "介面深青綠半透明漸層底＋光暈（原神背包式）");
  ok(uiSrc.includes("aspect-ratio:1/1") && uiSrc.includes(".item .info{display:none}") &&
     uiSrc.includes("#npcDialog{position:absolute"),
     "方形格子網格、名稱不進格、NPC 底部羽化對話");
  /* 世界暫停：anyMenuOpen 涵蓋全部面板＋NPC 對話，主迴圈開啟時只渲染 */
  const mapUiSrc = readFileSync(join(root, "js/ui/map.js"), "utf8");
  ok(mapUiSrc.includes("G.shopOpen||G.forgeOpen||G.settingsOpen||G.growOpen||G.bagOpen||G.mapOpen||G.boardOpen") &&
     mapUiSrc.includes("npcDialogNpc"),
     "anyMenuOpen 涵蓋商店/鍛造/設定/養成/背包/地圖/委託/NPC 對話（回饋內嵌設定）");
  ok(readFileSync(join(root,"js/main/loop.js"),"utf8").includes("if(menuOpen){renderer.render(scene,camera);return;}"),
     "介面開啟時主迴圈暫停世界推進");
  /* 裝備取得原神式（2026-12-24）：雜貨商店只賣藥水/材料、鐵匠鍛造、掉落 */
  const forgeSrc=readFileSync(join(root,"js/ui/forge.js"),"utf8");
  const shopSrc=readFileSync(join(root,"js/ui/shop.js"),"utf8");
  const coreSrc=readFileSync(join(root,"js/ui/core.js"),"utf8");
  const enemiesSrc=readFileSync(join(root,"js/enemies.js"),"utf8");
  const moveSrc=readFileSync(join(root,"js/player/move.js"),"utf8");
  ok(html.includes('data-tab="potion"')&&html.includes('data-tab="mats"')&&
     !html.includes('data-tab="weapon"')&&shopSrc.includes('var shopTab="potion"'),
     "雜貨商店只剩藥水/材料分類");
  ok(html.includes('id="forge"')&&html.includes('id="btnForge"')&&
     uiSrc.includes("#forge")&&
     readFileSync(join(root,"js/input.js"),"utf8").includes("KeyH")&&
     readFileSync(join(root,"js/progression.js"),"utf8").includes('act:"forge"'),
     "鐵匠鋪全屏+HUD 入口+H 鍵+NPC 入口");
  ok(forgeSrc.includes("INV.mats.ore-=c.ore")&&
     forgeSrc.includes("INV.mats.cores[c.elem]-=c.coreN")&&
     forgeSrc.includes("G.coins-=c.coins")&&coreSrc.includes("grantDup(item)"),
     "鍛造耗精鍛礦+元素核+金幣、重複武器得同名");
  ok(readFileSync(join(root,"js/boss-arena.js"),"utf8").includes("weaponByElem(f.elem)")&&
     readFileSync(join(root,"js/boss-arena.js"),"utf8").includes("grantEquipment(weapon)"),
     "Boss 必掉對應元素武器（星輝之花領獎）");
  ok(enemiesSrc.includes("grantRandomEquipment(e.elem)")&&
     moveSrc.includes("grantRandomEquipment(null)"),
     "精英小機率掉裝備、寶箱掉裝備/材料");
  ok(coreSrc.includes("initialInventory")&&!coreSrc.includes("testInventory"),"新存檔只留初始裝備、無測試全裝備");

  /* 原神式視覺：米白奶油面板/深棕字/淺金選中/米白膠囊按鈕/圓形淺底圖示 */
  ok(uiSrc.includes("--u-paper:linear-gradient(175deg,rgba(38,78,86,.42)") &&
     uiSrc.includes("--u-ink:#f2ead8") && uiSrc.includes("--u-deep:#14292e"),
     "深色半透明漸層底＋淺色文字（原神背包式）");
  ok(uiSrc.includes(".item.sel,.growWeapon.sel{filter:brightness(1.16)") &&
     !uiSrc.includes("inset 0 0 0") && !cssSrc.includes("inset 0 0 0") &&
     uiSrc.includes(".buyBtn,.growBtn,.boardBtn{flex:0 1 auto;width:auto;min-width:min(148px,100%)") &&
     !uiSrc.includes(".buyBtn,.growBtn,.boardBtn{flex:1"),
     "格子選中亮度上浮（無邊框）、按鈕正常膠囊尺寸不拉全寬");
  ok(uiSrc.includes(".item.r-legend,.growWeapon.r-legend{--rar:linear-gradient(180deg,rgba(242,201,107,.60)") &&
     uiSrc.includes(".e-thunder{--e1:rgba(196,141,250,.92)") &&
     uiSrc.includes(".cntBadge{position:absolute;right:6px;bottom:4px") &&
     uiSrc.includes(".elemBadge{position:absolute") && uiSrc.includes(".rarStars{position:absolute"),
     "格子稀有度底＋元素光暈、元素徽章＋星級、數量右下小字");

  /* 首頁登入式＋選角不閃 fallback */
  ok(cssSrc.includes("首頁登入式")&&cssSrc.includes("var(--key-visual) 62% 64%/cover")&&
     !cssSrc.includes("background:#8fd3f4"),"首頁主視覺全屏 cover、無藍帶");
  ok(cssSrc.includes("開局教學：下方中央")&&
     readFileSync(join(root,"js/progression.js"),"utf8").includes("G.questIdx>0"),
     "開局教學下方中央一次一條、進城結束");
  ok(readFileSync(join(root,"js/main/charselect.js"),"utf8")
       .includes("世界中不顯示自己名牌"),"自己名牌僅選角預覽、世界中移除");
  ok(html.includes('id="modelLoading"')&&
     readFileSync(join(root,"js/characters/hero.js"),"utf8").includes("armModelLoad")&&
     readFileSync(join(root,"js/main/init.js"),"utf8").includes("hero.armModelLoad(G.charId)"),
     "只載上次玩的模型、另一位選角才載、載入轉圈等待");

  ok(!html.includes('id="uiCoins"')&&!html.includes('id="uiKills"')&&
     cssSrc.includes("HUD 原神式重排")&&cssSrc.includes("#topRight .chip{width:42px"),
     "頂部無貨幣/波次膠囊、右上小圓圖示鈕");

  ok(cssSrc.includes("安全區＋直放無黃框")&&
     cssSrc.includes("#stage{border:0;outline:none;box-shadow:none")&&
     uiSrc.includes("padding-left:var(--sa-left-x,var(--sa-left,0px))")&&
     cssSrc.includes("body.forced-land #topLeft{top:7px;left:max(10px,env(safe-area-inset-top,0px))}"),
     "舞台無邊框、全屏面板吃 safe-area、forced-land insets 換邊");
  ok(readFileSync(join(root,"js/core.js"),"utf8").includes("overscan")&&
     html.includes("viewport-fit=cover"),
     "舞台以 visualViewport 填滿＋overscan、viewport-fit=cover");
  ok(readFileSync(join(root,"js/core.js"),"utf8").includes("vv.scale>1.01")&&
     !readFileSync(join(root,"js/core.js"),"utf8").includes("vv.height>innerHeight*0.75")&&
     cssSrc.includes("html,body{height:100dvh}"),
     "舞台以 inner 尺寸（100dvh）填滿無黑條、僅縮放時用 visualViewport");
  ok(cssSrc.includes("首頁原神登入式按鈕")&&
     cssSrc.includes("animation:startBreath")&&
     cssSrc.includes("#startBtn::after")&&
     readFileSync(join(root,"js/main/start.js"),"utf8").includes('class=\\"startLv\\"'),
     "首頁底部中央襯線白字＋細金線呼吸光暈、Lv 小字旁註、無奶油膠囊");

  ok(html.indexOf("css/style.css")<html.indexOf("css/ui.css")&&
     !html.includes("design-tokens")&&
     uiSrc.includes("--u-cream:#f2ead8")&&uiSrc.includes("#shopTabs button.on")&&
     uiSrc.includes('grid-template-areas:"tabs detail" "list detail"')&&
     readFileSync(join(root,"DESIGN.md"),"utf8").includes("css/ui.css")&&
     readFileSync(join(root,"README.md"),"utf8").includes("DESIGN.md"),
     "介面系統 ui.css 從零重寫（頂部tab+格子+詳情）＋DESIGN.md 同步");

  const fxCore=readFileSync(join(root,"js/fx/core.js"),"utf8");
  const enemyAi=readFileSync(join(root,"js/enemy-ai.js"),"utf8");
  ok(fxCore.includes("function fxConformMat")&&fxCore.includes("polygonOffsetFactor=-4")&&
     enemyAi.includes("telegraphPolarGeo")&&enemyAi.includes("fxConformMat")&&
     !enemyAi.includes("CircleGeometry(r,40)"),
     "敵人預警極座標格＋貼地形高度圖材質＋polygonOffset，坡地不破圖");
  const cfgSrc=readFileSync(join(root,"js/config.js"),"utf8");
  const coreSrc2=readFileSync(join(root,"js/core.js"),"utf8");
  ok(cfgSrc.includes("{pr:1.5, shadow:2048")&&!cfgSrc.includes("shadow:4096")&&
     coreSrc2.includes("devicePixelRatio||1,1.5")&&!coreSrc2.includes("new THREE.AmbientLight")&&
     readFileSync(join(root,"js/combat/skill.js"),"utf8").includes("var windLight=chargeLight")&&
     readFileSync(join(root,"js/combat/ult.js"),"utf8").includes("var fireLight=chargeLight"),
     "效能：像素比 cap 1.5、陰影上限 2048、戰鬥光源共用一盞、無 AmbientLight");
  ok(readFileSync(join(root,"js/player/move.js"),"utf8").includes("speedNow*2.2")&&
     readFileSync(join(root,"js/characters/vrm-loader.js"),"utf8").includes('["torso","spine",0.35]')&&
     readFileSync(join(root,"js/characters/vrm-loader.js"),"utf8").includes("relQuatT"),
     "角色：步頻對齊步幅不滑步、retarget 軀幹頸部分攤＋零配置暫存");

  ok(cssSrc.includes("右上功能 icon（原神式）：無底圓")&&
     cssSrc.includes("#topRight .chip svg{width:24px")&&
     cssSrc.includes("drop-shadow(0 1px 3px rgba(0,0,0,.65))"),
     "右上 icon 無黑底圓、純白圖示＋drop-shadow、觸控區 42px");
  const uiCore=readFileSync(join(root,"js/ui/core.js"),"utf8");
  ok(cssSrc.includes("五顆全半透明白灰底")&&
     cssSrc.includes('#btnAtk,#btnSkill,#btnUlt,#btnJump,#btnDash,')&&
     cssSrc.includes("#actions .abtn svg{stroke:#fff;fill:#fff;")&&
     uiCore.includes('setAttribute("fill","#fff")')&&
     uiCore.includes('ue.css+"8c"')&&
     !uiCore.includes('"--skillGlow",se.css')&&
     !uiCore.includes("se.css+\"b3\"")&&!uiCore.includes("ue.css+\"cc\""),
     "技能鈕統一白灰底白圖示、無彩色底/光暈、元素色只淡留大招能量環");
  const decorSrc=readFileSync(join(root,"js/world/decor.js"),"utf8");
  ok(decorSrc.includes("function softPillarMat")&&decorSrc.includes("fres=pow(abs(dot")&&
     decorSrc.includes("function softDiscMat")&&decorSrc.includes("function pillarMotes")&&
     !decorSrc.includes("RingGeometry(4.85,5.2")&&!decorSrc.includes("RingGeometry(2.5,2.85")&&
     readFileSync(join(root,"js/main/loop.js"),"utf8").includes("sf.pillar.material.uniforms.uTime")&&
     readFileSync(join(root,"js/ui/map.js"),"utf8").includes("p.pillar.material.uniforms.uTime"),
     "神像/傳送門光柱 fresnel 羽化＋地面徑向羽化＋上升光粒、無硬邊光圈");
  const animSrc=readFileSync(join(root,"js/player/animate.js"),"utf8");
  const atkSrc=readFileSync(join(root,"js/combat/attack.js"),"utf8");
  ok(atkSrc.includes("命中停頓")&&animSrc.includes("動作原則層")&&
     animSrc.includes("clamp(hero.torso.rotation.y,-0.78,0.78)")&&
     animSrc.includes("重心前送"),
     "普攻：預備→揮擊→命中停頓→收招、軀幹限扭、重心轉移踏步、頭看目標");
  ok(animSrc.includes("蓄力姿勢依武器專屬蓄勢")&&
     ["daggers:","greatsword:","katana:","orb:","bow:","hammer:","mace:","spear:"].every(k=>animSrc.includes(k))&&
     !animSrc.includes("armR.rotation.set(-2.5-chK*0.5"),
     "蓄力：八武器專屬蓄勢姿勢、平滑入勢、滿階微震");
  ok(uiSrc.includes("介面元件系統（從零重寫")&&uiSrc.includes("background:var(--u-paper)")&&
     uiSrc.includes("#shopBar,#bagBar,#forgeBar{display:none}"),
     "介面層次：深色半透明格子區、撤頂部屬性列");
  ok(moveSrc.includes("G.blink")&&atkSrc.includes("function startBlink")&&
     !readFileSync(join(root,"js/combat/skill.js"),"utf8").includes("G.px=tgt.x+")&&uiSrc.includes("#settingsBody{flex:1 1 auto;min-height:0;display:grid"),
     "技能位移平滑blink＋設定左分類右選項列");
  const loopSrc=readFileSync(join(root,"js/main/loop.js"),"utf8");
  ok(loopSrc.includes("Math.min(1/30,dtRaw)")&&
     moveSrc.includes("clamp(isFinite(dt)?dt:0,0,1/30)")&&
     moveSrc.includes("subN")&&moveSrc.includes("(sprint?8.2:5.6)"),
     "移動防瞬移：dt clamp 1/30、單幀位移上限0.2m、速度上限、跑速5.6/疾跑8.2");

  /* 原神任務介面＋場景層次（20261225l）：委託左清單右詳情、場景底非純白 */
  const progSrc=readFileSync(join(root,"js/progression.js"),"utf8");
  ok(uiSrc.includes(".questLayout{display:grid;grid-template-columns:minmax(240px,38%)")&&
     uiSrc.includes(".questItem.sel{")&&uiSrc.includes(".questDetail{")&&
     uiSrc.includes(".rewardCell{")&&progSrc.includes("questDetailHtml")&&
     progSrc.includes("data-qsel")&&progSrc.includes("boardSelId"),
     "委託左清單38%+右詳情（選中高亮/獎勵格/接取鈕）");
  ok(uiSrc.includes("repeating-linear-gradient(45deg")&&
     uiSrc.includes("inset 0 0 140px")&&uiSrc.includes("rgba(64,140,140,.34)"),
     "介面場景底：深青綠光暈+菱格紋+暗角、半透明漸層面板");
  /* 移動全機制（20261225l） */
  const inputSrc=readFileSync(join(root,"js/input.js"),"utf8");
  ok(inputSrc.includes("if(e.repeat)return")&&inputSrc.includes("!e.repeat)doDash()")&&
     inputSrc.includes("clearAllInput")&&inputSrc.includes("visibilitychange"),
     "輸入：Shift/Space連發守衛、失焦清輸入不卡鍵");
  ok(atkSrc.includes("function addImpulse")&&atkSrc.includes("addImpulse(fx*st.lunge")&&
     !atkSrc.includes("G.vx+=fx*st.lunge")&&
     readFileSync(join(root,"js/combat/charge.js"),"utf8").includes("addImpulse(fx*")&&
     enemiesSrc.includes("addImpulse(kdx/kd*2.6"),
     "突進/蓄力/擊退走衝量通道，不滑出原位");
  ok(moveSrc.includes("Math.exp(-dt*9)")&&moveSrc.includes("resolveColliders")&&
     moveSrc.includes("coyoteT")&&moveSrc.includes("jumpBufT")&&
     moveSrc.includes("瞬身期間不累積輸入速度"),
     "衝量衰減有界、子步進碰撞沿牆滑、土狼時間+跳躍預輸入");
  ok(loopSrc.includes("camDistSm")&&loopSrc.includes("camLook")&&
     readFileSync(join(root,"js/combat/ult-weapons.js"),"utf8").includes("G.dashCd=0.45"),
     "鏡頭距離/注視點平滑、衝刺冷卻防連續瞬移");

  /* 養成原神武器介面（20261225n）：左預覽右資訊＋分頁籤＋底部格列 */
  const growSrc=readFileSync(join(root,"js/ui/grow.js"),"utf8");
    ok(growSrc.includes('var growTab="grow"')&&growSrc.includes("data-grow-tab")&&
     growSrc.includes("growStage")&&growSrc.includes("growPanel")&&
     uiSrc.includes("#growMain{min-height:0;display:grid;grid-template-columns:minmax(280px,37%)")&&
     uiSrc.includes(".growWeapon{position:relative;flex:none;width:92px"),
     "養成左大預覽右資訊、強化/突破/精煉分頁籤、底部武器格列完整名稱");
  ok(!uiSrc.includes(".growOps{")&&!growSrc.includes("growOps")&&
     uiSrc.includes(".growBtn.mini{min-width:0"),
     "養成一次只顯示一組操作、次要鈕小膠囊不變大黑圓");
  /* 正式模型保證（20261225n）：程序人偶永遠不可見、進世界前等待就緒 */
  const heroSrc=readFileSync(join(root,"js/characters/hero.js"),"utf8");
  const vrmSrc=readFileSync(join(root,"js/characters/vrm-loader.js"),"utf8");
  const charSrc=readFileSync(join(root,"js/main/charselect.js"),"utf8");
  const startSrc=readFileSync(join(root,"js/main/start.js"),"utf8");
  ok(!heroSrc.includes("setProxyVisible(true)")&&
     heroSrc.includes("程序人偶永遠不可見")&&
     heroSrc.includes("if(proxyShown)setProxyVisible(false)")&&
     heroSrc.includes("vrmFade=1;vrmFadeMats=[]"),
     "程序人偶永遠不可見，世界中只顯示正式模型");
  ok(heroSrc.includes("whenModelReady")&&heroSrc.includes("modelReady")&&
     charSrc.includes("載入中…")&&charSrc.includes("refreshCharConfirmBtn")&&
     startSrc.includes("正式模型未就緒不進世界"),
     "進世界前等待正式模型就緒，進入按鈕顯示載入中");
  ok(heroSrc.includes("不做淡入")&&
     vrmSrc.includes("model load timeout")&&vrmSrc.includes("if(!isFinite(dx))dx=0"),
     "模型就緒直接完整顯示不淡入、載入逾時回呼、hips位移NaN防護");

  /* 選角背景統一（20261225p）：兩位共用晨光藍金，切換不變 */
  ok(charSrc.includes("var CHAR_BACKDROP={")&&charSrc.includes("#7fb2e0")&&
     charSrc.includes("setCharBackdrop();")&&
     !charSrc.includes("CHAR_BACKDROPS")&&!charSrc.includes("#2e3a5c"),
     "選角兩位共用同一晨光藍金背景，切換角色背景不變");

  /* p 版：沉地/斑點/養成固定高/方向鍵/全面碰撞 */
  const villagePSrc=readFileSync(join(root,"js/world/village.js"),"utf8");
  const animQSrc=readFileSync(join(root,"js/player/animate.js"),"utf8");
  ok(moveSrc.includes("最終地面保證")&&moveSrc.includes("gy>G.py?gy:")&&
     animQSrc.includes("hero.hips.position.y,0.70")&&
     vrmSrc.includes("dy=Math.max(-0.35")&&vrmSrc.includes("mat.depthWrite=true")&&
     vrmSrc.includes('m.alpha==="MASK"&&m.tex>=0'),
     "角色Y不低於地形、hips下壓有下限、材質不斑點");
  ok(uiSrc.includes(".growOpWrap{padding-top:14px;height:196px")&&
     uiSrc.includes("grid-template-rows:auto minmax(0,1fr)")&&
     uiSrc.includes("width:92px;height:92px;aspect-ratio:1/1")&&
     !uiSrc.includes("linear-gradient(170deg,#f7f1df"),
     "養成操作區固定高、頂部方形格、預覽無框無底融入背景");
  ok(loopSrc.includes("camera.position.set(cx,cy,cz)")&&
     moveSrc.includes("只按方向鍵轉視角時站穩"),
     "方向鍵只轉視角，鏡頭軌道不切弦、角色不漂移繞圈");
  ok(decorSrc.includes("所有石頭都有碰撞")&&decorSrc.includes("r:0.44*ms")&&
     decorSrc.includes("r:0.4*s,h:1.5*s")&&villagePSrc.includes("r:0.34,h:1.05")&&
     moveSrc.includes("NPC 與怪物身體")&&moveSrc.includes("resolveOneCollider"),
     "石頭/菇/晶體/柵欄/NPC/怪物全有碰撞，滑牆不卡死");

  /* q 版：回饋內嵌、關介面恢復移動、全介面捲動、功能分開、商店填滿 */
  const hudSrc=readFileSync(join(root,"js/ui/hud.js"),"utf8");
  const bagSrc=readFileSync(join(root,"js/ui/bag.js"),"utf8");
  ok(inputSrc.includes("function resumeGameInput")&&inputSrc.includes("a.blur()")&&
     inputSrc.includes("joy.id=null")&&inputSrc.includes("cancelCharge()")&&
     (hudSrc.match(/resumeGameInput/g)||[]).length>=5&&
     mapUiSrc.includes("resumeGameInput")&&progSrc.includes("resumeGameInput")&&
     villagePSrc.includes("resumeGameInput"),
     "關閉任何介面清殘留輸入+blur焦點，角色恢復移動");
  ok(uiSrc.includes("#boardContent{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y")&&
     uiSrc.includes(".questList{min-height:0;overflow-y:auto")&&
     uiSrc.includes(".questDetail{min-height:0;overflow-y:auto")&&
     inputSrc.includes('attachDragScroll($("boardContent"),null)')&&
     inputSrc.includes("function bindBoardScroll")&&progSrc.includes("bindBoardScroll()")&&
     inputSrc.includes('attachDragScroll($("settingsMain"),null)')&&
     inputSrc.includes('attachDragScroll($("growList"),null,"x")'),
     "全介面捲動：pan-y/pan-x+overflow，委託左右欄各自可滑、滾輪可捲");
  ok(!growSrc.includes('data-act="equip"')&&!growSrc.includes("buyore")&&
     !growSrc.includes("鍛造同名")&&!shopSrc.includes('data-act="use"')&&
     bagSrc.includes('data-act="equip"')&&bagSrc.includes('data-act="unequip"')&&
     bagSrc.includes('data-act="use"')&&forgeSrc.includes('data-act="forge"')&&
     inputSrc.includes("功能分開：商店只買"),
     "功能分開：養成只強化突破精煉、背包裝備卸下使用、商店只買、鍛造只鍛造");
  ok(uiSrc.includes("grid-template-columns:repeat(auto-fill,84px);grid-auto-rows:84px")&&
     uiSrc.includes("grid-template-columns:repeat(auto-fill,72px);grid-auto-rows:72px")&&
     !uiSrc.includes("auto-fit,minmax(150px")&&!uiSrc.includes("align-content:stretch")&&
     uiSrc.includes(".weaponPreview.dPreview{width:min(132px,56%)")&&
     uiSrc.includes("min-width:min(148px,100%);max-width:100%"),
     "商店/背包/鍛造格子固定84px不撐滿、詳情圖縮小、按鈕不溢出");
  /* r 版：委託去重複資訊+清單壓扁、養成不顯示裝備狀態 */
  ok(!html.includes("boardSub")&&!progSrc.includes("隔日重置</small>")&&
     !progSrc.includes("questDetailHead")&&!progSrc.includes("questKind")&&
     !progSrc.includes("questRewardTitle")&&
     uiSrc.includes(".questItem{width:100%")&&uiSrc.includes("min-height:34px;padding:6px 12px")&&
     uiSrc.includes("#boardTabs{flex:1 1 auto;min-width:0")&&
     html.indexOf('id="boardTabs"')<html.indexOf('id="boardClose"'),
     "委託：無副標/日期重置/重複tag，tab併入標題列，條目單行壓扁一次看6條");
  ok(!growSrc.includes("裝備中")&&!growSrc.includes("eqMark")&&
     !growSrc.includes("eqBadgeBig")&&!uiSrc.includes(".eqBadgeBig")&&
     !uiSrc.includes(".growWeapon .eqMark"),
     "養成完全不顯示裝備狀態（無裝備中標籤、無綠勾）");
  ok(uiSrc.includes("#shopDetail,#bagDetail,#forgeDetail{grid-area:detail")&&
     uiSrc.includes("flex-direction:column;background:transparent;border:0;border-radius:0;box-shadow:none")&&
     !uiSrc.includes("#shopDetail::before")&&!uiSrc.includes(".questDetail::before")&&
     uiSrc.includes(".questDetail{min-height:0;overflow-y:auto")&&
     uiSrc.includes("background:transparent;border:0;border-radius:0;box-shadow:none}")&&
     uiSrc.includes("#settingsMain{min-height:0;overflow-y:auto")&&
     uiSrc.includes("#boardContent{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;\n  margin:10px 18px 14px;background:transparent"),
     "所有介面詳情區無面板框無底色，直接融入場景背景");
  ok(html.includes("20261226x")&&!html.includes("20261226w"),
     "版本參數 20261226x");
  { /* 自動更新（20261226c）：固定連結開啟自動跳最新版，只跳一次 */
    const verTxt=readFileSync(join(root,"version.txt"),"utf8").trim();
    ok(verTxt==="20261226x"&&html.includes('window.BUILD_VERSION="20261226x"'),
       "version.txt 與 index 內嵌 BUILD_VERSION 一致");
    ok(html.includes('fetch("version.txt",{cache:"no-store"})')&&
       html.includes('sessionStorage.getItem("canglan-auto-update")')&&
       html.includes('sessionStorage.setItem("canglan-auto-update",latest)')&&
       html.includes('u.searchParams.set("v",latest)')&&
       html.includes("location.replace(u.toString())"),
       "自動更新：no-cache 比對版本、不同跳 ?v=新版、sessionStorage 防迴圈只跳一次");
    ok(html.includes("/^https?:$/.test(location.protocol)")&&
       html.includes(".catch(function(){})")&&
       html.includes("latest===window.BUILD_VERSION"),
       "自動更新：file:// 不檢查、離線不報錯、同版本不動作");
  }
  { /* 右上 icon 具象剪影（20261226d）：實心白 SVG＋data-tip 名稱提示 */
    const tips=["地圖 M","商店 B","鍛造 H","背包 I","養成 G","委託・圖鑑・成就 L","設定 P"];
    ok(tips.every(t=>html.includes('data-tip="'+t+'"'))&&
       (html.match(/fill="#fff" fill-rule="evenodd"/g)||[]).length>=7&&
       cssSrc.includes("#topRight .chip::after{content:attr(data-tip)")&&
       cssSrc.includes("@media(hover:hover)")&&
       readFileSync(join(root,"DESIGN.md"),"utf8").includes("鐵鎚敲鐵砧"),
       "右上七顆具象剪影 icon（地圖/店鋪/鎚砧/背包/劍+箭頭/旗幟驚嘆號/齒輪）＋hover 名稱提示");
  }
  ok((uiSrc.match(/backdrop-filter:blur\(var\(--u-blur,14px\)\)/g)||[]).length===2 &&
     uiSrc.includes("rgba(26,58,64,.52)") && uiSrc.includes("rgba(8,22,27,.78)") &&
     uiSrc.includes("rgba(52,36,96,.58)") && !uiSrc.includes("#1b3a40"),
     "全屏介面霧感：根層唯一 backdrop blur＋上淺下深半透明漸層，養成紫星空半透明");
  /* 武器元素造型＋全遊戲無邊框＋原神版面（20261225s） */
  const heroSrcS=readFileSync(join(root,"js/characters/hero.js"),"utf8");
  const dataSrcS=readFileSync(join(root,"js/data.js"),"utf8");
  const shopSrcS=readFileSync(join(root,"js/ui/shop.js"),"utf8");
  const growSrcS=readFileSync(join(root,"js/ui/grow.js"),"utf8");
  ok(["0x0f9d8a","羽翼護手","0xc2410c","桿身冰晶簇","0x8b5cc7","刃面紫電弧","波紋環","金紋礦脈"].every(k=>heroSrcS.includes(k)) &&
     dataSrcS.includes('thunder:{name:"雷",css:"#9333ea",color:0xa855f7'),
     "八武器本體元素色造型（風青綠羽翼/火紅橙/冰晶/雷紫電弧/水波紋/岩金紋）、雷元素改紫");
  ok(shopSrcS.includes("elemBadge")&&shopSrcS.includes("rarStars")&&growSrcS.includes("elemBadge"),
     "格子元素徽章＋稀有度星級（商店/背包/鍛造/養成）");
  ok(!/border(?:-(?:top|bottom|left|right))?\s*:[^;}]*\b(?:solid|dashed|dotted)\b/.test(uiSrc) &&
     !/border(?:-(?:top|bottom|left|right))?\s*:[^;}]*\b(?:solid|dashed|dotted)\b/.test(cssSrc),
     "全遊戲無邊框：格子/卡片/tab/貨幣膠囊/容器靠底色間距選中態區分");
  ok(uiSrc.includes("#growInner{background:")&&uiSrc.includes("linear-gradient(180deg,rgba(52,36,96,.58)")&&
     uiSrc.includes('grid-template-areas:"tabs stage panel" "tabs op op"')&&
     growSrcS.includes('class=\"growTabs\"')&&growSrcS.includes('class=\"growOpWrap\"'),
     "武器強化深紫星空底、左分頁/中央大預覽/右數值/下材料");
  ok(mapUiSrc.includes("原神式右側傳送面板")&&uiSrc.includes("#mapPop{position:absolute;display:none;width:224px"),
     "地圖右側傳送面板（深色半透明無邊框）");
  ok(cssSrc.includes("#quest.plate{background:linear-gradient(90deg,rgba(10,16,20,.55)")&&
     uiSrc.includes("#npcDialog{position:absolute"),
     "HUD委託追蹤/NPC對話深色羽化淺字（全遊戲原神風格稽核）");

  /* 地圖傳送點擊＋選角重做＋村莊出生（20261225t） */
  const inputSrcT=readFileSync(join(root,"js/input.js"),"utf8");
  const stateSrcT=readFileSync(join(root,"js/state.js"),"utf8");
  const charSrcT=readFileSync(join(root,"js/main/charselect.js"),"utf8");
  ok(uiSrc.includes("#mapPop.show{display:block}")&&inputSrcT.includes("點錨點附近也算選中")&&
     inputSrcT.includes('if(mapSelZone)teleportTo(mapSelZone)'),
     "地圖點傳送門右側面板出現、點傳送真的傳送、點其他處關閉");
  ok(!html.includes("charPrev")&&!html.includes("charNext")&&!cssSrc.includes(".charArrow")&&
     cssSrc.includes(".charChoice.on{border:0;background:linear-gradient(180deg,rgba(232,207,150,.92)")&&
     !cssSrc.includes("box-shadow:0 0 0 2px rgba(255,233,176,.8)"),
     "選角無左右箭頭、底部卡選中金漸層無邊框環");
  ok(stateSrcT.includes("SPAWN_X=26,SPAWN_Z=56")&&charSrcT.includes("南城門外小徑")&&
     stateSrcT.includes("REVIVE_X=26,REVIVE_Z=24.5")&&
     readFileSync(join(root,"js/main/start.js"),"utf8").includes("clearSafeArrival(REVIVE_X,REVIVE_Z)"),
     "選角進世界出生城門外小徑、死亡復活回廣場噴泉南側");

  /* NPC 對話原神式＋介面提示去底部黑條（20261225u） */
  const villageSrcU=readFileSync(join(root,"js/world/village.js"),"utf8");
  const hudSrcU=readFileSync(join(root,"js/ui/hud.js"),"utf8");
  ok(uiSrc.includes("#npcDialog{position:absolute;left:0;right:0;bottom:0;z-index:60;display:none;pointer-events:auto")&&
     uiSrc.includes("#npcOptions{position:absolute;right:")&&uiSrc.includes("flex-direction:column")&&
     uiSrc.includes(".npcOptBtn:hover")&&uiSrc.includes("body.npc-talk #status")&&
     villageSrcU.includes('classList.add("npc-talk")')&&villageSrcU.includes('classList.remove("npc-talk")'),
     "NPC對話無框羽化、選項右側直列可點、開啟時收起HUD");
  ok(progSrc.includes("<kbd aria-hidden=\"true\">'+(i+1)")&&progSrc.includes('{label:"離開",act:"leave"}')&&
     inputSrcT.includes("(?:Digit|Numpad)([1-9])")&&inputSrcT.includes("b.click()"),
     "NPC選項提示數字快捷鍵、按鍵可選、含離開");
  ok(uiSrc.includes("#shopMsg,#forgeMsg,#growMsg,#bagMsg{position:absolute;left:50%")&&
     uiSrc.includes("pointer-events:none;opacity:0")&&
     !uiSrc.includes("#bagMsg:not(:empty)")&&
     hudSrcU.includes('uiMsg("已裝備");')&&hudSrcU.includes('uiMsg("已卸下");')&&
     !hudSrcU.includes("已裝備「")&&!hudSrcU.includes("已卸下「"),
     "介面提示羽化小字浮現無底部黑條、裝備/卸下只顯示已裝備/已卸下");

  /* 養成去底部訊息條＋提示簡短（20261225v） */
  const forgeSrcV=readFileSync(join(root,"js/ui/forge.js"),"utf8");
  ok(!hudSrcU.includes("uiMsg(item.name")&&!hudSrcU.includes("・基礎攻擊力 \"+weaponAtk")&&
     !hudSrcU.includes("被動提升"),
     "養成強化/突破/精煉成功無底部訊息條，結果看右側數值");
  ok(hudSrcU.includes('shopMsg("已購買");')&&shopSrcS.includes('shopMsg("已購買");')&&
     forgeSrcV.includes('forgeMsg("已鍛造");')&&forgeSrcV.includes('forgeMsg("已擁有")')&&
     !hudSrcU.includes("買了「")&&!shopSrcS.includes("買了「")&&!forgeSrcV.includes("鍛造完成"),
     "商店/鍛造/背包提示只留已裝備/已卸下/已購買/已鍛造羽化小字");

  /* NPC去✕＋成就/圖鑑狀態（20261225w） */
  ok(!html.includes("npcDialogClose")&&!uiSrc.includes("#npcDialogClose")&&
     !inputSrcT.includes("npcDialogClose"),
     "NPC對話無✕關閉鈕，離開選項＋Esc/F即可");
  ok(!progSrc.includes("已解鎖 ✓")&&progSrc.includes('class="achState"')&&
     progSrc.includes('class="achCheck"')&&progSrc.includes('class="achBar"')&&
     progSrc.includes('class="achDesc"')&&progSrc.includes('" locked")')&&
     uiSrc.includes(".achCard.locked")&&uiSrc.includes("filter:grayscale(1)")&&
     uiSrc.includes(".codexCell.locked"),
     "成就文案不接已解鎖/進度，右側金勾或進度條，未解鎖灰階disable，圖鑑同理");

  /* 星輝兌換原神格 */
  ok(!progSrc.includes("顆星輝換")&&progSrc.includes('class="exGrid"')&&
     progSrc.includes('class="exPrice"')&&progSrc.includes('class="exWallet"')&&
     uiSrc.includes(".exCell.cant{filter:grayscale(1)"),
     "星輝兌換格子圖示名稱數量、價格在下方、無敘述句、持有膠囊、不足灰階");

  const bagSrcX=readFileSync(join(root,"js/ui/bag.js"),"utf8");
  ok(!bagSrcX.includes("✓</span>已擁有")&&!bagSrcX.includes("目前裝備中"),
     "背包詳情無已擁有/目前裝備中廢話標籤");

  /* 圖鑑原神生物誌式 */
  ok(!progSrc.includes("未知的怪物")&&!progSrc.includes("擊敗後解鎖")&&
     progSrc.includes('class="codexLayout"')&&progSrc.includes("data-csel")&&
     progSrc.includes('class="codexDetail"')&&progSrc.includes('class="codexRow"')&&
     uiSrc.includes(".codexCell.locked{filter:grayscale(1)"),
     "圖鑑左格牆右詳情、未解鎖只顯示？灰階、無重複敘述");
  ok(!progSrc.includes("<span>生命</span>")&&!progSrc.includes("<span>攻擊</span>")&&
     progSrc.includes('class="codexDesc"')&&progSrc.includes("出現區域")&&
     progSrc.includes("已擊敗")&&progSrc.includes("CODEX_DESC")&&
     codexEntries().every(e=>e.desc&&e.zones),
     "圖鑑詳情無生命/攻擊數值，改介紹＋出現區域＋已擊敗次數");


  /* 載入瘦身＋效能守門＋委託變化＋文字對比（20261226b，版本參數已升 20261226c） */
  ok(!existsSync(join(root,"js/models/senluo.js"))&&
     !existsSync(join(root,"js/models/xingyao.js"))&&
     !existsSync(join(root,"js/models/xueling.js"))&&
     statSync(join(root,"css/key-visual.css")).size<280*1024,
     "已移除角色模型檔清除、主視覺壓至 280KB 以下");
  const coreSrcB=readFileSync(join(root,"js/core.js"),"utf8");
  const cfgSrcB=readFileSync(join(root,"js/config.js"),"utf8");
  ok(cfgSrcB.includes("blur:14")&&cfgSrcB.includes("blur:3")&&
     coreSrcB.includes('setProperty("--u-blur"')&&
     coreSrcB.includes("perfMeterOn=false")&&coreSrcB.includes("function perfTick")&&
     coreSrcB.includes("霧感介面")&&html.includes('id="perfBar"')&&
     inputSrcT.includes('"F9"'),
     "效能儀表預設隱藏、設定/F9開關、霧感blur跟畫質檔位走");
  ok(ctx.BOARD_DAILY_POOL.some(t=>t.event==="nightKill")&&
     ctx.BOARD_DAILY_POOL.some(t=>t.event==="eliteNoPotion")&&
     ctx.BOARD_DAILY_POOL.some(t=>t.event==="swimBuoy")&&
     ctx.BOARD_DAILY_POOL.some(t=>t.event==="portal")&&
     ctx.BOARD_DAILY_POOL.some(t=>t.event==="npcTalk"&&t.npc),
     "每日池含夜晚/不喝藥水/浮標/傳送點/找居民目標");
  { // 新委託事件行為＋舊存檔遷移
    const today=ctx.boardDayStr();
    ctx.G.board={day:today,daily:[],regional:[
      {id:"r_plain",kind:"regional",event:"zoneKill",zone:"plain",need:10,
       count:0,state:"available",text:"舊",coins:1,gems:1,ore:1},
      {id:"r_forest",kind:"regional",event:"zoneKill",zone:"forest",need:10,
       count:4,state:"active",text:"舊進行中",coins:1,gems:1,ore:1}]};
    ensureBoard();
    eq(boardQuestById("r_plain").event,"npcTalk","舊存檔未接取區域委託換新特色目標");
    eq(boardQuestById("r_forest").count,4,"舊存檔進行中委託保留進度到領獎");
    ctx.G.board={day:today,daily:[
      {id:"d0_nightKill",kind:"daily",event:"nightKill",need:2,count:0,
       state:"available",text:"夜",coins:1,gems:1,ore:1,zone:null,seen:[]},
      {id:"d1_eliteNoPotion",kind:"daily",event:"eliteNoPotion",need:1,count:0,
       state:"available",text:"精英",coins:1,gems:1,ore:1,zone:null,seen:[]},
      {id:"d2_portal",kind:"daily",event:"portal",need:3,count:0,
       state:"available",text:"傳送",coins:1,gems:1,ore:1,zone:null,seen:[]}],
      regional:makeRegionalQuests()};
    acceptBoardQuest("d0_nightKill");
    boardEvent("kill",{zone:"plain",night:false});
    eq(boardQuestById("d0_nightKill").count,0,"白天擊敗不計夜晚委託");
    boardEvent("kill",{zone:"plain",night:true});
    boardEvent("kill",{zone:"forest",night:true});
    eq(boardQuestById("d0_nightKill").state,"done","夜晚擊敗計入夜晚委託");
    acceptBoardQuest("d1_eliteNoPotion");
    boardEvent("potion",{});
    boardEvent("kill",{zone:"plain",elite:true});
    eq(boardQuestById("d1_eliteNoPotion").state,"active","喝藥水後打的精英不算");
    boardEvent("kill",{zone:"plain",elite:true});
    eq(boardQuestById("d1_eliteNoPotion").state,"done","不喝藥水打精英完成");
    acceptBoardQuest("d2_portal");
    boardEvent("portal",{zone:"forest"});
    boardEvent("portal",{zone:"forest"});
    eq(boardQuestById("d2_portal").count,1,"同一傳送點不重複計");
    boardEvent("portal",{zone:"lake"});boardEvent("portal",{zone:"snow"});
    eq(boardQuestById("d2_portal").state,"done","造訪三個傳送點完成");
  }
  ok(!uiSrc.includes("#b8ab8e")&&!uiSrc.includes("#9aa0a0")&&
     uiSrc.includes("--u-ink2:#dccdaa")&&
     uiSrc.includes("text-shadow:0 1px 3px rgba(0,0,0,.7)")&&
     cssSrc.includes(".oriLabel{color:#f6d38a}")&&
     cssSrc.includes("#cardStats div b{color:#ffe9a8")&&
     cssSrc.includes(".lgYou{color:#7dd3fc}"),
     "文字對比：深底淺字（次字/tab/灰字提亮、設定標籤淺金、tag陰影）");

  /* 開局引導＋城鎮擴建＋鏡頭防穿牆（20261226e） */
  {
    const villageSrc=readFileSync(join(root,"js/world/village.js"),"utf8");
    const loopSrcE=readFileSync(join(root,"js/main/loop.js"),"utf8");
    const startSrcE=readFileSync(join(root,"js/main/start.js"),"utf8");
    const moveSrcE=readFileSync(join(root,"js/player/move.js"),"utf8");
    const decorSrcE=readFileSync(join(root,"js/world/decor.js"),"utf8");
    ok(QUESTS[0].text==="前往風鈴村"&&QUESTS[0].event==="village"&&
       QUESTS[1].event==="kill"&&moveSrcE.includes('questEvent("village")')&&
       moveSrcE.includes("questProg")&&startSrcE.includes("questVer===2")&&
       !startSrcE.includes('toast("委託："'),
       "開局首條主線前往風鈴村（追蹤距離、進城完成、舊存檔索引遷移、進世界不跳委託橫幅）");
    ok(villageSrc.includes("南城門：雙塔")&&villageSrc.includes("主街道石板路")&&
       villageSrc.includes("中央廣場噴泉")&&villageSrc.includes("風車塔")&&
       villageSrc.includes('shopSign("鐵匠鋪"')&&villageSrc.includes('shopSign("雜貨店"')&&
       villageSrc.includes("__windmillBlades")&&CFG.world.villageR===32&&
       decorSrcE.includes("_geoCache")&&decorSrcE.includes("出生小徑"),
       "風鈴村城鎮：城門雙塔/主街石板/廣場噴泉/風車/鐵匠鋪雜貨店、安全區涵蓋全城、共用幾何材質");
    ok(loopSrcE.includes("function camClipDistance")&&
       loopSrcE.includes("鏡頭防穿牆")&&loopSrcE.includes("camClipSm")&&
       loopSrcE.includes("拉近快（不穿牆）、回遠慢"),
       "鏡頭防穿牆：射線對碰撞圓柱求交、平滑拉近回遠、首幀定位");
  }

  /* 安全區換軸＋名牌文字（20261226k） */
  {
    const decorSrc=readFileSync(join(root,"js/world/decor.js"),"utf8");
    const villageSrc2=readFileSync(join(root,"js/world/village.js"),"utf8");
    const mapSrc=readFileSync(join(root,"js/ui/map.js"),"utf8");
    ok(cssSrc.includes("body.forced-land{--sa-top:env(safe-area-inset-left,0px);--sa-right:env(safe-area-inset-bottom,0px);")&&
       cssSrc.includes("--sa-bottom:env(safe-area-inset-right,0px);--sa-left:env(safe-area-inset-top,0px)}")&&
       cssSrc.includes("#charHead{left:max(22px,var(--sa-left));top:max(18px,var(--sa-top))}")&&
       cssSrc.includes("#charRailWrap{padding-left:max(14px,var(--sa-left-x))}")&&
       cssSrc.includes("#charInfo{padding-right:max(30px,var(--sa-right))}")&&
       cssSrc.includes("#comboHud{right:calc(16px + var(--sa-right))")&&
       cssSrc.includes("#snackBar{bottom:calc(88px + var(--sa-bottom))}")&&
       uiSrc.includes("padding-left:var(--sa-left-x,var(--sa-left,0px))")&&
       uiSrc.includes("#npcOptions{right:max(26px,var(--sa-right,0px));"),
       "安全區換軸：--sa-* 舞台軸變數（forced-land 瀏海→舞台左、home→舞台右），選角/HUD/介面/對話共用");
    ok(cssSrc.includes("#zoneName{color:#fff;")&&
       cssSrc.includes("#quest .prog{color:#ffe9a8}")&&
       decorSrc.includes('g.fillStyle="#fde68a";g.fillText("靠近回復生命"')&&
       !decorSrc.includes('fillStyle="#99f6e4"')&&
       villageSrc2.includes("g.strokeText(name,192,70)")&&
       !mapSrc.includes("#065f46"),
       "名牌文字：白/淡金＋深色陰影描邊，不用綠字貼草地天空");
  }

  ok(cssSrc.includes("--sa-left-x:calc(var(--sa-left) + min(var(--sa-left),12px))")&&
     cssSrc.includes("#topLeft{left:max(10px,var(--sa-left-x))}")&&
     cssSrc.includes("#charRailWrap{padding-left:max(14px,var(--sa-left-x))}")&&
     cssSrc.includes("mask-image:linear-gradient(180deg,transparent,#000 4%,#000 96%,transparent)"),
     "左緣糊字：瀏海邊再多讓12px避狀態列模糊帶、羽化遮罩縮至4%不蓋文字");

  ok(uiSrc.includes("@container (max-height:450px)")&&
     uiSrc.includes(".achCard{gap:10px;padding:7px 12px")&&
     uiSrc.includes(".exGrid{grid-template-columns:repeat(auto-fill,88px);gap:10px}")&&
     uiSrc.includes("#shopList,#bagList,#forgeList{grid-template-columns:repeat(auto-fill,72px);grid-auto-rows:72px;gap:7px;padding:11px}"),
     "矮高度緊湊卡片：@container看舞台高，成就橫列/兌換88px/背包類72px");

  ok(cssSrc.includes("#startBtn,#changeCharBtn,#newGameBtn{left:max(clamp(28px,5cqw,72px),calc(var(--sa-left-x) + 18px));")&&
     cssSrc.includes("#startBtn{bottom:calc(66px + var(--sa-bottom))")&&
     cssSrc.includes("#newGameBtn{bottom:calc(28px + var(--sa-bottom))"),
     "首頁選項組：左緣對齊往內移＋安全區、繼續冒險主選項");

  ok(html.includes('id="newGameConfirm"')&&html.includes('id="newGameCancel"')&&
     cssSrc.includes("#newGameConfirm{position:absolute;z-index:25;")&&
     readFileSync(join(root,"js/main/start.js"),"utf8").includes("hideNewGameConfirm"),
     "重新開始確認浮層：左列上方小浮層不擋三選項、取消可回去");
  /* 敵人名牌原神式：頭上只有 Lv.＋細紅血條，無精英/BOSS/名字大標籤；
     頂部交戰血條名字・稱號 Lv.；模型分層與金冠飾 */
  {
    const markersSrc=readFileSync(join(root,"js/characters/markers.js"),"utf8");
    const detailSrc=readFileSync(join(root,"js/characters/monster-detail.js"),"utf8");
    const enemiesSrc=readFileSync(join(root,"js/enemies.js"),"utf8");
    const aiSrc=readFileSync(join(root,"js/enemy-ai.js"),"utf8");
    const behSrc=readFileSync(join(root,"js/enemy-behavior.js"),"utf8");
    ok(markersSrc.includes('g.fillText("Lv."+level')&&
       markersSrc.includes('g.fillStyle="#e5322d"')&&
       !markersSrc.includes("tierMarkerSprite")&&
       !markersSrc.includes("💀")&&!markersSrc.includes("👑")&&
       !enemiesSrc.includes("tierMarkerSprite"),
       "敵人頭上只有 Lv.＋細紅血條，無精英/BOSS 文字標籤");
    ok(aiSrc.includes('boss.def.name+(boss.def.title?"・"+boss.def.title:"")+"　Lv."')&&
       !aiSrc.includes("· 區域 Boss")&&
       aiSrc.includes("e.elite&&engaged&&!pSafe")&&
       readFileSync(join(root,"css/style.css"),"utf8").includes("#bossTrack{height:7px"),
       "頂部交戰血條：名字・稱號 Lv.＋細長紅條，交戰才出現");
    ok(Object.values(MONSTER_TYPES).filter(m=>m.boss).every(m=>!!m.title)&&
       detailSrc.includes("function mPolish")&&
       detailSrc.includes("MeshStandardMaterial")&&
       detailSrc.includes("金冠飾")&&
       enemiesSrc.includes("mPolish(group,def,elem"),
       "Boss 皆有稱號；模型材質分層＋元素核心＋金冠飾");
    ok(aiSrc.includes("前搖蓄勢姿態")&&aiSrc.includes("死亡消散")&&
       aiSrc.includes("auraElem")&&behSrc.includes("不跳招式名稱"),
       "前搖後仰蓄勢/死亡消散粒子/元素附著圖示/技能不跳名稱");
  }
  /* Boss 競技場流程（原神式）：專屬場地淨空/沉睡觸發/脫戰重置/星輝之花領獎重生 */
  {
    const arenaSrc=readFileSync(join(root,"js/boss-arena.js"),"utf8");
    const enemiesSrc2=readFileSync(join(root,"js/enemies.js"),"utf8");
    const aiSrc2=readFileSync(join(root,"js/enemy-ai.js"),"utf8");
    const behSrc2=readFileSync(join(root,"js/enemy-behavior.js"),"utf8");
    const arenaDefs=[...readFileSync(join(root,"js/data.js"),"utf8")
      .matchAll(/\{type:"(\w+)",\s*x:-?\d+,\s*z:-?\d+,\s*r:(\d+),elem:"\w+"\}/g)]
      .map(m=>({type:m[1],r:Number(m[2])}));
    ok(arenaDefs.length===5&&
       arenaDefs.every(a=>a.r>=36&&a.r<=40&&MONSTER_TYPES[a.type]&&MONSTER_TYPES[a.type].boss),
       "五隻 Boss 各有專屬場地（半徑 36-40 大場繞圈）");
    ok(enemiesSrc2.includes("BOSS_ARENA_CLEAR_PAD=16")&&
       enemiesSrc2.includes("增援不刷進 Boss 場地＋緩衝帶")&&
       aiSrc2.includes("Boss 不出自己的場地")&&
       !aiSrc2.includes("pushOutOfBossArenas"),
       "競技場淨空：場地＋緩衝帶不生成小怪精英、無空氣牆、Boss 不出界");
    ok(enemiesSrc2.includes('bossState:isBoss?"sleeping"')&&
       arenaSrc.includes("function wakeBoss")&&arenaSrc.includes("pDist<a.r-2")&&
       behSrc2.includes('e.bossState==="sleeping"'),
       "Boss 中央沉睡，玩家進場或先手攻擊才甦醒");
    ok(arenaSrc.includes("function disengageBoss")&&arenaSrc.includes("pDist>a.r+14")&&
       arenaSrc.includes("function resetBossToSleep")&&arenaSrc.includes("e.hp=e.maxHp")&&
       arenaSrc.includes("G.over&&e.bossState"),
       "離場太遠/死亡脫戰，回中央回滿再沉睡");
    ok(arenaSrc.includes("function spawnBossFlower")&&arenaSrc.includes("function claimBossFlower")&&
       arenaSrc.includes("weaponByElem(f.elem)")&&arenaSrc.includes("respawnT=CFG.enemy.bossRespawn")&&
       enemiesSrc2.includes("spawnBossFlower(e,rw)")&&
       readFileSync(join(root,"index.html"),"utf8").includes('id="bossFlowerPrompt"'),
       "星輝之花領獎一次給齊（武器必掉），領完重生沉睡");
    ok(arenaSrc.includes("不領獎離開場地一段距離")&&arenaSrc.includes("pDist>a.r+30"),
       "不領獎花留著不重生，離場一段距離才重置");
  }
    ok(readFileSync(join(root,"index.html"),"utf8").includes('rel="icon" type="image/svg+xml" href="favicon.svg"')&&
       readFileSync(join(root,"favicon.svg"),"utf8").includes("<svg"),
       "書籤 favicon 為可推送的 SVG（不再指向線上 404 的 PNG）");
    const hudSrc2=readFileSync(join(root,"js/ui/hud.js"),"utf8");
    ok(growSrc.includes('atCap?"突破":"強化"')&&growSrc.includes('["detail","詳情"]')&&
       hudSrc2.includes('growTab="grow"; /* 突破完自動回強化頁 */'),
       "養成三頁詳情/強化/精煉，上限自動變突破、突破完自動回強化");
    ok(growSrc.includes("function growPlan")&&growSrc.includes("一鍵放入")&&
       growSrc.includes("強化完成")===false&&hudSrc2.includes("強化完成")&&
       hudSrc2.includes("突破完成")&&hudSrc2.includes("精煉完成"),
       "一鍵放入填到上限一次升多級，完成有數值結算");
    const arenaSrc2=readFileSync(join(root,"js/boss-arena.js"),"utf8");
    ok(arenaSrc2.includes("完全不畫圓圈線條")&&arenaSrc2.includes("地景標記")&&
       !arenaSrc2.includes("edgeMat")&&!arenaSrc2.includes("wantEdge")&&
       !arenaSrc2.includes("telegraphPolarGeo(a.r-2.2")&&
       arenaSrc2.includes("等玩家離開場地"),
       "場地完全無圓圈線條物件（交戰也不浮現），只靠地景標記");
    { /* 場地地面無色片（20261226w）：無 disc/材質過渡橢圓，冰湖熔岩不規則羽化 */
      const terrSrc=readFileSync(join(root,"js/world/terrain.js"),"utf8");
      ok(!arenaSrc2.includes("telegraphPolarGeo(0,a.r")&&
         !arenaSrc2.includes("var disc=")&&
         arenaSrc2.includes("不鋪任何地面色片")&&
         terrSrc.includes("function naturalPatch")&&
         !terrSrc.includes("CircleGeometry(17,36)")&&
         !terrSrc.includes("CircleGeometry(15,36)"),
         "Boss 場地無地面 disc 色塊，冰湖/熔岩池不規則湖岸羽化貼地形");
    }
    { /* 警戒遲滯防震盪（20261226u）：邊界距離站著不動狀態穩定 */
      const behSrc=readFileSync(join(root,"js/enemy-behavior.js"),"utf8");
      ok(behSrc.includes("var leash=e.boss?56:62")&&behSrc.includes("eb.aggroCd=3")&&
         behSrc.includes("eb.chaseT>1.2")&&
         behSrc.includes('e.boss&&e.bossState==="returning"')&&
         arenaSrc2.includes("st.wakeCd=3")&&arenaSrc2.includes("pDist<a.r-14"),
         "警戒/脫戰半徑拉開遲滯＋冷卻＋最短停留，Boss 回位不立刻再警戒");
      /* 模擬：玩家停在舊震盪距離 dist=40（警戒46/舊牽繩38之間）5 秒，
         狀態切換次數上限 2（警戒→追擊後穩定，不來回切） */
      let state="idle",alert=0,chaseT=0,aggroCd=0,switches=0;
      const dt=1/60,dist=40,aggro=46,leash=56;
      for(let i=0;i<300;i++){
        if(state==="idle"||state==="return"){
          if(dist<aggro&&aggroCd<=0){alert+=dt*(1.6-dist/aggro*0.9);
            if(alert>=0.55){state="alert";switches++;}}
        }else if(state==="alert"){state="chase";chaseT=0;switches++;}
        else if(state==="chase"){chaseT+=dt;
          if(chaseT>1.2&&dist>leash){state="return";aggroCd=3;switches++;}}
        aggroCd=Math.max(0,aggroCd-dt);
      }
      ok(switches<=2&&state==="chase",
         `邊界距離停留 5 秒狀態不震盪（切換 ${switches} 次）`);
    }
    { /* Boss 場地周邊小怪（20261226w）：緩衝帶淨空＋行為脫戰不卡邊界 */
      const behSrc3=readFileSync(join(root,"js/enemy-behavior.js"),"utf8");
      const aiSrc3=readFileSync(join(root,"js/enemy-ai.js"),"utf8");
      const enSrc3=readFileSync(join(root,"js/enemies.js"),"utf8");
      ok(behSrc3.includes("arenaBlock")&&behSrc3.includes('e.state="return"')&&
         behSrc3.includes("Boss 場內不打小怪戰")&&
         aiSrc3.includes("巡邏不進 Boss 場地＋緩衝帶")&&
         !aiSrc3.includes("pushOutOfBossArenas(e.x"),
         "追進場/玩家在場內：小怪脫戰退回領地，不用空氣牆卡邊界");
      const arenas=[...readFileSync(join(root,"js/data.js"),"utf8")
        .matchAll(/\{type:"(\w+)",\s*x:(-?\d+),\s*z:(-?\d+),\s*r:(\d+),elem:"\w+"\}/g)]
        .map(m=>({type:m[1],x:+m[2],z:+m[3],r:+m[4]}));
      const initSec=enSrc3.slice(enSrc3.indexOf("function spawnInitial"),
        enSrc3.indexOf("function scheduleRespawn"));
      const camps=[...initSec.matchAll(/\["(\w+)",(-?\d+),(-?\d+)\]/g)]
        .map(m=>({type:m[1],x:+m[2],z:+m[3]}));
      ok(arenas.length===5&&camps.length>=40&&
         camps.every(c=>arenas.every(a=>
           Math.hypot(c.x-a.x,c.z-a.z)>=a.r+16)),
         "全部營地與精英領地都在 Boss 場地＋緩衝帶外");
    }
ok(cssSrc.includes("width:min(262px,64cqw)")&&cssSrc.includes("max-height:132px")&&
     cssSrc.includes("calc(var(--sa-left-x) + 34px)"),
     "首頁確認浮層小尺寸霧感、直握左緣避開狀態列模糊帶");
  { /* 靜態大檔獨立快取＋回饋診斷＋首頁三選項定位（20261226s） */
    const coreSrc=readFileSync(join(root,"js/core.js"),"utf8");
    const setSrc=readFileSync(join(root,"js/ui/settings.js"),"utf8");
    const vrmSrc=readFileSync(join(root,"js/characters/vrm-loader.js"),"utf8");
    ok(html.includes('href="css/key-visual.css"')&&!html.includes("key-visual.css?v=")&&
       html.includes('src="js/vendor/three.min.js"')&&!html.includes("three.min.js?v=")&&
       html.includes('href="css/style.css?v=20261226x"'),
       "主視覺與 three.min.js 不綁版號獨立快取，一般樣式仍帶版號");
    ok(vrmSrc.includes('MODEL_ASSET_VERSION="20261226"')&&
       !vrmSrc.includes("getElementsByTagName"),
       "角色模型固定資產版號，改版不重下載");
    ok(coreSrc.includes("function recordLastError")&&
       coreSrc.includes('localStorage.setItem("canglan-last-error"')&&
       coreSrc.includes("window.__lastError=rec"),
       "最近一次錯誤紀錄（訊息/時間/版本/畫面，獨立 key 不碰存檔）");
    ok(setSrc.includes('"遊戲版本":f.version')&&setSrc.includes('"最近錯誤":f.lastError')&&
       setSrc.includes('"裝置":f.device')&&setSrc.includes("window.BUILD_VERSION"),
       "意見回饋自動附版本/最近錯誤/裝置，表單不新增欄位");
    { /* 比例版面（20261226t：首頁三選項 flex 文件流、無寫死 px 定位 */
      const prop=cssSrc.slice(cssSrc.indexOf("比例版面（20261226t"));
      ok(prop.includes("#cardInner h1{margin-bottom:auto}")&&
         prop.includes("#changeCharBtn{order:1}")&&prop.includes("#startBtn{order:2}")&&
         prop.includes("#newGameBtn{order:3}")&&
         prop.includes("position:static;left:auto")&&
         prop.includes("bottom:calc(27cqh"),
         "首頁三選項 flex 流式左下整組，確認浮層偏移用 cqh 比例");
      ok(!/#(startBtn|changeCharBtn|newGameBtn)[^{]*\{[^}]*\b(top|left|bottom):\d+px/.test(prop),
         "首頁關鍵元件無寫死 px 的 top/left/bottom 定位");
      ok(prop.includes("#bossBar{top:calc(clamp(")&&
         prop.includes("#tutorialSnack{bottom:calc(clamp("),
         "Boss 血條/教學提示縱向偏移改比例 clamp");
    }
  }
{ /* 戰鬥機制（20261226x）：體力/霸體/ICD/戰技CD/大招能量/初始背包 */
  const allSrc=["js/state.js","js/ui/core.js","js/combat/skill.js",
    "js/combat/ult.js","js/combat/charge.js","js/player/move.js",
    "js/main/start.js","index.html","css/style.css"]
    .map(f=>readFileSync(join(root,f),"utf8")).join("\n");
  ok(!allSrc.includes("TEST_MODE")&&!allSrc.includes("testInventory")&&
     !allSrc.includes("testModeBadge"),"測試功能與標示全移除");
  eq(CFG.stamina.max,100,"體力上限 100");
  eq(chargeStaminaCost("daggers"),20,"雙短劍蓄力耗體力 20");
  eq(chargeStaminaCost("spear"),25,"長槍蓄力耗體力 25");
  eq(chargeStaminaCost("orb"),40,"法器蓄力耗體力 40");
  eq(chargeStaminaCost("bow"),10,"長弓蓄力耗體力 10");
  ok(isHeavyCharge("greatsword")&&isHeavyCharge("hammer")&&
     CFG.stamina.heavyDrain>0,"雙手大劍/大錘按住持續耗體力");
  // 體力消耗/延遲回復/疲勞門檻模擬
  ctx.G.stamina=100;ctx.G.staminaDelay=0;ctx.G.staminaExhausted=false;
  ok(spendStamina(20)&&ctx.G.stamina===80,"蓄力扣體力");
  updateStamina(0.5,false);eq(ctx.G.stamina,80,"停用 1 秒內不回復");
  updateStamina(1,false);ok(ctx.G.stamina>80,"延遲後開始回復");
  ctx.G.stamina=15;ok(!spendStamina(20)&&ctx.G.stamina===15,"體力不足不能蓄力");
  drainStamina(15);ok(ctx.G.staminaExhausted,"耗盡進入疲勞");
  ctx.G.staminaDelay=0;updateStamina(1,false);
  ok(ctx.G.staminaExhausted,"疲勞未回門檻前維持");
  updateStamina(1,false);ok(!ctx.G.staminaExhausted,"回滿 20 解除疲勞");
  // 戰技 CD / 大招能量
  for(const e of ELEM_ORDER)ok(ELEM[e].skill.cd>=3.6&&ELEM[e].skill.cd<=6,
    `${e} 戰技冷卻 ${ELEM[e].skill.cd} 秒`);
  eq(CFG.combat.ultCost,100,"大招能量需求 100");
  ok(CFG.combat.energyGain>0&&CFG.combat.energyGainKill>0&&
     CFG.combat.energyGainHurt>0,"命中/擊敗/受擊累積能量");
  const skillSrc=readFileSync(join(root,"js/combat/skill.js"),"utf8");
  const ultSrc=readFileSync(join(root,"js/combat/ult.js"),"utf8");
  ok(skillSrc.includes("G.skillCd=cfg.skill.cd")&&
     ultSrc.includes("G.energy<CFG.combat.ultCost")&&ultSrc.includes("G.energy=0"),
     "戰技進冷卻、大招滿能量才放且放完歸零");
  // 新存檔初始裝備 / 舊存檔保留
  const inv0=initialInventory();
  eq(Object.keys(inv0.owned).sort().join(),"a_navy,w_wind","新存檔只擁有初始武器＋斗篷");
  ok(inv0.potions.p_heal===3&&inv0.mats.ore===10&&
     Object.values(inv0.dup).every(v=>v===0)&&
     Object.values(inv0.mats.cores).every(v=>v===0),
     "新存檔少量藥水材料、無同名武器與突破核");
  const oldSave=migrateSave({v:3,level:20,coins:9999,
    inv:{owned:{w_wind:true,w_fire:true,w_light:true},
         equip:{weapon:"w_light",armor:"a_star",acc:"acc_star"},
         grow:{w_light:{lv:25,stars:2,rank:4}},dup:{w_light:2},
         mats:{ore:123,cores:{light:5}},potions:{p_heal:7}}});
  ok(oldSave.inv.owned.w_light&&oldSave.inv.grow.w_light.lv===25&&
     oldSave.inv.mats.ore===123&&oldSave.coins===9999,
     "既有存檔武器等級材料完整保留");
  ok(readFileSync(join(root,"js/main/start.js"),"utf8")
     .includes("var tpl=initialInventory()"),
     "applySave 以初始表補缺欄位、不清既有進度");
  // ICD + 精英/Boss 硬控免疫
  const mkEnemy=(boss,elite)=>({dead:false,boss,elite,type:"lavadragon",
    def:{boss:!!boss,barY:4},x:0,z:0,y:0,scale:1,state:"chase",
    homeX:0,homeZ:0,windup:0,hp:10000,maxHp:10000,
    burnT:0,burnTick:0,burnDps:0,slowT:0,freezeT:0,stunT:0,rootT:0,armorBreakT:0,
    group:{position:{x:0,y:0,z:0,clone(){return{x:0,y:0,z:0};}}},
    eb:{alert:1,alertT:0,recoverT:0,staggerT:0,downT:0,launchY:0,launchVy:0,
        poise:460,poiseMax:460,skillCd:9,aggroCd:0,chaseT:0,skill:null,
        poiseIdleT:99,poiseImmuneT:0,phase:1,slot:0,returning:false,
        alertMark:{visible:false}}});
  ctx.G.time=0;
  const mob=mkEnemy(false,false);
  ok(applyStatus(mob,"ice",2,"normal")&&mob.freezeT>0,"小怪可被凍結");
  mob.freezeT=0;ctx.G.time=0.5;
  ok(!applyStatus(mob,"ice",2,"normal")&&mob.freezeT===0,"ICD 內同來源不重複附著");
  ctx.G.time=3;
  ok(applyStatus(mob,"ice",2,"normal")&&mob.freezeT>0,"ICD 結束可再附著");
  const boss1=mkEnemy(true,true);ctx.G.time=10;
  applyStatus(boss1,"ice",3,"ult");applyStatus(boss1,"grass",3,"ult");
  applyStatus(boss1,"thunder",3,"ult");
  ok(boss1.freezeT===0&&boss1.rootT===0&&boss1.stunT===0&&boss1.slowT>0,
     "Boss 免疫凍結/綁住/麻痺，只轉減速");
  // 連點右鍵輕點打火 Boss 模擬 10 秒：Boss 能行動、不被無限硬直
  const boss2=mkEnemy(true,true);
  ctx.G.stamina=100;ctx.G.staminaDelay=0;ctx.G.staminaExhausted=false;
  let canActT=0,staggerTotal=0,strongTaps=0;
  for(let t=0;t<10;t+=0.25){
    ctx.G.time=100+t;
    if(!ctx.G.staminaExhausted&&spendStamina(20)){
      strongTaps++;
      ebOnDamaged(boss2,150,false,13*0.45,0); /* 輕點弱擊擊退減半 */
      applyStatus(boss2,"grass",1,"charge");
    }
    updateStamina(0.25,false);
    const th=ebThink(boss2,0.25,5,30,false,false);
    if(th.canAct)canActT+=0.25;
    if(boss2.eb.staggerT>0)staggerTotal+=0.25;
  }
  ok(strongTaps<=9,`連點右鍵受體力限制（10 秒 ${strongTaps} 下）`);
  ok(boss2.freezeT===0&&boss2.rootT===0&&boss2.stunT===0,
     "連點不能硬控 Boss");
  ok(canActT>=8.5&&staggerTotal<=1.5,
     `Boss 大部分時間能出招（可行動 ${canActT}s/10s）`);
  // 破勢：重擊累積打空霸體→硬直→窗口中不扣→回滿抗打斷
  const boss3=mkEnemy(true,true);
  for(let i=0;i<40&&boss3.eb.staggerT<=0;i++)
    ebOnDamaged(boss3,800,false,15,0);
  ok(boss3.eb.staggerT>0&&boss3.eb.poise===boss3.eb.poiseMax,
     "霸體打空破勢硬直且霸體回滿");
  const poiseAtBreak=boss3.eb.poise;
  ebOnDamaged(boss3,800,false,15,0);
  eq(boss3.eb.poise,poiseAtBreak,"破勢窗口中不扣霸體");
  ok(boss3.eb.poiseImmuneT>CFG.poise.immuneAfter,
     "破勢後有抗打斷期防連鎖");
  // 霸體停打回復
  const boss4=mkEnemy(true,true);boss4.eb.poise=100;boss4.eb.poiseIdleT=0;
  ebThink(boss4,1,5,30,false,false);
  eq(boss4.eb.poise,100,"停打 2.5 秒內霸體不回");
  ebThink(boss4,2,5,30,false,false);
  ok(boss4.eb.poise>100,"停打超過延遲霸體回復");
}

console.log(`\nsmoke: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
