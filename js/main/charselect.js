/* 《蒼嵐物語》js/main/charselect.js — 選角/暱稱流程（由 js/main.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 選角＋暱稱合併流程（2026-12-24 定案） =================
   開始冒險（無存檔）／重新開始 → 選角畫面（右側資訊面板下方
   直接輸入暱稱、頭上即時預覽）→「進入世界」一顆按鈕進遊戲，
   不再跳暱稱浮層。繼續冒險直接用存檔角色與暱稱；「更換角色」
   同理合併流程、不重置進度。選角預覽即時套用外觀與被動，
   取消會還原原角色；確認前不寫存檔。 */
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
  if($("status"))$("status").setAttribute("aria-label",nick+"（"+def.name+"）生命狀態");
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
  if(G.over||(!G.playing&&!selectOpen)){tag.style.display="none";return;}
  var _cd=charById(G.charId);var lift=_cd.nameLift||(2.34*(_cd.scale||1));
  _v.set(G.px,G.py+lift,G.pz).project(camera);
  if(_v.z>1||_v.x<-1.05||_v.x>1.05||_v.y<-1.05||_v.y>1.05){tag.style.display="none";return;}
  /* 選角時即時預覽輸入中的暱稱（留空顯示冒險者） */
  tag.textContent=selectOpen
    ?sanitizeNickname($("charNickInput")?$("charNickInput").value:"")
    :sanitizeNickname(G.nickname);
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
    btn.setAttribute("aria-label",def.name);
    btn.style.setProperty("--choiceAccent",def.accent);
    btn.innerHTML='<span class="avatar" style="background:linear-gradient(145deg,'+
      def.accent+','+def.accent2+')">'+def.icon+'</span><b>'+def.name+
      '</b>';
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
   嵐音深藍星夜＋風、雪鈴冰藍粉雪花、
   森蘿翠綠竹林光斑、星曜紫金星空月亮。全屏漸層＋大剪影＋漂浮粒子，兩層交叉淡入；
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
    parts:[["pStar",48,5,13,["#ffffff","#fde68a","#ddd6fe"]],["pDot",30,2,4,["#ede9fe"]],["pStreak",3,80,150,null]]}
};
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
  document.body.classList.add("selecting");
  /* 暱稱預填存檔暱稱（更換角色）或上次輸入（新遊戲），留空=冒險者 */
  var nickIn=$("charNickInput");
  if(nickIn){
    nickIn.value=selectMode==="change"
      ?sanitizeNickname(G.nickname):pendingNickname;
    updateCharNickCount();
  }
  hideWorldForSelect();   /* 背景換主題場景，不顯示遊戲地圖 */
  $("card").style.display="none";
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
  document.body.classList.remove("selecting");
  restoreWorldAfterSelect();
  $("charSelect").classList.remove("open");
  if(!G.playing){
    $("card").style.display="flex";
    refreshCardButtons();
  }
  updateNameTag();
}
function updateCharNickCount(){
  var input=$("charNickInput");if(!input)return;
  if(input.value.length>8)input.value=input.value.slice(0,8);
  $("charNickCount").textContent=input.value.length+" / 8";
  updateNameTag(); /* 頭上即時預覽 */
}
/* 「進入世界」：選角＋暱稱一次確認，不再跳暱稱浮層 */
function confirmCharacterAndNickname(){
  var def=CHARACTERS[selectIdx];
  var nick=sanitizeNickname($("charNickInput").value);
  pendingNickname=nick==="冒險者"?"":nick;
  var mode=selectMode;
  var a=document.activeElement;
  if(a&&a.blur)a.blur();
  selectOpen=false;nicknameOpen=false;
  document.body.classList.remove("selecting");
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
  toast("歡迎，"+nick+"！夥伴是"+def.name);
}
function bindCharacterSelect(){
  if(selectBound)return;
  selectBound=true;
  $("charPrev").addEventListener("click",function(){switchCharacterTo(selectIdx-1);});
  $("charNext").addEventListener("click",function(){switchCharacterTo(selectIdx+1);});
  $("charBack").addEventListener("click",function(){audio();SFX.equip();closeCharacterSelect(true);});
  $("charConfirm").addEventListener("click",function(){audio();SFX.equip();confirmCharacterAndNickname();});
  $("charNickInput").addEventListener("input",updateCharNickCount);
  $("charNickInput").addEventListener("keydown",function(e){
    e.stopPropagation();
    if(e.key==="Enter"){e.preventDefault();audio();confirmCharacterAndNickname();}
  });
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
}
function startButtonAction(){
  if(!warmDone)return;
  audio();
  if(readSave())startGame();          /* 繼續冒險：存檔角色＋暱稱直接進 */
  else openCharacterSelect("new");    /* 開始冒險：先選角 */
}

