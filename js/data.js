/* 《蒼嵐物語》js/data.js — 資料層（config/bus 之後、core 之前）
   職責：全部靜態資料表——區域/傳送門、角色、怪物、元素克制、
   武器與裝備、普攻連段、怪物池、委託、元素特效配色。
   依賴：無（MONSTER_TYPES 的 build 函式在呼叫時才用 world/decor.js 與
   characters/monster-detail.js 的模型輔助函式，載入期不執行）。對外：下方各全域資料表。
   改武器數值/怪物血量/區域/裝備只改這裡，邏輯檔不放資料。 */
/* 世界半徑見 CFG.world.radius（config 先載入） */

var LAKE={x:-128,z:98,r:CFG.world.lakeR};

var ZONES=[
  {id:"plain",elem:"wind",  name:"風之原野", icon:"🌿",x:0,   z:12,  r:108,power:1.0,
   ground:0x63b84a,ground2:0xa8dd6e,map:"rgba(116,195,86,.55)",
   desc:"史萊姆與魔狼的家園，怪物最弱"},
  {id:"forest",elem:"grass", name:"翠影森林", icon:"🌲",x:-140,z:-80, r:88,power:1.35,
   ground:0x2e7d46,ground2:0x4da85e,map:"rgba(34,110,60,.6)",
   desc:"野豬衝鋒、毒蛛吐絲，森羅古樹守護深林"},
  {id:"lake",elem:"water",   name:"星湖湖畔", icon:"💧",x:-135,z:105, r:90,power:1.6,
   ground:0x6fbf6a,ground2:0xd9c98a,map:"rgba(80,180,160,.55)",
   desc:"巨蟹與跳跳蛙在湖邊出沒，潮汐守衛潛伏星湖"},
  {id:"snow",elem:"ice",   name:"霜雪高原", icon:"❄️",x:30,  z:-190,r:90,power:2.0,
   ground:0xdde4fb,ground2:0xa9b8ec,map:"rgba(210,232,250,.75)",
   desc:"霜雪女王的領地，雪球怪與冰企鵝守衛"},
  {id:"volcano",elem:"fire",name:"熔火火山", icon:"🌋",x:170, z:100, r:88,power:2.5,
   ground:0x3e2f2c,ground2:0x6e4434,map:"rgba(160,70,40,.6)",
   desc:"熔火巨龍盤踞，熔岩史萊姆與火小惡魔"},
  {id:"ruins",elem:"rock",  name:"古代遺跡", icon:"🏛️",x:135, z:-110,r:88,power:2.9,
   ground:0xb8a888,ground2:0x9aa87a,map:"rgba(200,180,130,.6)",
   desc:"骷髏劍士與浮游魔眼，石像魔像守護祭壇"}
];

var PORTALS=[
  {zoneId:"plain",  x:7.5, z:-9,  dx:0,    dz:-4.2, color:0x2dd4bf,css:"#0d9488"},
  {zoneId:"forest", x:-140,z:-78, dx:-140, dz:-70.5,color:0x22c55e,css:"#16a34a"},
  {zoneId:"lake",   x:-158,z:128, dx:-158, dz:135.5,color:0x3b82f6,css:"#2563eb"},
  {zoneId:"snow",   x:30,  z:-148,dx:30,   dz:-140.5,color:0x38bdf8,css:"#0284c7"},
  {zoneId:"volcano",x:128, z:72,  dx:128,  dz:79.5, color:0xff7b1c,css:"#ea580c"},
  {zoneId:"ruins",  x:98,  z:-78, dx:98,   dz:-70.5,color:0xd97706,css:"#92400e"}
];

var CHARACTERS=[
 {id:"cat",name:"蒼嵐",species:"貓咪騎士",icon:"🐱",
  desc:"出生在風鈴村鐘塔下的小貓，深藍斗篷是媽媽親手縫的，口袋裡總藏著半塊小魚乾。從小聽著風之神像的傳說長大，立志成為守護原野的騎士——只要風裡傳來求助聲，他總是第一個衝出去。平時愛在屋頂睡午覺，唯一的弱點是怕打雷。",
  accent:"#38bdf8",accent2:"#f59e0b",
  palette:{fur:0x5b6c96,furDark:0x3e4c72,furLight:0x7d90ba,outfit:0x1c2c72,outfitDark:0x111c4e,outfitLight:0x2c439e,accent:0x2f7bff,accentLight:0x7db4ff,gem:0xe0344a},
  scale:1.08,headScale:1,torsoScale:1,hipsScale:1},
 {id:"fox",name:"緋焰",species:"小狐狸",icon:"🦊",
  desc:"來自熔火火山腳下的楓林，蓬鬆的大尾巴像一團跳動的火焰，開心時會冒出小火星，害羞時整條尾巴都藏不住。她離家旅行，是想找到讓火焰只溫暖人、不燙傷人的方法。一路上她替旅人烤地瓜、點營火，成了原野上最受歡迎的移動暖爐。",
  accent:"#fb923c",accent2:"#facc15",
  palette:{fur:0xe86a2a,furDark:0x9a3412,furLight:0xffb37a,outfit:0x7c2d12,outfitDark:0x431407,outfitLight:0xc2410c,accent:0xf97316,accentLight:0xfdba74,gem:0xfacc15},
  scale:1.07,headScale:0.98,torsoScale:0.97,hipsScale:0.98},
 {id:"rabbit",name:"霜糖",species:"雪兔",icon:"🐰",
  desc:"霜雪高原雪兔村的信差，長耳朵能聽見遠方雪崩前的細響，村裡的人都靠她預警。她背著小藥箱下山，是為了把雪原特產的霜糖草送到風鈴村的麵包師手裡。跑起來像一團被風吹著的雪，停下來時，鼻尖總沾著一點糖霜。",
  accent:"#f9a8d4",accent2:"#7dd3fc",
  palette:{fur:0xfff1f7,furDark:0xd8a7c3,furLight:0xffffff,outfit:0xf472b6,outfitDark:0x9d174d,outfitLight:0xf9a8d4,accent:0x38bdf8,accentLight:0xbae6fd,gem:0xec4899},
  scale:1.04,headScale:0.96,torsoScale:0.94,hipsScale:0.95},
 {id:"panda",name:"竹心",species:"熊貓",icon:"🐼",
  desc:"翠影森林竹林的守護者，動作慢吞吞，卻記得每一棵竹子的名字和生日。他的竹笛聲能讓迷路的小動物找到回家的路，森林裡的蕈獸聽了都會安靜下來。這次走出竹林，是想看看傳說中會發光的星湖，順便嚐嚐湖畔的竹葉糰子。",
  accent:"#84cc16",accent2:"#facc15",
  palette:{fur:0xf8fafc,furDark:0x1f2937,furLight:0xffffff,outfit:0x166534,outfitDark:0x052e16,outfitLight:0x22c55e,accent:0x84cc16,accentLight:0xbef264,gem:0x22c55e},
  scale:1.10,headScale:1.06,torsoScale:1.13,hipsScale:1.08},
 {id:"owl",name:"星瞳",species:"貓頭鷹",icon:"🦉",
  desc:"住在古代遺跡高塔上的夜空學者，大眼睛看盡星辰，筆記本裡記滿了沒人看得懂的遺跡文字。他相信每一顆星星都有名字，也相信遺跡深處藏著原野誕生的秘密。白天總是打瞌睡，一到夜裡就精神百倍，是隊伍裡最可靠的守夜人。",
  accent:"#c4b5fd",accent2:"#facc15",
  palette:{fur:0x7c5cbf,furDark:0x3b2466,furLight:0xb79ced,outfit:0x4c1d95,outfitDark:0x2e1065,outfitLight:0x7c3aed,accent:0xf59e0b,accentLight:0xfde68a,gem:0xfacc15},
  scale:1.07,headScale:1.08,torsoScale:1.02,hipsScale:1},
 {id:"deer",name:"岩鈴",species:"小鹿",icon:"🦌",
  desc:"在原野與遺跡交界長大的小鹿，脖子上的小鈴鐺是風鈴村村長送的，鈴聲響起的地方，迷路的人就能找到路。她能聽見大地深處的聲音，知道哪裡有泉水、哪條小徑最安全。看似文靜，其實好奇心比誰都重，總想走進地圖上沒畫出的地方。",
  accent:"#fbbf24",accent2:"#a3e635",
  palette:{fur:0xb7793f,furDark:0x6b3f1d,furLight:0xe3aa68,outfit:0x92400e,outfitDark:0x451a03,outfitLight:0xd97706,accent:0xf59e0b,accentLight:0xfde68a,gem:0xfbbf24},
  scale:1.10,headScale:0.95,torsoScale:0.93,hipsScale:0.95},
 {id:"penguin",name:"潮汐",species:"企鵝",icon:"🐧",
  desc:"從星湖湖畔出發的海邊旅人，背著貝殼做的小行囊，裡面裝著各地收集的海玻璃。他走遍原野的每條溪流，尋找傳說中只有在月圓夜才聽得見的「潮汐之歌」。走路搖搖晃晃，游泳卻快得像一道藍白色的閃電，最愛吃烤魚。",
  accent:"#38bdf8",accent2:"#fda4af",
  palette:{fur:0x1e3a8a,furDark:0x0f2352,furLight:0x60a5fa,outfit:0x0284c7,outfitDark:0x075985,outfitLight:0x38bdf8,accent:0x38bdf8,accentLight:0xbae6fd,gem:0xf97316},
  scale:1.03,headScale:1.02,torsoScale:1.16,hipsScale:1.06}
];

