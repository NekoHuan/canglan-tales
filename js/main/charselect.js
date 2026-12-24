/* 《蒼嵐物語》js/main/charselect.js — 選角/暱稱流程（由 js/main.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 選角＋暱稱流程 =================
   開始冒險（無存檔）／重新開始 → 選角 → 輸入暱稱 → 進遊戲；
   繼續冒險直接用存檔角色與暱稱；開始畫面「更換角色」可換角
   不重置進度。選角預覽即時套用外觀與被動，取消會還原原角色；
   確認前不寫存檔（saveGame 在選角／暱稱開啟時暫停）。 */
var selectOpen=false,nicknameOpen=false,selectMode="new",selectIdx=0;
var selectOriginal=null,previewYaw=0,previewDrag=null,previewIdle=0,selectBound=false;
var pendingNickname="";
function sanitizeNickname(v){
  var t=String(v==null?"":v).trim().slice(0,8);
  return t||"冒險者";
}
function updateCharacterLabels(){
  var def=charById(G.charId),nick=sanitizeNickname(G.nickname);
  G.nickname=nick;
  if($("shopTitle"))$("shopTitle").textContent=nick+"的裝備商店";
  if($("bagTitle"))$("bagTitle").textContent=nick+"的背包";
  if($("status"))$("status").setAttribute("aria-label",nick+"（"+def.name+"・"+charTitle(def)+"）生命狀態");
  if($("nameTag"))$("nameTag").textContent=nick;
}
function applyCharacter(id,keepRatio){
  var def=charById(id);
  var ratio=G.maxHp>0?clamp(G.hp/G.maxHp,0,1):1;
  G.charId=def.id;
  hero.setCharacterVisual(def);
  recalcStats();
  if(keepRatio)G.hp=clamp(Math.round(G.maxHp*ratio),G.playing&&!G.over?1:0,G.maxHp);
  updateCharacterLabels();
  updateHUD();
  updateNameTag();
  return def;
}
function updateNameTag(){
  var tag=$("nameTag");if(!tag)return;
  if(!G.playing||G.over||selectOpen||nicknameOpen){tag.style.display="none";return;}
  var _cd=charById(G.charId);var lift=_cd.nameLift||(2.34*(_cd.scale||1));
  _v.set(G.px,G.py+lift,G.pz).project(camera);
  if(_v.z>1||_v.x<-1.05||_v.x>1.05||_v.y<-1.05||_v.y>1.05){tag.style.display="none";return;}
  tag.textContent=sanitizeNickname(G.nickname);
  tag.style.display="block";
  tag.style.left=((_v.x*0.5+0.5)*viewW)+"px";
  tag.style.top=((-_v.y*0.5+0.5)*viewH)+"px";
}
function buildCharRail(){
  var rail=$("charRail");
  if(!rail||rail.children.length)return;
  CHARACTERS.forEach(function(def,i){
    var btn=document.createElement("button");
    btn.type="button";btn.className="charChoice";btn.dataset.idx=i;
    btn.setAttribute("role","option");
    btn.setAttribute("aria-label",def.name+"・"+charTitle(def));
    btn.style.setProperty("--choiceAccent",def.accent);
    btn.innerHTML='<span class="avatar" style="background:linear-gradient(145deg,'+
      def.accent+','+def.accent2+')">'+def.icon+'</span><b>'+def.name+
      '</b><span>'+charElemName(def)+'・'+def.role+'</span>';
    rail.appendChild(btn);
  });
}
function renderCharSelect(){
  var def=CHARACTERS[selectIdx];
  applyCharacter(def.id,true);       /* 預覽即時換外觀（被動同步） */
  var overlay=$("charSelect");
  overlay.style.setProperty("--accent",def.accent);
  overlay.style.setProperty("--accent2",def.accent2);
  setCharBackdrop(def.id);   /* 每位角色專屬元素背景，平滑交叉淡入 */
  $("charSpecies").textContent=def.icon+" "+charTitle(def);
  var affName={daggers:"雙短劍",greatsword:"雙手大劍",spear:"長槍",
    katana:"太刀",orb:"法器",bow:"長弓",hammer:"大錘",mace:"權杖"}
    [def.affinityWeapon]||def.affinityWeapon;
  $("charAffinity").textContent="親和武器 "+affName+
    "・同屬性傷害 +8%";
  $("charPassive").textContent="被動・"+def.passive.name+"："+def.passive.text;
  $("charName").textContent=def.name;
  $("charDesc").textContent=def.desc;
  var rail=$("charRail");
  Array.prototype.forEach.call(rail.children,function(btn,i){
    var on=i===selectIdx;
    btn.classList.toggle("on",on);
    btn.setAttribute("aria-selected",on?"true":"false");
    if(on&&btn.scrollIntoView){
      try{btn.scrollIntoView({behavior:reduced?"auto":"smooth",inline:"center",block:"nearest"});}
      catch(e){btn.scrollIntoView();}
    }
  });
}
/* ===== 選角主題背景：每位角色專屬元素場景（非遊戲地圖）=====
   嵐音深藍星夜＋風、緋櫻緋紅火焰櫻花、雪鈴冰藍粉雪花、
   森蘿翠綠竹林光斑、星曜紫金星空月亮、岩守大地棕金山岩、
   潮歌水藍波浪泡泡、雷音紫電夜空。全屏漸層＋大剪影＋漂浮粒子，兩層交叉淡入；
   選角期間隱藏整個世界場景，只留角色 3D 本體站在前景。 */