var MONSTER_TYPES={
  slime:{name:"風史萊姆",hp:260,atk:26,speed:2.6,radius:0.62,range:1.7,xp:18,coins:14,barY:1.35,build:function(){
    var g=new THREE.Group();
    var body=new THREE.Mesh(new THREE.SphereGeometry(0.58,20,16),
      new THREE.MeshPhongMaterial({color:0x2dd4bf,transparent:true,opacity:0.82,shininess:90,specular:0xccffff}));
    body.scale.y=0.85;body.position.y=0.5;body.castShadow=true;g.add(body);
    g.add(sph(0.3,0x99f6e4,0,0.42,0,1,0.8,1));
    [-1,1].forEach(function(s){var e=sph(0.07,0x134e4a,0.2*s,0.62,0.5,1,1.35,0.5);e.castShadow=false;g.add(e);});
    g.add(cone(0.16,0.4,0x5eead4,0,1.12,0,7));
    /* 精緻化：眼高光/腮紅/氣泡斑/頭頂嫩芽 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.2*sd,0.62,0.52,0.07);
      mCheek(g,0.34*sd,0.5,0.46,0.09);});
    [[-0.3,0.78,0.34],[0.36,0.34,0.4],[0.05,0.9,-0.3]].forEach(function(q){
      mSpot(g,q[0],q[1],q[2],0.09,0xccfbf1,0.8);});
    mLeaf(g,-0.09,1.34,0,0.17,0x4ade80,[0,0,0.75]);
    mLeaf(g,0.09,1.36,0,0.19,0x22c55e,[0,0,-0.7]);
    g.userData.body=body;return g;
  }},
  maskbeast:{name:"面具小獸",hp:430,atk:42,speed:3.6,radius:0.55,range:1.9,xp:30,coins:26,barY:1.95,build:function(){
    var g=new THREE.Group();
    var fur=0x8a5a33;
    var body=sph(0.42,fur,0,0.78,0,0.95,1.05,0.85);g.add(body);
    g.add(sph(0.3,0xe8d8b8,0,0.72,0.22,0.85,1,0.6));
    [-1,1].forEach(function(s){
      var arm=cyl(0.09,0.075,0.62,fur,0.46*s,0.82,0,7);arm.rotation.z=0.5*s;g.add(arm);
      g.add(cyl(0.1,0.085,0.5,fur,0.18*s,0.25,0,7));
      var ear=cone(0.11,0.34,fur,0.24*s,1.62,0,6);ear.rotation.z=-0.35*s;g.add(ear);
    });
    var mask=cyl(0.3,0.3,0.1,0xf3ead2,0,1.34,0.16,14);mask.rotation.x=Math.PI/2.3;g.add(mask);
    [-1,1].forEach(function(s){var e=sph(0.05,0x222222,0.11*s,1.4,0.42);e.castShadow=false;g.add(e);});
    g.add(cone(0.09,0.3,0xd97706,0,1.68,0.05,6));
    var club=cyl(0.05,0.11,0.75,0x6b4423,0.62,0.62,0.25,7);club.rotation.z=0.9;g.add(club);
    /* 精緻化：面具彩繪紋/內耳/眼高光/尾巴/腳爪 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.11*sd,1.4,0.44,0.05);
      mStripe(g,0.19*sd,1.34,0.4,0.035,0.3,0xd97706,[0.42,0,0.25*sd]);
      mInnerEar(g,0.24*sd,1.6,0.07,0.11,0xf8a5b8,[0,0,-0.35*sd]);
      mClaws(g,0.18*sd,0.06,0.1,0.045,0x3f2a18);});
    mStripe(g,0,1.52,0.38,0.3,0.04,0xb45309,[0.42,0,0]);
    mTail(g,0,0.72,-0.5,0.62,0.09,fur,0xe8d8b8,[2.25,0,0]);
    g.userData.body=body;return g;
  }},
  wolf:{name:"原野魔狼",hp:360,atk:55,speed:5.6,radius:0.6,range:2.0,xp:34,coins:22,barY:1.5,build:function(){
    var g=new THREE.Group(),fur=0x5b6b82,light=0xcbd5e1;
    var body=sph(0.52,fur,0,0.78,0,0.82,0.78,1.35);g.add(body);
    g.add(sph(0.34,light,0,0.66,0.1,0.8,0.7,1.2));
    var head=sph(0.3,fur,0,1.02,0.72);g.add(head);
    var snout=cone(0.16,0.42,light,0,0.94,1.08,8);snout.rotation.x=Math.PI/2;g.add(snout);
    g.add(sph(0.06,0x1e293b,0,0.98,1.28));
    [-1,1].forEach(function(s){
      g.add(cone(0.1,0.3,fur,0.16*s,1.34,0.62,5));
      var e=sph(0.045,0xff4444,0.13*s,1.1,0.96);e.castShadow=false;g.add(e);
      [[0.24,0.42],[ -0.24,0.42],[0.24,-0.48],[-0.24,-0.48]].forEach(function(p){
        g.add(cyl(0.07,0.055,0.72,fur,p[0],0.36,p[1],6));
      });
      var fang=cone(0.03,0.14,0xffffff,0.09*s,0.8,1.12,4);fang.rotation.x=Math.PI;g.add(fang);
    });
    var tail=cone(0.14,0.75,fur,0,0.95,-0.85,7);tail.rotation.x=-2.2;g.add(tail);
    /* 精緻化：眼高光/內耳/背紋/尾尖/爪 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.13*sd,1.1,0.98,0.045);
      mInnerEar(g,0.16*sd,1.33,0.68,0.1,0xf8a5b8,[0.15,0,0]);
      mClaws(g,0.24*sd,0.05,0.48,0.04,0xe2e8f0);});
    [[0,1.12,0.25],[0,1.16,-0.15],[0,1.1,-0.52]].forEach(function(q){
      mSpot(g,q[0],q[1],q[2],0.17,0x3f4c63,0.45,[0.5,0,0]);});
    mSpot(g,0,0.72,-1.18,0.13,light,0.9);
    mStripe(g,0,1.22,0.88,0.3,0.045,0x3f4c63,[0.3,0,0]);
    g.userData.body=body;return g;
  }},
  shroom:{name:"蕈獸",hp:520,atk:48,speed:2.9,radius:0.6,range:2.1,xp:40,coins:34,barY:1.9,build:function(){
    var g=new THREE.Group();
    var stem=cyl(0.3,0.42,0.85,0xf3e5c8,0,0.55,0,12);g.add(stem);
    var cap=sph(0.72,0x7c3aed,0,1.12,0,1,0.62,1);g.add(cap);
    [[0.3,1.42,0.25],[-0.35,1.36,-0.1],[0.05,1.5,-0.35],[-0.15,1.44,0.4]].forEach(function(p){
      g.add(sph(0.13,0xe9d5ff,p[0],p[1],p[2],1,0.5,1));
    });
    [-1,1].forEach(function(s){
      var e=sph(0.06,0x2e1065,0.15*s,0.72,0.34,1,1.4,0.5);e.castShadow=false;g.add(e);
      var arm=cyl(0.08,0.06,0.5,0xf3e5c8,0.42*s,0.62,0,7);arm.rotation.z=0.7*s;g.add(arm);
      g.add(sph(0.16,0x5b3a8a,0.18*s,0.1,0.08,1,0.55,1.3));
    });
    /* 精緻化：眼高光/腮紅/傘緣與菌褶環/傘上小菇 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.15*sd,0.72,0.36,0.06);
      mCheek(g,0.27*sd,0.6,0.3,0.08);});
    mRing(g,0,1.04,0,0.66,0.055,0x5b21b6);
    mRing(g,0,0.97,0,0.52,0.045,0xf3e5c8);
    mPart(g,"cyl",0xf3e5c8,0.42,1.52,-0.28,0.05,0.16,0.05);
    mSpot(g,0.42,1.62,-0.28,0.13,0xa78bfa,0.6);
    mGlow(g,-0.5,1.3,0.42,0.045,0xe9d5ff);
    g.userData.body=cap;return g;
  }},
  eye:{name:"浮游魔眼",hp:320,atk:50,speed:3.2,radius:0.55,range:11,xp:44,coins:40,barY:1.15,flying:true,ranged:true,build:function(){
    var g=new THREE.Group();
    var body=sph(0.5,0x3b2d5c,0,0,0);g.add(body);
    var white=sph(0.34,0xf8fafc,0,0.02,0.26,1,1,0.72);g.add(white);
    var iris=new THREE.Mesh(new THREE.SphereGeometry(0.17,16,12),
      new THREE.MeshStandardMaterial({color:0xa855f7,emissive:0x7e22ce,emissiveIntensity:0.9}));
    iris.position.set(0,0.02,0.48);g.add(iris);
    g.add(sph(0.075,0x14081f,0,0.02,0.6));
    for(var i=0;i<6;i++){
      var a=i/6*TAU;
      var spike=cone(0.09,0.42,0x6d28d9,Math.cos(a)*0.52,Math.sin(a)*0.52,-0.05,5);
      spike.rotation.z=a-Math.PI/2;g.add(spike);
    }
    [-1,1].forEach(function(s){
      var wing=cone(0.3,0.95,0x8b5cf6,0.72*s,0.18,-0.1,4);
      wing.scale.z=0.22;wing.rotation.z=s*1.85;g.add(wing);
    });
    /* 精緻化：虹膜高光/眼白血絲/翼膜色塊/睫毛刺 */
    mEyeHi(g,0,0.02,0.56,0.15);
    [[-0.22,0.16],[0.24,-0.12],[-0.18,-0.2]].forEach(function(q){
      mStripe(g,q[0],q[1],0.52,0.16,0.022,0xfda4af,[0,0,q[0]>0?0.5:-0.5]);});
    [-1,1].forEach(function(sd){
      mSpot(g,0.74*sd,0.2,-0.02,0.2,0xc4b5fd,0.7,[0,0,sd*1.85]);
      mShard(g,0.3*sd,0.52,0.18,0.045,0.3,0x4c1d95,[0,0,-0.55*sd]);});
    mGlow(g,0,0.62,-0.1,0.06,0xd8b4fe);
    g.userData.body=body;return g;
  }},
  boar:{name:"森野野豬",hp:560,atk:62,speed:4.4,radius:0.62,range:7.5,xp:46,coins:38,barY:1.5,attack:"charger",build:function(){
    var g=new THREE.Group(),fur=0x6b4a2f,dark=0x4a3220;
    var body=sph(0.58,fur,0,0.72,0,0.9,0.85,1.3);g.add(body);
    g.add(sph(0.4,dark,0,0.95,-0.15,0.75,0.6,1.1));            /* 鬃毛 */
    var head=sph(0.36,fur,0,0.78,0.78);g.add(head);
    g.add(cyl(0.2,0.24,0.34,0xd9a0a8,0,0.7,1.12,10)).children;
    g.children[g.children.length-1].rotation.x=Math.PI/2;      /* 豬鼻 */
    [-1,1].forEach(function(s){
      var tusk=cone(0.06,0.42,0xfff6e0,0.24*s,0.62,1.05,6);
      tusk.rotation.x=-0.7;tusk.rotation.z=0.35*s;g.add(tusk);
      var ear=cone(0.12,0.3,dark,0.26*s,1.12,0.62,5);ear.rotation.z=-0.5*s;g.add(ear);
      var e=sph(0.05,0xff3333,0.16*s,0.92,1.02);e.castShadow=false;g.add(e);
      [[0.3,0.45],[-0.3,0.45],[0.3,-0.5],[-0.3,-0.5]].forEach(function(q){
        g.add(cyl(0.09,0.07,0.55,dark,q[0],0.28,q[1],6));
      });
    });
    var tail=cyl(0.03,0.03,0.5,dark,0,0.95,-0.82,5);tail.rotation.x=0.9;g.add(tail);
    /* 精緻化：眼高光/鼻孔/背鬃刺/內耳/蹄環/尾穗 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.16*sd,0.92,1.04,0.05);
      mSpot(g,0.08*sd,0.72,1.3,0.045,0x8a4a56,0.9);
      mInnerEar(g,0.26*sd,1.1,0.68,0.11,0xf8a5b8,[0,0,-0.5*sd]);
      mRing(g,0.3*sd,0.13,0.45,0.085,0.028,0x2b1c10);});
    [0.42,0.1,-0.22,-0.52].forEach(function(qz,i){
      mShard(g,0,1.2-Math.abs(i-1.5)*0.05,qz,0.07,0.34,dark,[-0.35,0,0]);});
    mSpot(g,0,1.08,-1.04,0.1,dark,1);
    g.userData.body=body;return g;
  }},
  spider:{name:"樹冠毒蛛",hp:420,atk:58,speed:3.4,radius:0.58,range:11,xp:52,coins:44,barY:1.35,ranged:true,attack:"ranged",projColor:0x84cc16,keepDist:8,build:function(){
    var g=new THREE.Group(),dark=0x2f3a2a,green=0x65a30d;
    var abdomen=sph(0.55,dark,0,0.72,-0.35,0.95,0.9,1.15);g.add(abdomen);
    g.add(sph(0.3,green,0,0.85,-0.45,0.8,0.55,0.9));
    g.add(sph(0.34,dark,0,0.68,0.42));                          /* 頭胸 */
    [-1,1].forEach(function(s){
      for(var li=0;li<4;li++){
        var leg=cyl(0.045,0.03,1.05,dark,0.62*s,0.55,0.45-li*0.32,5);
        leg.rotation.z=s*(0.95-li*0.12);leg.rotation.x=(li-1.5)*0.35;g.add(leg);
      }
      var fang=cone(0.05,0.3,green,0.14*s,0.5,0.72,5);fang.rotation.x=2.6;g.add(fang);
    });
    [[0,0.82,0.68],[-0.14,0.74,0.66],[0.14,0.74,0.66]].forEach(function(q){
      var e=sph(0.055,0xa3e635,q[0],q[1],q[2]);e.castShadow=false;g.add(e);
    });
    /* 精緻化：複眼高光/腹紋斑/腿關節/毒牙尖 */
    [[0,0.82,0.7],[-0.14,0.74,0.68],[0.14,0.74,0.68]].forEach(function(q){
      mEyeHi(g,q[0],q[1],q[2],0.055);});
    [[0,1.18,-0.35],[-0.3,1.05,-0.55],[0.3,1.05,-0.55],[0,1.02,-0.78]]
      .forEach(function(q){mSpot(g,q[0],q[1],q[2],0.16,0xa3e635,0.5,[0.6,0,0]);});
    [-1,1].forEach(function(sd){
      [0.32,-0.32].forEach(function(qz){
        mPart(g,"sph",green,0.98*sd,0.8,qz,0.075);});
      mGlow(g,0.14*sd,0.38,0.8,0.04,0xd9f99d);});
    mShard(g,0,0.68,-0.95,0.09,0.34,dark,[1.9,0,0]);
    g.userData.body=abdomen;return g;
  }},
  crab:{name:"湖畔巨蟹",hp:780,atk:66,speed:2.7,radius:0.72,range:2.4,xp:58,coins:52,barY:1.45,attack:"slam",slamR:3.4,build:function(){
    var g=new THREE.Group(),shell=0xe2574c,dark=0xb03a30;
    var body=sph(0.68,shell,0,0.62,0,1.25,0.62,0.95);g.add(body);
    g.add(sph(0.5,dark,0,0.82,-0.05,1.1,0.5,0.85));
    [-1,1].forEach(function(s){
      var claw=sph(0.42,shell,0.95*s,0.72,0.45,0.8,0.95,1.15);g.add(claw);
      var pincer=cone(0.2,0.55,dark,1.02*s,1.05,0.72,7);
      pincer.rotation.x=0.7;pincer.rotation.z=-0.4*s;g.add(pincer);
      g.add(cyl(0.05,0.05,0.4,dark,0.2*s,1.05,0.5,5));
      var e=sph(0.09,0x1a1a1a,0.2*s,1.28,0.52);e.castShadow=false;g.add(e);
      for(var li=0;li<3;li++){
        var leg=cyl(0.05,0.035,0.85,dark,0.85*s,0.35,0.25-li*0.38,5);
        leg.rotation.z=s*1.05;g.add(leg);
      }
    });
    /* 精緻化：眼高光/殼紋斑/鉗內側色塊/嘴線/泡泡 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.2*sd,1.28,0.55,0.09);
      mSpot(g,0.95*sd,0.72,0.84,0.24,0xf6a08f,0.75);
      mGlow(g,1.15*sd,1.35,0.6,0.055,0xbae6fd);});
    [[-0.42,1.02,-0.1],[0,1.1,-0.18],[0.42,1.02,-0.1]].forEach(function(q){
      mSpot(g,q[0],q[1],q[2],0.15,dark,0.45,[0.5,0,0]);});
    mStripe(g,0,0.52,0.62,0.3,0.04,dark,[0.4,0,0]);
    g.userData.body=body;return g;
  }},
  frog:{name:"跳跳蛙",hp:400,atk:54,speed:3.8,radius:0.55,range:6.8,xp:48,coins:40,barY:1.3,attack:"leap",build:function(){
    var g=new THREE.Group(),skin=0x4caf50,belly=0xdcedc8;
    var body=sph(0.55,skin,0,0.55,0,1.05,0.85,1);g.add(body);
    g.add(sph(0.42,belly,0,0.45,0.18,0.9,0.75,0.85));
    [-1,1].forEach(function(s){
      g.add(sph(0.16,skin,0.28*s,1.02,0.3));
      var e=sph(0.1,0xffffff,0.28*s,1.08,0.4);e.castShadow=false;g.add(e);
      var pupil=sph(0.05,0x1a1a1a,0.28*s,1.1,0.48);pupil.castShadow=false;g.add(pupil);
      var thigh=sph(0.3,skin,0.55*s,0.38,-0.3,0.7,0.9,1.25);g.add(thigh);
      g.add(sph(0.16,skin,0.5*s,0.12,0.42,1.1,0.45,1.3));
      g.add(sph(0.09,0xf8bbd0,0.38*s,0.72,0.48,1,0.7,0.5));
    });
    g.add(sph(0.07,0x2e7d32,0,1.12,-0.1));
    /* 精緻化：眼高光/背紋/肚斑/腳趾/鼻孔 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.28*sd,1.1,0.5,0.05);
      mClaws(g,0.5*sd,0.1,0.55,0.05,0x2e7d32);
      mSpot(g,0.09*sd,0.92,0.52,0.035,0x2e7d32,0.9);});
    mSpot(g,0,1.02,-0.15,0.2,0x2e7d32,0.4,[0.7,0,0]);
    [[-0.18,0.55,0.52],[0.2,0.38,0.55]].forEach(function(q){
      mSpot(g,q[0],q[1],q[2],0.09,0x9ccc65,0.8);});
    g.userData.body=body;return g;
  }},
  snowman:{name:"雪球怪",hp:520,atk:64,speed:2.8,radius:0.6,range:12,xp:62,coins:54,barY:2.1,ranged:true,attack:"spread",projColor:0xbfe6fa,keepDist:9,build:function(){
    var g=new THREE.Group(),snow=0xf4f9ff;
    var base=sph(0.62,snow,0,0.55,0,1,0.9,1);g.add(base);
    g.add(sph(0.46,snow,0,1.35,0));
    g.add(sph(0.34,snow,0,2.0,0));
    var nose=cone(0.09,0.5,0xf97316,0,1.98,0.42,7);nose.rotation.x=Math.PI/2;g.add(nose);
    [-1,1].forEach(function(s){
      var e=sph(0.05,0x1a1a1a,0.12*s,2.12,0.3);e.castShadow=false;g.add(e);
      var arm=cyl(0.035,0.025,0.95,0x6b4423,0.62*s,1.5,0,5);
      arm.rotation.z=s*1.15;g.add(arm);
    });
    g.add(cyl(0.3,0.3,0.07,0x334155,0,2.32,0,14));              /* 帽簷 */
    g.add(cyl(0.21,0.21,0.34,0x334155,0,2.52,0,14));            /* 禮帽 */
    var scarf=new THREE.Mesh(new THREE.TorusGeometry(0.3,0.1,8,18),lam(0xdc2626));
    scarf.rotation.x=Math.PI/2;scarf.position.y=1.72;scarf.castShadow=true;g.add(scarf);
    g.add(box(0.16,0.5,0.05,0xdc2626,0.22,1.42,0.4));
    [1.45,1.2].forEach(function(by){g.add(sph(0.055,0x1a1a1a,0,by,0.44));});
    /* 精緻化：眼高光/腮紅/帽帶/圍巾條紋/樹枝手指/雪光點 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.12*sd,2.12,0.32,0.05);
      mCheek(g,0.22*sd,1.94,0.28,0.07);
      mPart(g,"cyl",0x6b4423,1.08*sd,1.78,0,0.022,0.3,0.022,[0,0,sd*0.9]);
      mPart(g,"cyl",0x6b4423,1.05*sd,1.66,0.06,0.02,0.26,0.02,[0.5,0,sd*1.2]);});
    mRing(g,0,2.42,0,0.215,0.04,0xdc2626);
    [1.58,1.4,1.24].forEach(function(qy){
      mStripe(g,0.22,qy,0.44,0.17,0.045,0xf8fafc);});
    mGlow(g,-0.4,0.95,0.42,0.04,0xe0f2fe);
    mGlow(g,0.45,0.6,0.4,0.035,0xe0f2fe);
    g.userData.body=base;return g;
  }},
  penguin:{name:"冰晶企鵝",hp:470,atk:60,speed:4.6,radius:0.52,range:7,xp:56,coins:48,barY:1.55,attack:"charger",build:function(){
    var g=new THREE.Group(),dark=0x2b3a55,white=0xf8fafc;
    var body=sph(0.5,dark,0,0.78,0,0.9,1.25,0.85);g.add(body);
    g.add(sph(0.38,white,0,0.72,0.2,0.82,1.15,0.7));
    var beak=cone(0.11,0.34,0xf59e0b,0,1.32,0.42,7);beak.rotation.x=Math.PI/2;g.add(beak);
    var crest=cone(0.09,0.42,0x7dd3fc,0,1.72,0,6);crest.rotation.x=-0.25;g.add(crest);
    [-1,1].forEach(function(s){
      var e=sph(0.055,0x111827,0.15*s,1.45,0.36);e.castShadow=false;g.add(e);
      var flip=sph(0.3,dark,0.5*s,0.85,0,0.35,1.15,0.6);flip.rotation.z=0.5*s;g.add(flip);
      g.add(sph(0.16,0xf59e0b,0.2*s,0.08,0.18,1,0.4,1.5));
    });
    /* 精緻化：眼高光/腮紅/肚皮羽紋/鰭內側/冰晶冠/腳爪 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.15*sd,1.45,0.38,0.055);
      mCheek(g,0.27*sd,1.3,0.32,0.07);
      mSpot(g,0.52*sd,0.85,0.14,0.16,0x7dd3fc,0.8,[0,0,0.5*sd]);
      mShard(g,0.1*sd,1.66,-0.02,0.05,0.3,0xbae6fd,[0,0,-0.4*sd]);
      mClaws(g,0.2*sd,0.07,0.34,0.045,0xd97706);});
    [0.98,0.78,0.58].forEach(function(qy){
      mSpot(g,0,qy,0.5-(0.98-qy)*0.22,0.13,0xbae6fd,0.5);});
    g.userData.body=body;return g;
  }},
  lavaslime:{name:"熔岩史萊姆",hp:640,atk:72,speed:2.9,radius:0.66,range:2.2,xp:68,coins:60,barY:1.5,attack:"slam",slamR:3.2,build:function(){
    var g=new THREE.Group();
    var body=new THREE.Mesh(new THREE.SphereGeometry(0.62,20,16),
      new THREE.MeshStandardMaterial({color:0x7a2d12,emissive:0xff5a00,emissiveIntensity:0.55,roughness:0.6}));
    body.scale.y=0.88;body.position.y=0.55;body.castShadow=true;g.add(body);
    var core=new THREE.Mesh(new THREE.SphereGeometry(0.34,14,11),
      new THREE.MeshBasicMaterial({color:0xffc21a}));
    core.position.set(0,0.48,0.18);g.add(core);
    [-1,1].forEach(function(s){
      var e=sph(0.07,0x2b0d00,0.2*s,0.72,0.52,1,1.3,0.5);e.castShadow=false;g.add(e);
      var spike=cone(0.13,0.42,0x3a2c28,0.3*s,1.12,-0.1,6);spike.rotation.z=-0.3*s;g.add(spike);
    });
    g.add(cone(0.16,0.5,0xff8c3a,0,1.24,0,7));
    /* 精緻化：眼高光/岩殼片/熔岩裂紋/餘燼點 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.2*sd,0.72,0.54,0.07);});
    [[-0.42,0.85,0.3],[0.45,0.6,0.32],[-0.2,1.02,-0.25],[0.3,1.0,0.18]]
      .forEach(function(q){mPart(g,"dode",0x3a2c28,q[0],q[1],q[2],
        0.17,0.12,0.1,[0.4,0.3,0.2]);});
    [[-0.28,0.45,0.55,0.5],[0.3,0.32,0.52,-0.6],[0,0.92,0.48,0.2]]
      .forEach(function(q){mStripe(g,q[0],q[1],q[2],0.26,0.04,0xffc21a,
        [0.3,0,q[3]],true);});
    mGlow(g,-0.5,1.25,0.2,0.045,0xff8c3a);
    mGlow(g,0.55,1.1,-0.15,0.04,0xffc21a);
    g.userData.body=body;g.userData.core=core;return g;
  }},
  imp:{name:"火小惡魔",hp:460,atk:70,speed:3.7,radius:0.52,range:11.5,xp:72,coins:64,barY:1.2,flying:true,ranged:true,attack:"ranged",projColor:0xff7b1c,keepDist:8.5,build:function(){
    var g=new THREE.Group(),skin=0xc2410c,dark=0x7c2d12;
    var body=sph(0.44,skin,0,0,0,0.92,1.05,0.88);g.add(body);
    g.add(sph(0.3,0xfed7aa,0,-0.08,0.2,0.85,0.95,0.65));
    [-1,1].forEach(function(s){
      var horn=cone(0.1,0.44,0x3a2c28,0.26*s,0.52,0,6);horn.rotation.z=-0.45*s;g.add(horn);
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),
        new THREE.MeshBasicMaterial({color:0xffd166}));
      e.position.set(0.15*s,0.18,0.38);g.add(e);
      var wing=cone(0.34,1.0,dark,0.72*s,0.28,-0.12,4);
      wing.scale.z=0.2;wing.rotation.z=s*1.95;g.add(wing);
      var arm=cyl(0.07,0.055,0.52,skin,0.46*s,-0.12,0.08,6);arm.rotation.z=0.7*s;g.add(arm);
    });
    var tail=cone(0.07,0.7,dark,0,-0.55,-0.35,6);tail.rotation.x=2.4;g.add(tail);
    var flame=cone(0.13,0.4,0xffc21a,0,0.62,0,7);g.add(flame);
    /* 精緻化：眼高光/獠牙/翼膜色塊/角環/尾箭/肚紋 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.15*sd,0.18,0.4,0.06);
      mSpot(g,0.74*sd,0.3,-0.02,0.2,0xf59e0b,0.7,[0,0,sd*1.95]);
      mRing(g,0.3*sd,0.55,0,0.075,0.025,0xf59e0b,[0,0,0.45*sd]);
      mShard(g,0.09*sd,-0.2,0.38,0.035,0.16,0xfff6e0,[Math.PI,0,0]);});
    mShard(g,0,-0.88,-0.62,0.13,0.3,dark,[2.4,0,0]);
    [-0.02,-0.2].forEach(function(qy){
      mStripe(g,0,qy,0.46,0.3,0.035,0xc2410c,[0.35,0,0]);});
    g.userData.body=body;return g;
  }},
  skeleton:{name:"遺跡骷髏劍士",hp:620,atk:76,speed:4.1,radius:0.52,range:2.3,xp:78,coins:70,barY:2.15,attack:"melee",build:function(){
    var g=new THREE.Group(),bone=0xe8e2d0,dark=0x8a8272;
    var skull=sph(0.34,bone,0,1.78,0,0.92,1.05,0.95);g.add(skull);
    g.add(box(0.34,0.18,0.3,bone,0,1.48,0.06));
    [-1,1].forEach(function(s){
      var eye=new THREE.Mesh(new THREE.SphereGeometry(0.075,10,8),
        new THREE.MeshBasicMaterial({color:0x67e8f9}));
      eye.position.set(0.13*s,1.82,0.28);g.add(eye);
      var arm=cyl(0.06,0.05,0.78,bone,0.48*s,1.12,0,6);arm.rotation.z=0.35*s;g.add(arm);
      g.add(cyl(0.07,0.055,0.85,bone,0.2*s,0.45,0,6));
      var pad=new THREE.Mesh(new THREE.DodecahedronGeometry(0.2,0),lam(0x9a8a5a));
      pad.position.set(0.44*s,1.42,0);pad.castShadow=true;g.add(pad);
    });
    for(var ri=0;ri<3;ri++){
      var rib=new THREE.Mesh(new THREE.TorusGeometry(0.3-ri*0.03,0.045,7,16),lam(bone));
      rib.rotation.x=Math.PI/2;rib.position.y=1.28-ri*0.17;rib.castShadow=true;g.add(rib);
    }
    g.add(cyl(0.06,0.06,0.6,dark,0,1.15,-0.05,6));
    var swordB=box(0.07,0.95,0.16,0xc9d4ea,0.72,1.15,0.25);swordB.rotation.z=-0.5;g.add(swordB);
    g.add(box(0.3,0.06,0.2,0x9a8a5a,0.58,0.78,0.25));
    var helm=cone(0.3,0.5,0x9a8a5a,0,2.18,-0.04,10);g.add(helm);
    /* 精緻化：眼高光/牙線/頭骨裂紋/披風/腰帶/劍脊線 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.13*sd,1.82,0.3,0.075);
      mGlow(g,0.44*sd,1.58,0.16,0.04,0xf6c453);});
    [-0.09,0,0.09].forEach(function(qx){
      mStripe(g,qx,1.48,0.22,0.025,0.15,dark);});
    mStripe(g,0.12,2.02,0.26,0.2,0.03,dark,[0.3,0,0.7]);
    mPart(g,"box",0x3b2d5c,0,1.02,-0.34,0.56,0.98,0.05,[0.14,0,0]);
    mRing(g,0,0.92,0,0.3,0.055,0x6b4423);
    mStripe(g,0.72,1.15,0.34,0.03,0.8,0x8fa3c8,[0,0,-0.5]);
    g.userData.body=skull;return g;
  }},

  ancienttree:{name:"森羅古樹",hp:6600,atk:100,speed:2.0,radius:1.25,range:4.0,xp:300,coins:380,barY:5.0,boss:true,attack:"bossGrass",slamR:6.0,build:function(){
    var g=new THREE.Group(),bark=0x5b3a22,dark=0x3d2716,leaf=0x2e7d46,leaf2=0x4da85e;
    var trunk=cyl(0.72,1.18,3.1,bark,0,1.55,0,10);g.add(trunk);
    var belly=sph(0.92,bark,0,2.35,0.12,0.95,1.25,0.82);g.add(belly);
    [-1,1].forEach(function(sd){
      var root=cone(0.34,1.7,dark,0.72*sd,0.42,0.35,7);root.rotation.z=sd*1.05;root.rotation.x=0.35;g.add(root);
      var root2=cone(0.28,1.45,dark,0.55*sd,0.36,-0.55,7);root2.rotation.z=sd*1.15;root2.rotation.x=-0.4;g.add(root2);
      var arm=cyl(0.2,0.34,2.35,bark,1.42*sd,2.55,0.08,8);arm.rotation.z=sd*1.02;g.add(arm);
      for(var fi=0;fi<3;fi++){
        var finger=cyl(0.055,0.09,0.95,0x2f6b3a,2.28*sd+(fi-1)*0.2,1.78-Math.abs(fi-1)*0.12,0.28,6);
        finger.rotation.z=sd*(0.35+(fi-1)*0.3);finger.rotation.x=0.45;g.add(finger);
      }
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.09,10,8),
        new THREE.MeshBasicMaterial({color:0xd9f99d}));
      e.position.set(0.3*sd,3.02,0.78);g.add(e);
      var brow=box(0.42,0.1,0.1,dark,0.3*sd,3.22,0.8);brow.rotation.z=-sd*0.28;g.add(brow);
    });
    g.add(box(0.55,0.13,0.1,dark,0,2.62,0.84));
    var canopy=sph(1.55,leaf,0,4.25,-0.1,1.15,0.82,1.05);g.add(canopy);
    g.add(sph(1.05,leaf2,-1.05,3.8,0.25,1,0.78,0.95));
    g.add(sph(1.0,0x3f9e57,1.08,3.86,-0.2,1,0.8,0.95));
    g.add(sph(0.78,0x65c46a,0.15,4.95,0.35,1,0.75,0.9));
    for(var vi=0;vi<6;vi++){
      var va=vi/6*TAU,vine=cyl(0.045,0.065,1.15,0x2f6b3a,Math.cos(va)*1.25,3.25,Math.sin(va)*1.05,5);
      vine.rotation.z=Math.cos(va)*0.22;g.add(vine);
      g.add(sph(0.16,0x84cc16,Math.cos(va)*1.32,2.72,Math.sin(va)*1.1,1,0.55,1));
    }
    var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.34),
      new THREE.MeshStandardMaterial({color:0xa3e635,emissive:0x65a30d,emissiveIntensity:1.6,roughness:0.25}));
    core.position.set(0,2.18,0.86);g.add(core);
    /* 精緻化：眼高光/樹皮紋/苔蘚/樹冠果實與葉簇/根爪 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.3*sd,3.02,0.8,0.09);
      mStripe(g,0.48*sd,1.95,0.72,0.07,1.15,dark,[0.15,0,0.18*sd]);
      mSpot(g,1.35*sd,2.95,0.3,0.3,0x4da843,0.5);
      mClaws(g,0.78*sd,0.14,0.95,0.11,dark);});
    [[-1.2,4.35,0.55],[0.9,4.6,0.5],[0.1,5.25,-0.2],[-0.6,3.95,0.85]]
      .forEach(function(q){mGlow(g,q[0],q[1],q[2],0.11,0xfacc15);});
    [[-1.55,4.1,-0.3],[1.6,4.2,0.25],[0.55,5.1,0.45]].forEach(function(q){
      mSpot(g,q[0],q[1],q[2],0.42,0x65c46a,0.7);});
    mPart(g,"cyl",0xf3e5c8,-1.05,3.05,0.55,0.07,0.22,0.07);
    mSpot(g,-1.05,3.2,0.55,0.19,0xdc2626,0.6);
    g.userData.body=belly;g.userData.core=core;return g;
  }},
  tideguard:{name:"星湖潮汐守衛",hp:7500,atk:112,speed:2.7,radius:1.15,range:4.4,xp:350,coins:450,barY:4.2,boss:true,attack:"bossWater",slamR:6.2,build:function(){
    var g=new THREE.Group(),skin=0x0e7490,deep=0x155e75,belly=0xa5f3fc,crystal=0x67e8f9;
    var body=sph(0.82,skin,0,1.75,-0.25,0.88,0.95,1.55);g.add(body);
    g.add(sph(0.62,belly,0,1.42,0.3,0.78,0.78,1.3));
    var neck=cyl(0.36,0.52,1.25,skin,0,2.55,0.78,10);neck.rotation.x=0.5;g.add(neck);
    var head=sph(0.52,skin,0,3.25,1.35,0.9,0.85,1.2);g.add(head);
    var snout=box(0.58,0.36,0.78,deep,0,3.08,1.92);g.add(snout);
    [-1,1].forEach(function(sd){
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.09,10,8),
        new THREE.MeshBasicMaterial({color:0xe0f2fe}));
      e.position.set(0.28*sd,3.4,1.76);g.add(e);
      var fin=cone(0.42,1.55,crystal,0.92*sd,2.25,0.15,5);
      fin.scale.z=0.18;fin.rotation.z=sd*2.05;g.add(fin);
      var fin2=cone(0.34,1.15,0x38bdf8,0.78*sd,1.55,-0.75,5);
      fin2.scale.z=0.18;fin2.rotation.z=sd*2.25;g.add(fin2);
      var leg=cyl(0.22,0.3,1.35,deep,0.55*sd,0.68,0.55,8);g.add(leg);
      var foot=sph(0.3,crystal,0.55*sd,0.14,0.82,1,0.38,1.45);g.add(foot);
      var whisker=cyl(0.025,0.04,0.95,crystal,0.48*sd,3.02,1.95,5);
      whisker.rotation.z=sd*1.15;whisker.rotation.x=0.5;g.add(whisker);
    });
    for(var ci=0;ci<5;ci++){
      var shard=cone(0.15,0.72-ci*0.07,crystal,0,2.62-ci*0.2,0.72-ci*0.58,6);
      shard.rotation.x=-0.45;g.add(shard);
    }
    var tail=cone(0.38,2.5,skin,0,1.45,-2.25,8);tail.rotation.x=-1.8;g.add(tail);
    var tailFin=cone(0.58,1.25,crystal,0,1.25,-3.55,5);
    tailFin.scale.z=0.18;tailFin.rotation.x=-1.8;g.add(tailFin);
    var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.34),
      new THREE.MeshStandardMaterial({color:0x7dd3fc,emissive:0x0284c7,emissiveIntensity:1.7,roughness:0.2}));
    core.position.set(0,1.95,0.82);g.add(core);
    /* 精緻化：眼高光/鱗斑/鰭膜色塊/腹節環/鼻孔/珍珠 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.28*sd,3.4,1.78,0.09);
      mSpot(g,0.95*sd,2.3,0.3,0.3,0xa5f3fc,0.65,[0,0,sd*2.05]);
      mSpot(g,0.16*sd,3.22,2.32,0.05,deep,0.9);
      mGlow(g,1.45*sd,2.75,0.15,0.08,0xe0f2fe);});
    [[-0.55,2.35,0.35],[0.58,2.3,-0.3],[-0.5,2.15,-0.85],[0.52,2.05,-1.25]]
      .forEach(function(q){mSpot(g,q[0],q[1],q[2],0.2,crystal,0.5,[0.4,0,0]);});
    [0.62,0.05,-0.52].forEach(function(qz){
      mRing(g,0,1.62,qz,0.62,0.045,deep,[0,0,0]);});
    mSpot(g,0,1.3,-3.62,0.3,0xa5f3fc,0.7,[1.2,0,0]);
    g.userData.body=body;g.userData.core=core;return g;
  }},
  frostqueen:{name:"霜雪女王",hp:8800,atk:124,speed:2.6,radius:1.05,range:4.2,xp:420,coins:520,barY:4.3,boss:true,attack:"bossIce",slamR:6.2,build:function(){
    var g=new THREE.Group(),ice=0x9fdcff,deep=0x0369a1,white=0xf0f9ff;
    var dress=cone(1.25,2.6,deep,0,1.3,0,14);g.add(dress);
    var dress2=cone(0.95,2.2,0x38bdf8,0,1.55,0.12,14);g.add(dress2);
    var torso=sph(0.52,white,0,2.95,0,0.85,1.15,0.75);g.add(torso);
    var head=sph(0.42,0xfde8e0,0,3.85,0);g.add(head);
    var hair=sph(0.46,ice,0,3.95,-0.14,1,1.25,1);g.add(hair);
    g.add(sph(0.4,0xfde8e0,0,3.82,0.14,0.9,1,0.85));
    [-1,1].forEach(function(s){
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),
        new THREE.MeshBasicMaterial({color:0x0284c7}));
      e.position.set(0.15*s,3.9,0.48);g.add(e);
      var arm=cyl(0.11,0.09,1.25,white,0.72*s,2.85,0.1,7);arm.rotation.z=0.85*s;g.add(arm);
      var shard=cone(0.16,0.85,ice,1.28*s,3.35,0.15,6);shard.rotation.z=-0.5*s;g.add(shard);
      var wing=cone(0.5,1.9,ice,0.85*s,3.3,-0.45,5);
      wing.scale.z=0.18;wing.rotation.z=s*2.25;g.add(wing);
    });
    for(var ci=-2;ci<=2;ci++){
      var spike=cone(0.11,0.62-Math.abs(ci)*0.1,ice,ci*0.2,4.42,0,6);
      spike.rotation.z=-ci*0.18;g.add(spike);
    }
    var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.3),
      new THREE.MeshStandardMaterial({color:0x7dd3fc,emissive:0x38bdf8,emissiveIntensity:1.6,roughness:0.2}));
    core.position.set(0,3.05,0.42);g.add(core);
    /* 精緻化：眼高光/腮紅/裙襬冰晶/髮絲/袖口環/冠寶石/翼紋 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.15*sd,3.9,0.5,0.06);
      mCheek(g,0.26*sd,3.74,0.42,0.08);
      mShard(g,0.44*sd,3.55,-0.05,0.09,0.85,ice,[0.15,0,0.35*sd]);
      mRing(g,1.02*sd,2.58,0.14,0.13,0.045,ice,[0,0,0.85*sd]);
      mSpot(g,0.88*sd,3.35,-0.3,0.3,0xe0f2fe,0.65,[0,0,sd*2.25]);});
    for(var hi=-2;hi<=2;hi++)
      mShard(g,hi*0.42,0.32,0.95-Math.abs(hi)*0.22,0.11,0.55,ice,
        [0.25,0,-hi*0.16]);
    mGlow(g,0,4.38,0.2,0.09,0x38bdf8);
    g.userData.body=torso;g.userData.core=core;return g;
  }},
  lavadragon:{name:"熔火巨龍",hp:10200,atk:138,speed:2.9,radius:1.35,range:4.6,xp:520,coins:640,barY:4.6,boss:true,attack:"bossFire",slamR:6.8,build:function(){
    var g=new THREE.Group(),scale=0x7c2d12,dark=0x451a08,belly=0xf59e0b;
    var body=sph(1.05,scale,0,1.75,-0.2,0.95,0.92,1.45);g.add(body);
    g.add(sph(0.78,belly,0,1.45,0.25,0.82,0.8,1.25));
    var neck=cyl(0.42,0.58,1.25,scale,0,2.65,0.95,10);neck.rotation.x=0.55;g.add(neck);
    var head=sph(0.55,scale,0,3.35,1.55,0.9,0.85,1.2);g.add(head);
    var snout=box(0.62,0.42,0.85,dark,0,3.18,2.15);g.add(snout);
    [-1,1].forEach(function(s){
      var horn=cone(0.14,0.95,0xe8dcc0,0.34*s,3.85,1.25,7);
      horn.rotation.x=-0.85;horn.rotation.z=-0.3*s;g.add(horn);
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.09,10,8),
        new THREE.MeshBasicMaterial({color:0xffd166}));
      e.position.set(0.3*s,3.5,1.95);g.add(e);
      var fang=cone(0.06,0.34,0xfff6e0,0.22*s,2.88,2.4,5);fang.rotation.x=Math.PI;g.add(fang);
      var wing=cone(0.95,3.1,dark,1.65*s,3.1,-0.55,5);
      wing.scale.z=0.16;wing.rotation.z=s*2.0;g.add(wing);
      var wing2=cone(0.7,2.3,scale,1.35*s,2.5,-0.95,5);
      wing2.scale.z=0.16;wing2.rotation.z=s*2.3;g.add(wing2);
      g.add(cyl(0.3,0.38,1.5,scale,0.72*s,0.75,0.75,8));
      g.add(cyl(0.34,0.42,1.5,dark,0.78*s,0.75,-1.05,8));
      var claw=cone(0.12,0.45,0xe8dcc0,0.72*s,0.18,1.25,6);claw.rotation.x=Math.PI/2.3;g.add(claw);
    });
    for(var si=0;si<5;si++){
      var spike=cone(0.16,0.62-si*0.07,0xff8c3a,0,2.75-si*0.16,0.75-si*0.55,6);
      spike.rotation.x=-0.4;g.add(spike);
    }
    var tail=cone(0.42,2.6,scale,0,1.35,-2.5,8);tail.rotation.x=-1.85;g.add(tail);
    var tailFlame=cone(0.3,0.95,0xffc21a,0,1.05,-3.85,7);tailFlame.rotation.x=-1.85;g.add(tailFlame);
    var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.36),
      new THREE.MeshStandardMaterial({color:0xffc21a,emissive:0xff6a00,emissiveIntensity:1.7,roughness:0.2}));
    core.position.set(0,1.95,1.05);g.add(core);
    /* 精緻化：眼高光/腹節環/翼膜與翼骨/鼻孔/牙列/角環 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.3*sd,3.5,1.97,0.09);
      mSpot(g,1.7*sd,3.15,-0.35,0.52,0xb45309,0.6,[0,0,sd*2.0]);
      mStripe(g,1.62*sd,3.2,-0.28,0.07,1.9,0xe8dcc0,[0,0,sd*1.05]);
      mSpot(g,0.16*sd,3.32,2.6,0.055,dark,0.9);
      mRing(g,0.4*sd,3.95,1.12,0.1,0.035,0xb45309,[0.85,0,0.3*sd]);
      [2.25,2.5].forEach(function(qz){
        mShard(g,0.26*sd,2.92,qz,0.045,0.24,0xfff6e0,[Math.PI,0,0]);});});
    [0.65,0.08,-0.5].forEach(function(qz){
      mRing(g,0,1.55,qz,0.74,0.055,0xb45309,[0,0,0]);});
    [[-0.62,2.45,0.4],[0.65,2.4,-0.45]].forEach(function(q){
      mPart(g,"dode",dark,q[0],q[1],q[2],0.3,0.22,0.24,[0.3,0.4,0.2]);});
    g.userData.body=body;g.userData.core=core;return g;
  }},
  golem:{name:"石像魔像",hp:7800,atk:118,speed:2.2,radius:1.15,range:3.4,xp:380,coins:480,barY:3.9,boss:true,attack:"slam",slamR:5.6,build:function(){
    var g=new THREE.Group(),rock=0x7d8590,dark=0x565e68;
    var torso=new THREE.Mesh(new THREE.DodecahedronGeometry(1.05,0),lam(rock));
    torso.position.y=1.95;torso.scale.set(1.15,1.05,0.9);torso.castShadow=true;g.add(torso);
    var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.34),
      new THREE.MeshStandardMaterial({color:0xf59e0b,emissive:0xd97706,emissiveIntensity:1.3,roughness:0.25}));
    core.position.set(0,2.05,0.88);g.add(core);
    var head=new THREE.Mesh(new THREE.DodecahedronGeometry(0.46,0),lam(dark));
    head.position.y=3.25;head.castShadow=true;g.add(head);
    [-1,1].forEach(function(s){
      var e=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),
        new THREE.MeshStandardMaterial({color:0xffb020,emissive:0xf59e0b,emissiveIntensity:1.6}));
      e.position.set(0.16*s,3.32,0.4);g.add(e);
      var shoulder=new THREE.Mesh(new THREE.DodecahedronGeometry(0.52,0),lam(dark));
      shoulder.position.set(1.25*s,2.6,0);shoulder.castShadow=true;g.add(shoulder);
      var arm=cyl(0.3,0.4,1.5,rock,1.45*s,1.65,0,8);arm.rotation.z=0.22*s;g.add(arm);
      var fist=new THREE.Mesh(new THREE.DodecahedronGeometry(0.5,0),lam(dark));
      fist.position.set(1.62*s,0.72,0);fist.castShadow=true;g.add(fist);
      g.add(cyl(0.34,0.44,1.05,dark,0.5*s,0.55,0,8));
      var moss=sph(0.34,0x4da843,0.9*s,3.0,0.1,1,0.45,1);g.add(moss);
    });
    /* 精緻化：眼高光/石紋裂縫/苔蘚/符文光點/核心環/肩晶/指節 */
    [-1,1].forEach(function(sd){mEyeHi(g,0.16*sd,3.32,0.42,0.07);
      mSpot(g,-0.55*sd,2.75,0.62,0.3,0x4da843,0.45,[0.5,0,0]);
      mShard(g,1.3*sd,3.25,-0.1,0.13,0.62,0xf59e0b,[0,0,-0.35*sd],true);
      mGlow(g,1.5*sd,1.85,0.42,0.07,0xffb020);
      [-0.18,0,0.18].forEach(function(qx){
        mPart(g,"box",dark,1.62*sd+qx,0.55,0.42,0.15,0.34,0.16,[0.3,0,0]);});});
    [[-0.45,2.35,0.88,0.6],[0.5,1.6,0.85,-0.5],[0.15,2.7,0.8,0.25]]
      .forEach(function(q){mStripe(g,q[0],q[1],q[2],0.55,0.06,0x333a42,
        [0.25,0,q[3]]);});
    mRing(g,0,2.05,0.92,0.5,0.055,0xf59e0b,[0,0,0],true);
    mSpot(g,0,3.68,-0.05,0.3,0x4da843,0.45);
    g.userData.body=torso;g.userData.core=core;return g;
  }}
};

var COUNTER={
  fire:{strong:["grass","ice"],weak:["water"]},
  water:{strong:["fire","rock"],weak:["grass","thunder"]},
  grass:{strong:["water","rock"],weak:["fire","ice"]},
  thunder:{strong:["water","wind"],weak:["rock"]},
  ice:{strong:["grass","thunder"],weak:["fire"]},
  wind:{strong:["grass"],weak:["thunder","rock"]},
  rock:{strong:["thunder","ice","wind"],weak:["water","grass"]},
  light:{strong:[],weak:[]}
};

var ELEM_EMOJI={fire:"🔥",water:"💧",grass:"🌿",thunder:"⚡",ice:"❄️",
  wind:"🌪️",rock:"🪨",light:"✨"};

var ELEM_ORDER=["fire","water","grass","thunder","ice","wind","rock","light"];

var ZONE_ELEM={plain:"wind",forest:"grass",lake:"water",snow:"ice",volcano:"fire",ruins:"rock"};

var BOSS_ELEM={ancienttree:"grass",tideguard:"water",frostqueen:"ice",lavadragon:"fire",golem:"rock"};

var ELEM={
  wind:{name:"風",css:"#0d9488",color:0x2dd4bf,light:0x99f6e4,
    stageElems:["wind","wind","wind","wind","wind","wind"],
    stages:["一段・雙牙疾刺（風）","二段・貼地雙螺旋（風）","三段・雙劍三連刺（風）","四段・躍空雙龍捲（風）","五段・貫風雙刺（風）","六段・鑽頭颶風終結（風・終結）"],
    skillElem:"wind",ultElem:"wind",
    skill:{name:"旋風聚怪斬",short:"旋風斬",cd:3.6,dur:0.98,pull:0.45,mult:[1.25,0.75,0.75,1.55]},
    ult:{name:"蒼嵐颶風劍陣",short:"颶風大招",mult:[3.2,2.0],toast:"蒼嵐颶風劍陣！敵人被捲入颶風"}},
  fire:{name:"火",css:"#ea580c",color:0xff7b1c,light:0xffd166,
    stageElems:["fire","fire","fire","fire"],
    stages:["一段・跳劈裂地（火）","二段・拖地掀浪（火）","三段・熔岩大迴旋（火）","四段・雙手砸地裂天（火・終結）"],
    skillElem:"fire",ultElem:"fire",
    skill:{name:"炎爆突進斬",short:"炎爆斬",cd:5,dur:1.05,pull:0,mult:[1.5,0.85,0.85,1.8]},
    ult:{name:"烈焰隕星天翔",short:"隕星大招",mult:[3.5,2.2],toast:"烈焰隕星天翔！敵人陷入強力燃燒"}},
  ice:{name:"冰",css:"#0284c7",color:0x38bdf8,light:0xa5f3fc,
    stageElems:["ice","ice","ice","ice","ice"],
    stages:["一段・滑行橫掃槍（冰）","二段・雪花迴旋槍（冰）","三段・新月挑槍（冰）","四段・霜華貫刺（冰）","五段・冰晶天墜槍（冰・終結）"],
    skillElem:"ice",ultElem:"ice",
    skill:{name:"霜華冰晶槍陣",short:"冰晶槍",cd:5.5,dur:1.38,pull:0,mult:[1.35,0.8,0.8,1.7]},
    ult:{name:"極寒冰晶天墜",short:"冰晶大招",mult:[3.3,2.1],toast:"極寒冰晶天墜！敵人被凍結"}},
  thunder:{name:"雷",css:"#a16207",color:0xfacc15,light:0xfde68a,
    stageElems:["thunder","thunder","thunder","thunder","thunder"],
    stages:["一段・居合瞬斬（雷）","二段・逆袈裟瞬斬（雷）","三段・電網旋身（雷）","四段・穿身拔刀（雷）","五段・天雷居合終結（雷・終結）"],
    skillElem:"thunder",ultElem:"thunder",
    skill:{name:"雷光居合連斬",short:"居合斬",cd:4.5,dur:0.95,pull:0,mult:[1.4,0.8,0.8,1.75]},
    ult:{name:"雷霆萬鈞・居合領域",short:"雷霆大招",mult:[3.5,2.2],toast:"雷霆萬鈞！敵人被雷電麻痺"}},
  water:{name:"水",css:"#2563eb",color:0x3b82f6,light:0x93c5fd,
    stageElems:["water","water","water","water","water"],
    stages:["一段・水泡連彈（水）","二段・雙發水泡（水）","三段・彈跳水泡（水）","四段・水龍彈（水）","五段・海嘯水球終結（水・終結）"],
    skillElem:"water",ultElem:"water",
    skill:{name:"潮汐治癒環",short:"潮汐環",cd:5.5,dur:1.35,pull:0.25,mult:[1.3,0.8,0.8,1.65]},
    ult:{name:"深海潮汐・海嘯降臨",short:"海嘯大招",mult:[3.2,2.0],toast:"海嘯降臨！蒼嵐回復了生命"}},
  grass:{name:"草",css:"#16a34a",color:0x22c55e,light:0x86efac,
    stageElems:["grass","grass","grass","grass","grass"],
    stages:["一段・藤蔓速射（草）","二段・雙箭齊發（草）","三段・散射藤箭（草）","四段・貫穿蓄力箭（草）","五段・萬箭藤雨終結（草・終結）"],
    skillElem:"grass",ultElem:"grass",
    skill:{name:"藤蔓纏繞箭",short:"纏繞箭",cd:5,dur:1.15,pull:0,mult:[1.35,0.8,0.8,1.7]},
    ult:{name:"翠綠箭雨・森羅萬象",short:"箭雨大招",mult:[3.3,2.1],toast:"森羅萬象！箭雨與藤蔓齊發"}},
  rock:{name:"岩",css:"#92400e",color:0xd97706,light:0xfcd34d,
    stageElems:["rock","rock","rock","rock"],
    stages:["一段・扛肩砸地（岩）","二段・橫掃崩岩（岩）","三段・旋風錘擊（岩）","四段・崩山裂地終結（岩・終結）"],
    skillElem:"rock",ultElem:"rock",
    skill:{name:"崩岩震地錘",short:"震地錘",cd:5.5,dur:1.2,pull:0,mult:[1.55,0.9,0.9,1.9]},
    ult:{name:"崩山裂地・隕石錘",short:"隕石大招",mult:[3.6,2.3],toast:"隕石錘落下！大地崩裂"}},
  light:{name:"光",css:"#d97706",color:0xfbbf24,light:0xfde68a,
    stageElems:["light","light","light","light","light"],
    stages:["一段・聖錘橫掃（光）","二段・星芒迴旋（光）","三段・升天聖錘（光）","四段・聖光貫錘（光）","五段・聖錘審判終結（光・終結）"],
    skillElem:"light",ultElem:"light",
    skill:{name:"聖光治癒錘",short:"聖光錘",cd:6,dur:1.48,pull:0,mult:[1.3,0.75,0.75,1.6]},
    ult:{name:"聖光審判・星輝降臨",short:"聖光大招",mult:[3.0,1.9],toast:"聖光審判！蒼嵐回復了生命"}}
};