function bdSvg(inner){
  return '<svg class="bdArt" viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+inner+'</svg>';
}
function bdBamboo(x,h,w,color,op){
  var s='<g opacity="'+op+'"><rect x="'+x+'" y="'+(810-h)+'" width="'+w+'" height="'+h+'" rx="'+(w/2)+'" fill="'+color+'"/>';
  for(var y=810-h+70;y<790;y+=86)
    s+='<rect x="'+(x-2)+'" y="'+y+'" width="'+(w+4)+'" height="7" rx="3.5" fill="rgba(2,24,12,.55)"/>';
  for(var i=0;i<6;i++){
    var ly=810-h+40+i*(h/6.5),dir=i%2?1:-1;
    s+='<ellipse cx="'+(x+w/2+dir*(34+((i*29)%26)))+'" cy="'+ly+'" rx="'+(46+((i*17)%22))+
      '" ry="11" fill="'+color+'" transform="rotate('+(dir*-24)+' '+(x+w/2)+' '+ly+')"/>';
  }
  return s+'</g>';
}
var CHAR_BACKDROPS={
  lanyin:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(56,189,248,.40),rgba(56,189,248,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 58%,rgba(2,6,24,.55) 100%),linear-gradient(180deg,#040a26 0%,#0a2470 46%,#14419b 76%,#081c4e 100%)",
    sun:0xbfe0ff,sunI:1.85,hemiSky:0x9fd4ff,hemiGnd:0x1c2c72,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="1180" cy="128" r="86" fill="rgba(191,224,255,.16)"/><circle cx="1180" cy="128" r="52" fill="rgba(219,238,255,.30)"/>'+
      '<g fill="none" stroke-linecap="round">'+
      '<path d="M-60 560 C 320 470, 520 640, 900 540 S 1360 430, 1520 500" stroke="rgba(125,211,252,.34)" stroke-width="7"/>'+
      '<path d="M-60 640 C 360 560, 620 720, 1010 620 S 1380 540, 1520 600" stroke="rgba(186,230,253,.26)" stroke-width="5"/>'+
      '<path d="M-40 300 C 300 220, 560 360, 940 270 S 1340 200, 1500 250" stroke="rgba(125,211,252,.22)" stroke-width="5"/>'+
      '<path d="M120 720 C 420 660, 760 760, 1180 690" stroke="rgba(224,242,254,.20)" stroke-width="4"/>'+
      '<path d="M240 150 C 520 90, 820 190, 1160 120" stroke="rgba(186,230,253,.18)" stroke-width="4"/></g>'+
      '<path d="M0 810 L0 740 C 300 690, 560 760, 900 716 C 1160 684, 1320 724, 1440 700 L1440 810 Z" fill="rgba(4,14,44,.55)"/>'),
    parts:[["pStar",42,5,13,["#ffffff","#bae6fd","#fde68a"]],["pDot",26,2,4,["#dbeafe"]],["pStreak",7,90,190,null]]},
  feiying:{bg:"radial-gradient(ellipse 58% 66% at 42% 42%,rgba(251,146,60,.44),rgba(251,146,60,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(24,4,0,.60) 100%),linear-gradient(180deg,#200503 0%,#6d1a04 44%,#b33c08 76%,#3d0a02 100%)",
    sun:0xffd9a8,sunI:1.9,hemiSky:0xffc79a,hemiGnd:0x7c2d12,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="605" cy="330" r="215" fill="rgba(249,115,22,.20)"/><circle cx="605" cy="330" r="140" fill="rgba(251,191,36,.16)"/>'+
      '<path d="M0 810 L0 700 C60 640 40 580 95 520 C110 590 150 600 175 545 C215 625 260 610 300 540 C330 630 390 640 430 560 C470 645 530 640 575 565 C615 650 680 645 725 560 C765 640 830 640 875 555 C915 640 980 645 1025 560 C1065 645 1130 640 1175 550 C1215 635 1280 640 1325 560 C1365 640 1410 635 1440 585 L1440 810 Z" fill="rgba(124,45,18,.52)"/>'+
      '<path d="M0 810 L0 760 C70 705 55 650 115 600 C130 665 175 675 205 625 C245 700 300 690 340 625 C375 705 440 710 485 635 C525 712 590 708 635 640 C675 715 745 712 790 635 C830 712 900 712 945 632 C985 710 1055 712 1100 635 C1140 712 1210 710 1255 632 C1295 708 1360 710 1405 640 L1440 675 L1440 810 Z" fill="rgba(45,8,1,.72)"/>'),
    parts:[["pDot pRise",52,3,8,["#fdba74","#fbbf24","#fff7ed","#fb923c"]],["pStar",10,6,11,["#fde68a"]]]},
  xueling:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(249,168,212,.36),rgba(249,168,212,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 58%,rgba(10,20,60,.50) 100%),linear-gradient(180deg,#172554 0%,#2563eb 42%,#38bdf8 74%,#f9a8d4 118%)",
    sun:0xffe4f1,sunI:1.85,hemiSky:0xcfe9ff,hemiGnd:0x9d6b8f,hemiI:1.0,expo:1.14,
    art:bdSvg(
      '<g fill="rgba(224,242,254,.34)"><polygon points="90,810 150,470 215,810"/><polygon points="190,810 235,560 285,810"/>'+
      '<polygon points="1250,810 1315,440 1385,810"/><polygon points="1155,810 1200,575 1250,810"/></g>'+
      '<g fill="rgba(255,255,255,.30)"><polygon points="150,470 178,640 150,810 122,640"/><polygon points="1315,440 1346,630 1315,810 1286,630"/></g>'+
      '<path d="M0 810 L0 748 C240 700, 480 764, 760 728 C1040 692, 1260 744, 1440 716 L1440 810 Z" fill="rgba(255,241,247,.88)"/>'+
      '<path d="M0 810 L0 782 C320 742, 700 792, 1040 762 C1240 746, 1360 766, 1440 756 L1440 810 Z" fill="rgba(255,255,255,.95)"/>'),
    parts:[["pDot pFall",64,3,9,["#ffffff","#e0f2fe","#fce7f3"]],["pStar",14,6,12,["#ffffff","#fbcfe8"]]]},
  senluo:{bg:"radial-gradient(ellipse 58% 66% at 42% 38%,rgba(190,242,100,.32),rgba(190,242,100,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(1,16,7,.62) 100%),linear-gradient(180deg,#02180c 0%,#14532d 44%,#1d7a43 76%,#07281a 100%)",
    sun:0xfff3c4,sunI:1.9,hemiSky:0xd9f99d,hemiGnd:0x14532d,hemiI:0.95,expo:1.12,
    art:bdSvg(
      bdBamboo(36,760,30,"rgba(34,197,94,.30)",0.9)+bdBamboo(118,640,22,"rgba(74,222,128,.24)",0.9)+
      bdBamboo(1330,780,32,"rgba(34,197,94,.30)",0.9)+bdBamboo(1246,620,22,"rgba(74,222,128,.22)",0.9)+
      bdBamboo(-16,860,40,"rgba(4,36,20,.78)",1)+bdBamboo(1408,860,42,"rgba(4,36,20,.78)",1)+
      '<path d="M0 810 L0 756 C320 716, 680 776, 1040 738 C1240 718, 1360 740, 1440 728 L1440 810 Z" fill="rgba(3,32,18,.66)"/>'),
    parts:[["pGlow",16,26,74,null],["pLeaf",18,10,18,null],["pDot",22,2,4,["#fef9c3"]]]},
  xingyao:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(196,181,253,.36),rgba(196,181,253,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(8,2,28,.62) 100%),linear-gradient(180deg,#12082e 0%,#2e1065 44%,#5b21b6 76%,#1a0b40 100%)",
    sun:0xfde9c8,sunI:1.85,hemiSky:0xc4b5fd,hemiGnd:0x2e1065,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="330" cy="185" r="118" fill="rgba(251,191,36,.18)"/>'+
      '<path d="M392 84 A118 118 0 1 0 392 286 A94 94 0 1 1 392 84 Z" fill="#fcd34d" opacity=".92"/>'+
      '<g stroke="rgba(221,214,254,.45)" stroke-width="2"><polyline points="880,150 960,105 1045,150 1115,95" fill="none"/>'+
      '<polyline points="1050,300 1140,255 1225,300" fill="none"/></g>'+
      '<g fill="#fde68a"><circle cx="880" cy="150" r="5"/><circle cx="960" cy="105" r="6"/><circle cx="1045" cy="150" r="5"/>'+
      '<circle cx="1115" cy="95" r="6"/><circle cx="1050" cy="300" r="5"/><circle cx="1140" cy="255" r="6"/><circle cx="1225" cy="300" r="5"/></g>'+
      '<path d="M0 810 L0 752 C300 706, 620 770, 940 730 C1180 702, 1340 736, 1440 720 L1440 810 Z" fill="rgba(18,6,48,.62)"/>'),
    parts:[["pStar",48,5,13,["#ffffff","#fde68a","#ddd6fe"]],["pDot",30,2,4,["#ede9fe"]],["pStreak",3,80,150,null]]},
  yanshou:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(251,191,36,.38),rgba(251,191,36,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 57%,rgba(24,12,2,.58) 100%),linear-gradient(180deg,#1c1206 0%,#57350f 44%,#a16207 76%,#38200a 100%)",
    sun:0xffe8bd,sunI:1.9,hemiSky:0xfde0a8,hemiGnd:0x6b3f1d,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="1120" cy="168" r="96" fill="rgba(253,230,138,.24)"/><circle cx="1120" cy="168" r="62" fill="rgba(254,243,199,.55)"/>'+
      '<polygon points="0,810 0,560 190,400 350,540 520,380 700,545 880,405 1050,550 1230,420 1440,565 1440,810" fill="rgba(217,119,6,.34)"/>'+
      '<polygon points="0,810 0,650 240,500 430,640 640,490 860,645 1080,505 1280,640 1440,545 1440,810" fill="rgba(146,64,14,.55)"/>'+
      '<polygon points="0,810 0,730 300,610 560,725 840,605 1120,720 1440,630 1440,810" fill="rgba(56,28,6,.82)"/>'+
      '<g fill="rgba(254,243,199,.75)"><polygon points="520,380 552,414 520,432 490,412"/><polygon points="880,405 910,438 880,454 852,436"/></g>'),
    parts:[["pDot pRise",40,3,7,["#fde68a","#fbbf24","#fffbeb"]],["pStar",10,6,11,["#fef3c7"]]]},
  chaoge:{bg:"radial-gradient(ellipse 58% 66% at 42% 38%,rgba(103,232,249,.40),rgba(103,232,249,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 57%,rgba(2,20,36,.58) 100%),linear-gradient(180deg,#04263b 0%,#075985 42%,#0284c7 74%,#0e7490 100%)",
    sun:0xd8f4ff,sunI:1.85,hemiSky:0xa5e8ff,hemiGnd:0x075985,hemiI:0.98,expo:1.13,
    art:bdSvg(
      '<circle cx="605" cy="300" r="205" fill="rgba(186,230,253,.16)"/>'+
      '<g fill="none" stroke="rgba(186,230,253,.20)" stroke-width="5" stroke-linecap="round">'+
      '<path d="M-40 250 C 220 205, 420 285, 700 240 S 1180 195, 1490 245"/>'+
      '<path d="M-40 350 C 260 305, 500 385, 800 338 S 1240 298, 1490 342"/></g>'+
      '<path d="M0 810 L0 668 C180 618, 340 700, 540 656 C740 612, 900 696, 1100 652 C1260 618, 1370 656, 1440 640 L1440 810 Z" fill="rgba(8,145,178,.50)"/>'+
      '<path d="M0 810 L0 724 C200 678, 380 750, 580 712 C780 674, 940 748, 1140 710 C1290 682, 1380 712, 1440 700 L1440 810 Z" fill="rgba(3,105,161,.62)"/>'+
      '<path d="M0 724 C200 678, 380 750, 580 712 C780 674, 940 748, 1140 710 C1290 682, 1380 712, 1440 700" fill="none" stroke="rgba(224,242,254,.55)" stroke-width="5" stroke-linecap="round"/>'+
      '<path d="M0 810 L0 782 C260 742, 520 798, 800 768 C1080 738, 1300 782, 1440 762 L1440 810 Z" fill="rgba(8,47,73,.72)"/>'),
    parts:[["pBubble",34,8,30,null],["pDot pRise",24,2,5,["#e0f2fe","#a5f3fc"]],["pStar",8,6,10,["#e0f2fe"]]]}
};
CHAR_BACKDROPS.leiyin=Object.assign({},CHAR_BACKDROPS.xingyao,{
  bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(167,139,250,.42),rgba(167,139,250,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(10,2,28,.62) 100%),linear-gradient(180deg,#0d0524 0%,#2e1065 44%,#6d28d9 76%,#170a38 100%)",
  parts:[["pStar",36,5,12,["#ffffff","#fde68a","#c4b5fd"]],["pDot pRise",34,3,7,["#fde68a","#a78bfa","#ffffff"]],["pStreak",6,90,180,null]]});
function bdParticlesHtml(theme){
  var html="";
  theme.parts.forEach(function(spec){
    var cls=spec[0],n=spec[1],sMin=spec[2],sMax=spec[3],colors=spec[4];
    for(var i=0;i<n;i++){
      var size=rand(sMin,sMax),left=rand(1,98),top,style="";
      if(cls.indexOf("pRise")>=0||cls.indexOf("pBubble")>=0)top=rand(76,102);
      else if(cls.indexOf("pFall")>=0||cls.indexOf("pLeaf")>=0)top=rand(-6,12);
      else if(cls.indexOf("pStreak")>=0){left=0;top=rand(8,72);}
      else top=rand(3,80);
      style+="left:"+left.toFixed(1)+"%;top:"+top.toFixed(1)+"%;width:"+size.toFixed(0)+
        "px;height:"+(cls.indexOf("pStreak")>=0?3:size).toFixed(0)+"px;";
      if(colors)style+="background:"+colors[randi(0,colors.length-1)]+";";
      if(cls.indexOf("pGlow")>=0)
        style+="background:radial-gradient(circle,rgba(254,249,195,.55),rgba(254,249,195,0) 68%);";
      if(cls.indexOf("pDot")>=0)style+="box-shadow:0 0 8px 2px rgba(255,255,255,.35);";
      style+="--d:"+rand(2.4,11).toFixed(2)+"s;--dl:-"+rand(0,11).toFixed(2)+
        "s;--dx:"+rand(-4,4).toFixed(1)+"cqw;--dy:"+rand(-6,2).toFixed(1)+
        "cqh;--sw:"+rand(0.8,3.4).toFixed(1)+"cqw;--o:"+rand(0.55,0.98).toFixed(2)+";";
      html+='<span class="bdP '+cls+'" style="'+style+'"></span>';
    }
  });
  return html;
}
var bdLayerIdx=0,bdThemeId=null,bdTheme=null,bdWorldHidden=null;
function setCharBackdrop(id){
  var theme=CHAR_BACKDROPS[id]||CHAR_BACKDROPS.lanyin;
  bdTheme=theme;
  if(bdThemeId===id)return;
  bdThemeId=id;
  var layers=$("charBackdrop").children;
  var next=layers[1-bdLayerIdx],cur=layers[bdLayerIdx];
  next.style.background=theme.bg;
  next.innerHTML=theme.art+bdParticlesHtml(theme)+'<div class="bdShadow"></div>';
  void next.offsetWidth;
  next.classList.add("show");cur.classList.remove("show");
  bdLayerIdx=1-bdLayerIdx;
}
/* 選角時隱藏世界（地圖/怪物/景物/天空），只留角色與燈光；
   記錄每個物件原本的 visible，離開選角時原樣還原。
   選角期間新生成的特效物件由主迴圈每幀補隱藏。 */
function hideWorldForSelect(){
  if(bdWorldHidden)return;
  bdWorldHidden=[];
  scene.children.forEach(function(o){
    if(o===hero.group||o.isLight)return;
    bdWorldHidden.push([o,o.visible]);o.visible=false;
  });
  $("charBackdrop").classList.add("on");
}
function restoreWorldAfterSelect(){
  if(!bdWorldHidden)return;
  bdWorldHidden.forEach(function(pair){pair[0].visible=pair[1];});
  bdWorldHidden=null;bdThemeId=null;
  $("charBackdrop").classList.remove("on");
}
function updateCharBackdrop(dt){
  if(!bdWorldHidden)return;
  scene.children.forEach(function(o){
    if(o===hero.group||o.isLight||!o.visible)return;
    var known=false;
    for(var i=0;i<bdWorldHidden.length;i++)if(bdWorldHidden[i][0]===o){known=true;break;}
    if(!known)bdWorldHidden.push([o,o.visible]);
    o.visible=false;
  });
  /* 主題光照：角色在每種背景下都清晰明亮，切換時平滑過渡 */
  if(bdTheme){
    var k=1-Math.exp(-dt*3.5);
    sun.color.lerp(_bdCol.setHex(bdTheme.sun),k);
    sun.intensity=lerp(sun.intensity,bdTheme.sunI,k);
    hemiLight.color.lerp(_bdCol.setHex(bdTheme.hemiSky),k);
    hemiLight.groundColor.lerp(_bdCol.setHex(bdTheme.hemiGnd),k);
    hemiLight.intensity=lerp(hemiLight.intensity,bdTheme.hemiI,k);
    renderer.toneMappingExposure=lerp(renderer.toneMappingExposure,bdTheme.expo,k);
  }
}
var _bdCol=new THREE.Color();
function switchCharacterTo(idx){
  selectIdx=(idx+CHARACTERS.length)%CHARACTERS.length;
  previewYaw=0;previewIdle=0;   /* 每位角色都從正面開始 */
  renderCharSelect();
  audio();SFX.equip();
}
function openCharacterSelect(mode){
  exitMouseLock();
  buildCharRail();bindCharacterSelect();
  selectMode=mode||"new";
  selectOriginal={charId:G.charId,nickname:G.nickname,
    hpRatio:G.maxHp>0?clamp(G.hp/G.maxHp,0,1):1};
  selectIdx=0;
  CHARACTERS.forEach(function(def,i){if(def.id===G.charId)selectIdx=i;});
  selectOpen=true;nicknameOpen=false;previewYaw=0;previewDrag=null;previewIdle=0;
  keys={};
  hideWorldForSelect();   /* 背景換主題場景，不顯示遊戲地圖 */
  $("card").style.display="none";
  $("nickOverlay").classList.remove("open");
  $("charSelect").classList.add("open");
  renderCharSelect();
}
function closeCharacterSelect(restore){
  if(restore&&selectOriginal){
    G.nickname=selectOriginal.nickname;
    applyCharacter(selectOriginal.charId,true);
    G.hp=clamp(Math.round(G.maxHp*selectOriginal.hpRatio),0,G.maxHp);
    updateHUD();
  }
  selectOpen=false;nicknameOpen=false;previewDrag=null;
  restoreWorldAfterSelect();
  $("charSelect").classList.remove("open");
  $("nickOverlay").classList.remove("open");
  if(!G.playing){
    $("card").style.display="flex";
    refreshCardButtons();
  }
  updateNameTag();
}
function openNickname(){
  exitMouseLock();
  syncFormLayout(true); /* 開啟時依實際 viewport 方向決定橫式面板／直式浮層 */
  var def=CHARACTERS[selectIdx];
  $("nickAvatar").textContent=def.icon;
  $("nickAvatar").style.background="linear-gradient(145deg,"+def.accent+","+def.accent2+")";
  $("nickCharName").textContent=def.name+"・"+charTitle(def);
  $("nickCharStory").textContent=def.desc.split("。")[0]+"。";
  var input=$("nickInput");
  input.value=selectMode==="change"?sanitizeNickname(G.nickname):pendingNickname;
  updateNickCount();
  nicknameOpen=true;keys={};
  $("nickOverlay").classList.add("open");
  setTimeout(function(){
    try{input.focus({preventScroll:true});input.select();}
    catch(e){input.focus();}
  },60);
}
function closeNickname(){
  nicknameOpen=false;
  var a=document.activeElement;
  if(a&&a.blur)a.blur();
  $("nickOverlay").classList.remove("open");
}
function updateNickCount(){
  var v=$("nickInput").value;
  if(v.length>8){v=v.slice(0,8);$("nickInput").value=v;}
  $("nickCount").textContent=v.length+" / 8";
}
function confirmNickname(){
  var def=CHARACTERS[selectIdx];
  var nick=sanitizeNickname($("nickInput").value);
  pendingNickname=nick==="冒險者"?"":nick;
  var mode=selectMode;
  closeNickname();
  selectOpen=false;
  restoreWorldAfterSelect();
  $("charSelect").classList.remove("open");
  if(mode==="restart"){
    clearSave();resetGame();          /* 確認後才真的清存檔重來 */
  }
  if(mode==="change"){
    applyCharacter(def.id,true);      /* 保留進度與血量比例 */
  }else{
    applyCharacter(def.id,false);
    G.hp=G.maxHp;G.stamina=100;
  }
  G.nickname=nick;
  updateCharacterLabels();
  saveArmed=true;saveGame();
  startGame();
  toast("歡迎，"+nick+"！夥伴是"+def.name+"・"+charTitle(def));
}
function bindCharacterSelect(){
  if(selectBound)return;
  selectBound=true;
  $("charPrev").addEventListener("click",function(){switchCharacterTo(selectIdx-1);});
  $("charNext").addEventListener("click",function(){switchCharacterTo(selectIdx+1);});
  $("charBack").addEventListener("click",function(){audio();SFX.equip();closeCharacterSelect(true);});
  $("charConfirm").addEventListener("click",function(){audio();SFX.equip();openNickname();});
  $("charRail").addEventListener("click",function(e){
    var btn=e.target.closest?e.target.closest(".charChoice"):null;
    if(btn)switchCharacterTo(parseInt(btn.dataset.idx,10)||0);
  });
  $("charRail").addEventListener("wheel",function(e){
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
      e.preventDefault();$("charRail").scrollLeft+=e.deltaY;
    }
  },{passive:false});
  /* 拖曳預覽區旋轉角色（按鈕／資訊卡／底部列表不觸發） */
  var overlay=$("charSelect");
  overlay.addEventListener("pointerdown",function(e){
    if(e.target.closest&&e.target.closest("button,#charInfo,#charRailWrap"))return;
    previewDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
    try{overlay.setPointerCapture(e.pointerId);}catch(err){}
  });
  overlay.addEventListener("pointermove",function(e){
    if(!previewDrag||e.pointerId!==previewDrag.id)return;
    var d=stageDelta(e.clientX-previewDrag.x,e.clientY-previewDrag.y);
    previewYaw+=d.x*0.012;
    previewDrag.x=e.clientX;previewDrag.y=e.clientY;
  });
  function endDrag(e){
    if(previewDrag&&e.pointerId===previewDrag.id){previewDrag=null;previewIdle=0;}
  }
  overlay.addEventListener("pointerup",endDrag);
  overlay.addEventListener("pointercancel",endDrag);
  $("nickInput").addEventListener("input",updateNickCount);
  $("nickBack").addEventListener("click",function(){audio();SFX.equip();closeNickname();});
  $("nickCard").addEventListener("submit",function(e){
    e.preventDefault();audio();confirmNickname();
  });
  $("nickOverlay").addEventListener("pointerdown",function(e){
    e.stopPropagation();
    if(e.target===$("nickOverlay"))closeNickname();
  });
}
function startButtonAction(){
  if(!warmDone)return;
  audio();
  if(readSave())startGame();          /* 繼續冒險：存檔角色＋暱稱直接進 */
  else openCharacterSelect("new");    /* 開始冒險：先選角 */
}