var ELEM_ICON={
  fire:'<path d="M12.6 1.8c.4 3.2-.7 5-2.2 6.7C9 10.2 7.8 11.6 7.8 13.6a4.4 4.4 0 0 0 8.8 0c0-1.2-.5-2.3-1.2-3.3-.2 1-.7 1.7-1.5 2.2.3-2.7-.4-5.4-1.3-7.7zM12 22.4A6.9 6.9 0 0 1 5.1 15.5c0-2.5 1.2-4.5 2.5-6.2C9 7.5 10.4 5.6 10.6 2.6c2.9 1.9 4.3 4.4 4.6 7 .7-.6 1.2-1.4 1.5-2.5 1.4 1.7 2.2 3.9 2.2 6.2A6.9 6.9 0 0 1 12 22.4z"/>',
  wind:'<path d="M3 8c6-4 13-4 16 0-2.5 3.4-7 3.4-9.4 1M2.5 13.5c6.5-3.4 14-3.4 19 1-3.4 3.4-9 3.4-11.4 0M4 19c4.5-2.4 10-2.4 13.5.5-2.4 2.4-6.4 2.4-8.3 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  ice:'<path d="M12 2v20M4 6l16 12M20 6L4 18M12 2l-3 3.5M12 2l3 3.5M12 22l-3-3.5M12 22l3-3.5M4 6l4.6.6M4 6l.6 4.6M20 18l-4.6-.6M20 18l-.6-4.6M20 6l-4.6.6M20 6l-.6 4.6M4 18l4.6-.6M4 18l.6-4.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  thunder:'<path d="M13.5 1.5L4 14h6l-1.8 8.5L18.5 10h-6.2z"/>',
  light:'<path d="M12 2l2.4 6.2L21 9.3l-5 4.4 1.6 6.5L12 16.7l-5.6 3.5L8 13.7 3 9.3l6.6-1.1z"/>',
  water:'<path d="M12 2.5c3.2 4.6 6.5 8.6 6.5 12.3a6.5 6.5 0 1 1-13 0C5.5 11.1 8.8 7.1 12 2.5z"/><path d="M9 15.5a3 3 0 0 0 2.6 3.4" fill="none" stroke="#2563eb" stroke-width="1.8" stroke-linecap="round"/>',
  grass:'<path d="M20 4C11 4.5 5.5 9.5 4.8 18.2c-.1 1 .2 1.8.2 1.8s.8.3 1.8.2C15.5 19.5 20.5 13 20 4z"/><path d="M5 20C8 14 12.5 9.5 18 6" fill="none" stroke="#16a34a" stroke-width="1.8" stroke-linecap="round"/>',
  rock:'<path d="M3 20L9.5 7l3.5 5L15.5 8 21 20z"/><path d="M9.5 7l1.8 3.4L9.2 12" fill="none" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/>'
};

var RARITY={common:"普通",rare:"稀有",epic:"史詩",legend:"傳說"};

var ITEMS=[
 {id:"w_wind",slot:"weapon",name:"疾風雙短劍",elem:"wind",wtype:"daggers",rarity:"rare",atk:24,speed:0.08,price:null,
  desc:"初始武器。風屬性<b>雙短劍</b>，左右手各一把（左手反握）。普攻<b>六段低身連刺＋水平風痕</b>（全武器最快、繞圈打），戰技<b>旋風聚怪斬</b>繞龍捲螺旋飛行聚怪，大招<b>蒼嵐颶風劍陣</b>。移速 +8%。🧪測試期無CD無消耗。",
  vis:{glow:0x14b8a6}},
 {id:"w_fire",slot:"weapon",name:"烈焰雙手大劍",elem:"fire",wtype:"greatsword",rarity:"rare",atk:34,price:{coins:180},
  desc:"火屬性<b>雙手大劍</b>，寬厚巨刃扛在肩上。普攻<b>四段跳劈裂地＋垂直火浪牆</b>、地面熔岩裂紋；戰技<b>炎爆突進斬</b>直線衝鋒，大招<b>烈焰隕星天翔</b>。慢但每下超痛、強力燃燒。🧪測試期無CD無消耗。",
  vis:{glow:0xff5a00}},
 {id:"w_ice",slot:"weapon",name:"霜華長槍",elem:"ice",wtype:"spear",rarity:"epic",atk:42,price:{coins:340},
  desc:"冰屬性<b>長槍</b>，攻擊距離最長的近戰。普攻<b>滑行橫掃槍＋雪花迴旋＋霜華貫刺</b>，命中<b>減速</b>；戰技<b>霜華冰晶槍陣</b>向前扇形冰面推進<b>凍結</b>，大招<b>極寒冰晶天墜</b>。控場最強。🧪測試期無CD無消耗。",
  vis:{glow:0x38bdf8}},
 {id:"w_thunder",slot:"weapon",name:"雷霆太刀",elem:"thunder",wtype:"katana",rarity:"epic",atk:50,crit:0.08,price:{gems:55},
  desc:"雷屬性<b>太刀</b>，腰間掛刀鞘。普攻<b>居合瞬移拔刀斬</b>閃到敵人側面交替斬＋<b>連鎖閃電</b>；戰技<b>雷光居合連斬</b>四段瞬移逐隻連斬，大招<b>雷霆萬鈞・居合領域</b>。暴擊 +8%。🧪測試期無CD無消耗。",
  vis:{glow:0xfacc15}},
 {id:"w_water",slot:"weapon",name:"潮汐法器",elem:"water",wtype:"orb",rarity:"epic",atk:38,energy:0.15,price:{coins:300},
  desc:"水屬性<b>法器</b>，水晶球浮在身邊不用手握。<b>遠程</b>普攻發射會追蹤的<b>水泡</b>、命中回血，三段彈跳水泡在敵人間跳躍；戰技<b>潮汐治癒環</b>邊打邊回血，大招<b>深海潮汐・海嘯降臨</b>。🧪測試期無CD無消耗。",
  vis:{glow:0x2563eb}},
 {id:"w_grass",slot:"weapon",name:"翠藤長弓",elem:"grass",wtype:"bow",rarity:"epic",atk:36,crit:0.1,price:{coins:260},
  desc:"草屬性<b>長弓</b>，左手持弓右手拉弦。<b>遠程</b>普攻射<b>藤蔓箭</b>自動瞄準最近敵人、命中<b>綁住</b>怪物，四段貫穿蓄力箭穿透整排；戰技<b>藤蔓纏繞箭</b>，大招<b>翠綠箭雨・森羅萬象</b>。暴擊 +10%。🧪測試期無CD無消耗。",
  vis:{glow:0x16a34a}},
 {id:"w_rock",slot:"weapon",name:"崩岩大錘",elem:"rock",wtype:"hammer",rarity:"epic",atk:58,def:0.08,price:{gems:70},
  desc:"岩屬性<b>大錘</b>，石錘頭比貓頭還大。普攻<b>四段扛肩砸地</b>震波超大、命中<b>破防</b>（敵人受傷 +25%）並累積<b>護盾</b>；戰技<b>崩岩震地錘</b>，大招<b>崩山裂地・隕石錘</b>。防禦 +8%。🧪測試期無CD無消耗。",
  vis:{glow:0xb45309}},
 {id:"w_light",slot:"weapon",name:"星輝聖錘權杖",elem:"light",wtype:"mace",rarity:"legend",atk:64,crit:0.06,energy:0.2,price:{gems:120},
  desc:"光屬性<b>聖錘權杖</b>，攻擊最高。普攻<b>浮空祈禱＋聖錘橫掃與星芒軌跡</b>、命中<b>回復</b>；戰技<b>聖光治癒錘</b>，大招<b>聖光審判・星輝降臨</b>。光對所有屬性 ×1.0、<b>永不被克制</b>。暴擊 +6%。🧪測試期無CD無消耗。",
  vis:{glow:0xf59e0b}},
 {id:"a_navy",slot:"armor",name:"深藍騎士斗篷",rarity:"common",hp:0,def:0,price:null,
  desc:"蒼嵐的初始小斗篷，深藍漸層配白毛領。沒有額外加成，但很可愛。",
  vis:{top:0x1c2c72,bot:0x2f7bff,inTop:0x2c439e,inBot:0x7db4ff,gem:0x2f7bff,sx:1,sy:1}},
 {id:"a_green",slot:"armor",name:"翠綠旅人斗篷",rarity:"rare",hp:240,def:0.06,price:{coins:90},
  desc:"原野旅人的翠綠斗篷。生命上限 +240，受到傷害 -6%。",
  vis:{top:0x14532d,bot:0x22c55e,inTop:0x166534,inBot:0x86efac,gem:0x22c55e,sx:1.04,sy:1.03}},
 {id:"a_red",slot:"armor",name:"緋紅炎紋斗篷",rarity:"epic",hp:460,def:0.12,price:{coins:260},
  desc:"繡著火焰紋路的緋紅斗篷。生命上限 +460，受到傷害 -12%。",
  vis:{top:0x7f1d1d,bot:0xef4444,inTop:0x991b1b,inBot:0xfca5a5,gem:0xff7b1c,sx:1.08,sy:1.06}},
 {id:"a_white",slot:"armor",name:"雪白聖羽斗篷",rarity:"epic",hp:760,def:0.18,price:{gems:70},
  desc:"像翅膀一樣潔白的聖羽斗篷。生命上限 +760，受到傷害 -18%。",
  vis:{top:0xf8fafc,bot:0xfde68a,inTop:0xffffff,inBot:0xfef3c7,gem:0xf59e0b,sx:1.12,sy:1.1}},
 {id:"a_star",slot:"armor",name:"星夜斗篷",rarity:"legend",hp:1150,def:0.25,price:{gems:135},
  desc:"把整片星空披在身上的斗篷，又大又華麗。生命上限 +1150，受到傷害 -25%。",
  vis:{top:0x1e1b4b,bot:0x7c3aed,inTop:0x312e81,inBot:0xc4b5fd,gem:0xa78bfa,sx:1.18,sy:1.14}},
 {id:"acc_bow",slot:"acc",name:"粉紅大蝴蝶結",rarity:"rare",crit:0.08,price:{coins:70},
  desc:"綁在左耳的粉紅大蝴蝶結，超級可愛。暴擊率 +8%。"},
 {id:"acc_bell",slot:"acc",name:"金鈴鐺項圈",rarity:"rare",energy:0.4,price:{coins:150},
  desc:"脖子上的金色鈴鐺，跑起來叮噹響。大招能量回復 +40%，大招放得更勤。"},
 {id:"acc_feather",slot:"acc",name:"疾風羽飾",rarity:"epic",speed:0.12,price:{coins:240},
  desc:"右耳的青色羽毛飾品。移動速度 +12%，跑起來像風一樣。"},
 {id:"acc_star",slot:"acc",name:"星石耳環",rarity:"epic",crit:0.12,energy:0.25,price:{gems:55},
  desc:"左耳垂下的紫色星石耳環，會發光。暴擊率 +12%，能量回復 +25%。"},
 {id:"acc_moon",slot:"acc",name:"月亮髮夾",rarity:"legend",crit:0.15,speed:0.08,price:{gems:110},
  desc:"額頭側的金色月亮髮夾。暴擊率 +15%，移動速度 +8%。"},
 {id:"p_heal",slot:"potion",name:"回復藥水",rarity:"common",price:{coins:40},heal:0.35,
  desc:"回復生命上限 35%。戰鬥中按藥水按鈕或 R 鍵使用。"},
 {id:"p_heal2",slot:"potion",name:"大回復藥水",rarity:"rare",price:{coins:95},heal:0.75,
  desc:"回復生命上限 75%。血量見底時的救命藥。"},
 {id:"p_energy",slot:"potion",name:"能量藥劑",rarity:"rare",price:{coins:60},energyP:50,
  desc:"立刻獲得 50 點大招能量，差一點就能放大招時喝。"},
 {id:"p_power",slot:"potion",name:"力量藥劑",rarity:"epic",price:{coins:85},buff:true,
  desc:"20 秒內攻擊力 +30%。打精英怪和魔像前先喝一瓶。"}
];

var WEAPON_GROW={
  w_wind:{grow:2.4,refineName:"颶風之心",refinePer:10,refineSpec:"聚怪拉力",refineSpecPer:6},
  w_fire:{grow:3.6,refineName:"熔火之怒",refinePer:11,refineSpec:"燃燒傷害",refineSpecPer:8},
  w_ice:{grow:3.9,refineName:"極寒領域",refinePer:10,refineSpec:"凍結／減速時間",refineSpecPer:7},
  w_thunder:{grow:4.5,refineName:"雷霆萬鈞",refinePer:11,refineSpec:"連鎖次數（R2/R4 各 +1）・麻痺時間",refineSpecPer:7},
  w_water:{grow:3.7,refineName:"潮汐恩澤",refinePer:10,refineSpec:"回血量",refineSpecPer:8},
  w_grass:{grow:3.5,refineName:"森羅纏繞",refinePer:10,refineSpec:"綁住時間",refineSpecPer:8},
  w_rock:{grow:5.1,refineName:"崩山之力",refinePer:12,refineSpec:"護盾量",refineSpecPer:10},
  w_light:{grow:5.7,refineName:"星輝審判",refinePer:12,refineSpec:"回血量",refineSpecPer:8}
};

var CORE_NAME={fire:"炎之核",water:"潮之核",grass:"翠之核",thunder:"雷之核",
  ice:"霜之核",wind:"風之核",rock:"岩之核",light:"光之核"};

var COMBOS={
  /* 烈焰長劍：四段慢而沉重——跳劈、拖地火浪上撩、重旋、雙手砸地 */
  fire:[
    {mult:1.25,dur:0.46,range:3.5,arc:1.35,knock:6.0,lunge:4.4,pose:"fireLeapChop",fx:"flameWallFx",move:"heavy",flourish:1},
    {mult:1.45,dur:0.50,range:3.7,arc:1.15,knock:7.0,lunge:3.2,pose:"fireDragUpper",fx:"flameUpperFx",move:"heavy",flourish:-1},
    {mult:1.60,dur:0.58,range:4.1,arc:Math.PI,knock:8.0,lunge:2.2,pose:"fireHeavySpin",fx:"flameRingFx",move:"heavy",flourish:1},
    {mult:2.75,dur:0.74,range:4.7,arc:1.85,knock:14,lunge:5.6,pose:"fireSlamFin",fx:"fireCross",final:true,move:"heavy",flourish:0.7}
  ],
  /* 疾風短劍：六段最快——低身連刺、貼地旋、三連刺、躍空龍捲、貫風、鑽頭終結 */
  wind:[
    {mult:0.78,dur:0.18,range:3.2,arc:0.95,knock:2.0,lunge:6.0,pose:"windStab",fx:"windStreakFx",lock:7.5,move:"hop",flourish:1},
    {mult:0.85,dur:0.20,range:3.5,arc:Math.PI,knock:2.5,lunge:3.2,pose:"windLowSpin",fx:"windSpiralFx",pull:0.35,move:"hop",flourish:-1},
    {mult:0.98,dur:0.20,range:3.3,arc:0.85,knock:2.5,lunge:6.4,pose:"windTriple",fx:"windStreak3Fx",lock:7.5,move:"hop",flourish:1},
    {mult:1.08,dur:0.26,range:3.7,arc:Math.PI,knock:3.5,lunge:4.2,pose:"windCyclone",fx:"windCycloneFx",pull:0.38,move:"hop",flourish:-1},
    {mult:1.28,dur:0.24,range:4.3,arc:0.82,knock:5.0,lunge:10.5,pose:"windDashThrust",fx:"windPierceFx",lock:8.5,move:"hop",flourish:1},
    {mult:2.15,dur:0.48,range:4.5,arc:1.70,knock:11,lunge:6.4,pose:"windDrillFin",fx:"windCross",final:true,flourish:0.7}
  ],
  /* 霜華冰劍：冰上滑行迴旋——單腳橫掃、芭蕾迴旋、新月上撩、優雅突刺、雪花砸落 */
  ice:[
    {mult:1.00,dur:0.36,range:3.6,arc:1.70,knock:3.0,lunge:3.4,pose:"iceGlideSweep",fx:"iceFanFx",move:"glide",flourish:1},
    {mult:1.14,dur:0.44,range:3.9,arc:Math.PI,knock:3.5,lunge:2.4,pose:"icePirouette",fx:"iceOrbitFx",move:"glide",flourish:-1},
    {mult:1.24,dur:0.36,range:3.5,arc:1.20,knock:4.0,lunge:3.8,pose:"iceCrescent",fx:"iceCrescentFx",move:"glide",flourish:1},
    {mult:1.40,dur:0.34,range:4.3,arc:0.80,knock:5.0,lunge:8.2,pose:"iceLunge",fx:"icePierceFx",lock:8.5,move:"glide",flourish:-1},
    {mult:2.35,dur:0.62,range:4.6,arc:1.80,knock:10,lunge:5.2,pose:"iceSnowFin",fx:"iceCross",final:true,flourish:0.7}
  ],
  /* 雷霆之刃：折線瞬移——閃到敵人側面交替斬、電網旋身、穿身突刺、天雷砸落 */
  thunder:[
    {mult:1.08,dur:0.21,range:3.4,arc:1.35,knock:3.0,lunge:7.0,pose:"boltBlink1",fx:"boltSlashFx",lock:10,move:"blink",flourish:1},
    {mult:1.18,dur:0.21,range:3.4,arc:1.35,knock:3.5,lunge:7.0,pose:"boltBlink2",fx:"boltSlash2Fx",lock:10,move:"blink",flourish:-1},
    {mult:1.34,dur:0.30,range:3.9,arc:Math.PI,knock:5.0,lunge:3.0,pose:"boltStormSpin",fx:"boltWebFx",flourish:1},
    {mult:1.55,dur:0.25,range:4.4,arc:0.85,knock:6.0,lunge:11.0,pose:"boltBlinkThrust",fx:"boltPierceFx",lock:10.5,move:"blink",flourish:-1},
    {mult:2.50,dur:0.58,range:4.7,arc:1.85,knock:12,lunge:6.0,pose:"boltSkyFin",fx:"boltCross",final:true,flourish:0.7}
  ],
  /* 星輝聖劍：浮空祈禱——祈禱橫斬、頭頂聖環、升天斬、聖槍、審判光柱 */
  light:[
    {mult:1.04,dur:0.38,range:3.5,arc:1.50,knock:3.5,lunge:3.2,pose:"holyPraySlash",fx:"holyHaloFx",move:"float",flourish:1},
    {mult:1.18,dur:0.46,range:4.0,arc:Math.PI,knock:4.0,lunge:1.8,pose:"holyHaloRing",fx:"holyOrbitFx",move:"float",flourish:-1},
    {mult:1.30,dur:0.38,range:3.6,arc:1.25,knock:4.5,lunge:3.6,pose:"holyAscend",fx:"holyAscendFx",move:"float",flourish:1},
    {mult:1.45,dur:0.36,range:4.3,arc:0.85,knock:5.5,lunge:8.0,pose:"holySpear",fx:"holyPierceFx",lock:8.5,move:"float",flourish:-1},
    {mult:2.40,dur:0.64,range:4.7,arc:1.85,knock:11,lunge:5.2,pose:"holyJudgeFin",fx:"holyCross",final:true,flourish:0.7}
  ],
  /* 潮汐法器：遠程水泡——單發、雙發、水環推怪、水龍彈、海嘯水球 */
  water:[
    {mult:0.95,dur:0.34,range:3.4,arc:1.2,knock:3.0,lunge:0.6,pose:"orbPush",fx:"orbBubbleFx",lock:17,proj:{kind:"bubble",count:1,speed:25},flourish:1},
    {mult:1.05,dur:0.36,range:3.4,arc:1.2,knock:3.0,lunge:0.6,pose:"orbPush2",fx:"orbBubble2Fx",lock:17,proj:{kind:"bubble",count:2,speed:25,spread:0.13},flourish:-1},
    {mult:1.18,dur:0.44,range:4.4,arc:Math.PI,knock:4.5,lunge:0.4,pose:"orbRing",fx:"orbBounceFx",lock:17,proj:{kind:"bubble",count:1,speed:24,bounce:3},flourish:1},
    {mult:1.42,dur:0.42,range:3.6,arc:1.1,knock:7.0,lunge:0.8,pose:"orbDragon",fx:"orbDragonFx",lock:18,proj:{kind:"bubble",count:1,speed:27,big:true,splash:2.4},flourish:-1},
    {mult:2.25,dur:0.62,range:4.6,arc:1.8,knock:11,lunge:1.2,pose:"orbFin",fx:"waterCross",final:true,lock:18,flourish:0.7}
  ],
  /* 翠藤長弓：遠程藤蔓箭——速射、雙箭、散射、貫穿蓄力、箭雨終結 */
  grass:[
    {mult:1.00,dur:0.32,range:3.4,arc:1.1,knock:2.5,lunge:0.2,pose:"bowShot",fx:"bowShotFx",lock:19,proj:{kind:"arrow",count:1,speed:36},flourish:1},
    {mult:1.10,dur:0.36,range:3.4,arc:1.1,knock:2.5,lunge:0.2,pose:"bowDouble",fx:"bowDoubleFx",lock:19,proj:{kind:"arrow",count:2,speed:36,spread:0.07,arcPair:true},flourish:-1},
    {mult:1.20,dur:0.40,range:3.4,arc:1.1,knock:3.0,lunge:0.2,pose:"bowFan",fx:"bowFanFx",lock:19,proj:{kind:"arrow",count:3,speed:35,spread:0.2,vineBurst:true},flourish:1},
    {mult:1.55,dur:0.54,range:3.8,arc:0.9,knock:8.0,lunge:0.4,pose:"bowCharge",fx:"bowChargeFx",lock:20,proj:{kind:"arrow",count:1,speed:44,pierce:true,big:true},flourish:-1},
    {mult:2.30,dur:0.64,range:4.6,arc:1.8,knock:10,lunge:1.0,pose:"bowFin",fx:"grassCross",final:true,lock:19,flourish:0.7}
  ],
  /* 崩岩大錘：四段最慢最重——扛肩砸地、橫掃、旋風錘、崩山裂地 */
  rock:[
    {mult:1.38,dur:0.52,range:3.9,arc:1.4,knock:10,lunge:3.8,pose:"hammerSlam",fx:"rockSlamFx",move:"heavy",flourish:1},
    {mult:1.58,dur:0.56,range:4.1,arc:1.7,knock:11,lunge:2.8,pose:"hammerSweep",fx:"rockSweepFx",move:"heavy",flourish:-1},
    {mult:1.75,dur:0.66,range:4.5,arc:Math.PI,knock:12,lunge:2.0,pose:"hammerSpin",fx:"rockSpinFx",move:"heavy",flourish:1},
    {mult:2.95,dur:0.82,range:5.1,arc:1.9,knock:18,lunge:5.4,pose:"hammerFin",fx:"rockCross",final:true,move:"heavy",flourish:0.7}
  ]
};

var CHARGE_NAMES={wind:"交叉疾風突進斬",fire:"熔岩跳劈",
  ice:"霜華貫穿突刺",thunder:"雷暴收刀斬",water:"巨型潮汐泡",
  grass:"貫穿藤蔓蓄力箭",rock:"崩岩裂地推進",light:"聖光審判光束"};

var ULT_DUR_BY={wind:2.7,fire:3.0,ice:3.1,thunder:2.3,water:3.1,
  grass:2.9,rock:2.8,light:3.2};

var ZONE_POOLS={
  plain:["slime","slime","maskbeast","wolf","shroom"],
  forest:["boar","boar","spider","shroom","maskbeast"],
  lake:["crab","frog","frog","slime","eye"],
  snow:["penguin","penguin","snowman","wolf","eye"],
  volcano:["lavaslime","lavaslime","imp","maskbeast","eye"],
  ruins:["skeleton","skeleton","eye","shroom","wolf"]
};

var QUESTS=[
  {text:"擊敗任意怪物",need:5,event:"kill"},
  {text:"收集星輝（青色晶體）",need:3,event:"star"},
  {text:"開啟寶箱",need:2,event:"chest"},
  {text:"探索新區域（森林／湖畔／雪原／火山／遺跡）",need:2,event:"zone"},
  {text:"擊敗怪物，守護原野",need:14,event:"kill"},
  {text:"擊敗任一區域 Boss（森羅古樹／潮汐守衛／霜雪女王／熔火巨龍／石像魔像）",need:1,event:"boss"},
  {text:"收集更多星輝",need:4,event:"star"},
  {text:"自由探索六區，挑戰更高波次！",need:9999,event:"kill"}
];

var ELEM_FX={
  fire:{main:0xff7b1c,light:0xffd166,shape:"ember",grav:-2.6,add:true},
  wind:{main:0x2dd4bf,light:0xecfdf5,shape:"leaf",grav:0.2,add:true},
  ice:{main:0x7dd3fc,light:0xf0f9ff,shape:"octa",grav:3.2,add:true},
  thunder:{main:0xfacc15,light:0xa78bfa,shape:"tetra",grav:1.2,add:true},
  water:{main:0x3b82f6,light:0xbfdbfe,shape:"drop",grav:-1.6,add:true},
  grass:{main:0x22c55e,light:0xbbf7d0,shape:"leaf",grav:1.4,add:true},
  rock:{main:0xb45309,light:0xe8b06a,shape:"tetra",grav:9.5,add:false},
  light:{main:0xfbbf24,light:0xfffbeb,shape:"star",grav:-1.2,add:true}
};