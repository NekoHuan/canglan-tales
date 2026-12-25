/* 《蒼嵐物語》js/ui/map.js — 全屏地圖/傳送、滑鼠鎖定、靠近提示 snackbar。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
/* ===== 地圖與傳送門（比照原神：點錨點→圖示旁小彈窗→傳送，點地圖其他處關閉） ===== */
var mapSelZone=null;
/* 世界暫停判定：任一全屏介面或 NPC 對話開啟，主迴圈只渲染不推進世界 */
function anyMenuOpen(){return G.shopOpen||G.forgeOpen||G.settingsOpen||G.growOpen||G.bagOpen||G.mapOpen||G.boardOpen||
  (typeof npcDialogNpc!=="undefined"&&!!npcDialogNpc);}
/* ===== 桌機滑鼠鎖定視角（Pointer Lock，類原神）=====
   遊戲中點畫面鎖定滑鼠，移動滑鼠直接轉視角不用按住；
   開任何介面自動解除，關閉後不自動重鎖（瀏覽器限制），
   玩家再點畫面即可。Esc 由瀏覽器解除，拖曳轉視角保留。 */
var mouseLockEnabled=true,mouseLocked=false,mouseLockHintShown=false;
function lockUiOpen(){
  return anyMenuOpen()||!!npcDialogNpc||
    (typeof selectOpen!=="undefined"&&(selectOpen||nicknameOpen));
}
function exitMouseLock(){
  if(document.pointerLockElement&&document.exitPointerLock)
    document.exitPointerLock();
}
function tryMouseLock(){
  if(!mouseLockEnabled||!G.playing||G.over||lockUiOpen())return;
  if(document.pointerLockElement)return;
  var el=renderer.domElement;
  if(!el.requestPointerLock)return;
  try{
    var p=el.requestPointerLock({unadjustedMovement:true});
    if(p&&p.catch)p.catch(function(){
      try{var q=el.requestPointerLock();if(q&&q.catch)q.catch(function(){});}catch(e){}
    });
  }catch(e){
    try{var r=el.requestPointerLock();if(r&&r.catch)r.catch(function(){});}catch(e2){}
  }
}
document.addEventListener("pointerlockchange",function(){
  mouseLocked=!!document.pointerLockElement;
  if(mouseLocked&&lockUiOpen()){exitMouseLock();return;}
  if(mouseLocked&&!mouseLockHintShown){
    mouseLockHintShown=true;
    toast("🖱️ 滑鼠已鎖定");
  }
});
document.addEventListener("pointerlockerror",function(){mouseLocked=false;});
function refreshMouseLockUI(){
  var bar=$("mouseLockBar");if(!bar)return;
  Array.prototype.forEach.call(bar.children,function(b){
    var on=(b.getAttribute("data-lock")==="1")===mouseLockEnabled;
    b.classList.toggle("on",on);
  });
}
function mapProject(x,z,w,h){
  var scale=Math.min(w,h)/545;
  return [w/2+x*scale,h/2+z*scale,scale];
}
function drawMap(){
  var wrap=$("mapWrap"),cv=$("mapCanvas");
  var w=wrap.clientWidth,h=wrap.clientHeight;
  if(w<10||h<10)return;
  var dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  var g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);
  function P(x,z){var q=mapProject(x,z,w,h);return [q[0],q[1]];}
  var scale=mapProject(0,0,w,h)[2];
  var SERIF="'Noto Serif TC','Songti TC',serif";
  /* ---- 全屏地形底：海面青綠漸層＋島嶼地形色，無羊皮紙框 ---- */
  var grad=g.createRadialGradient(w/2,h/2,Math.min(w,h)*0.15,w/2,h/2,Math.max(w,h)*0.78);
  grad.addColorStop(0,"#b9d6c2");grad.addColorStop(0.62,"#93bfae");grad.addColorStop(1,"#5f8f8c");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(var si=0;si<420;si++){
    var sx=hashRand(si*3.7)*w,sy=hashRand(si*7.9+1)*h;
    g.fillStyle="rgba(255,255,255,"+(0.03+hashRand(si*5.1)*0.05)+")";
    g.beginPath();g.arc(sx,sy,0.6+hashRand(si*9.3)*1.7,0,TAU);g.fill();
  }
  /* 不規則島嶼輪廓（諧波擾動的平滑閉合曲線，不是正圓） */
  function blobPath(cx,cy,r,seed,irr){
    var pts=[],n=42;
    for(var i=0;i<n;i++){
      var a=i/n*TAU;
      var rr=r*(1+irr*Math.sin(a*3+seed)+irr*0.6*Math.sin(a*5+seed*2.1)
                +irr*0.35*Math.sin(a*8+seed*4.3));
      pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);
    }
    g.beginPath();
    var mx=(pts[n-1][0]+pts[0][0])/2,my=(pts[n-1][1]+pts[0][1])/2;
    g.moveTo(mx,my);
    for(var j=0;j<n;j++){
      var p0=pts[j],p1=pts[(j+1)%n];
      g.quadraticCurveTo(p0[0],p0[1],(p0[0]+p1[0])/2,(p0[1]+p1[1])/2);
    }
    g.closePath();
  }
  var c0=P(0,0);
  /* 海面淡淡波紋（島外） */
  g.strokeStyle="rgba(240,252,248,.4)";g.lineWidth=1.2;
  for(var wi=0;wi<26;wi++){
    var wa=hashRand(wi*4.9)*TAU,wd=(272+hashRand(wi*6.3)*46)*scale;
    var wx=c0[0]+Math.cos(wa)*wd,wy=c0[1]+Math.sin(wa)*wd;
    g.beginPath();g.arc(wx,wy,7+hashRand(wi*8.1)*8,Math.PI*1.08,Math.PI*1.72);g.stroke();
  }
  blobPath(c0[0],c0[1],CFG.world.radius*scale,1.2,0.045);
  g.fillStyle="#e7e3bc";g.fill();
  g.save();
  blobPath(c0[0],c0[1],CFG.world.radius*scale,1.2,0.045);
  g.clip();
  /* ---- 區域地形色塊：多個羽化色斑疊出自然邊界，不畫圓框 ---- */
  var ZONE_TINT={plain:"150,190,95",forest:"82,138,82",lake:"138,196,158",
    snow:"224,233,247",volcano:"182,112,76",ruins:"203,179,131"};
  ZONES.forEach(function(zn,zi){
    var tint=ZONE_TINT[zn.id]||"180,170,120";
    for(var bi=0;bi<5;bi++){
      var ba=hashRand(zi*17+bi*3.3)*TAU,bd=(bi===0?0:zn.r*0.42*hashRand(zi*23+bi*5.7));
      var q=P(zn.x+Math.cos(ba)*bd,zn.z+Math.sin(ba)*bd);
      var br=zn.r*scale*(bi===0?0.92:0.55+hashRand(zi*29+bi*7.1)*0.3);
      var rg=g.createRadialGradient(q[0],q[1],br*0.08,q[0],q[1],br);
      rg.addColorStop(0,"rgba("+tint+",.78)");
      rg.addColorStop(0.68,"rgba("+tint+",.42)");
      rg.addColorStop(1,"rgba("+tint+",0)");
      g.fillStyle=rg;
      g.beginPath();g.arc(q[0],q[1],br,0,TAU);g.fill();
    }
  });
  /* 星湖：不規則湖形＋岸線 */
  var lp=P(LAKE.x,LAKE.z);
  blobPath(lp[0],lp[1],LAKE.r*scale,4.4,0.10);
  g.fillStyle="rgba(127,184,204,.92)";g.fill();
  g.strokeStyle="rgba(91,147,168,.85)";g.lineWidth=1.6;g.stroke();
  blobPath(lp[0]-3,lp[1]-3,LAKE.r*scale*0.62,4.4,0.10);
  g.fillStyle="rgba(190,226,240,.5)";g.fill();
  /* ---- 地形小圖示：松林／雪山／火山／遺跡石柱／環島山脈 ---- */
  function pine(x,y,sz,col){
    g.fillStyle=col;
    g.beginPath();g.moveTo(x,y-sz);g.lineTo(x-sz*0.55,y+sz*0.45);g.lineTo(x+sz*0.55,y+sz*0.45);
    g.closePath();g.fill();
    g.fillRect(x-sz*0.09,y+sz*0.45,sz*0.18,sz*0.34);
  }
  function peak(x,y,sz,col,snow){
    g.fillStyle=col;
    g.beginPath();g.moveTo(x,y-sz);g.lineTo(x-sz*0.85,y+sz*0.6);g.lineTo(x+sz*0.85,y+sz*0.6);
    g.closePath();g.fill();
    if(snow){
      g.fillStyle="rgba(255,253,246,.92)";
      g.beginPath();g.moveTo(x,y-sz);g.lineTo(x-sz*0.3,y-sz*0.28);g.lineTo(x-sz*0.08,y-sz*0.42);
      g.lineTo(x+sz*0.12,y-sz*0.3);g.lineTo(x+sz*0.3,y-sz*0.28);g.closePath();g.fill();
    }
  }
  var glyph=clamp(scale*8,5,10);
  for(var fi=0;fi<30;fi++){   /* 翠影森林松樹 */
    var fa=hashRand(fi*3.9)*TAU,fd=Math.sqrt(hashRand(fi*6.7))*68;
    var fq=P(-140+Math.cos(fa)*fd,-80+Math.sin(fa)*fd);
    pine(fq[0],fq[1],glyph*(0.75+hashRand(fi*9.1)*0.55),"rgba(46,96,58,.82)");
  }
  for(var ni=0;ni<11;ni++){   /* 霜雪高原雪峰 */
    var na=hashRand(ni*4.3+2)*TAU,nd=18+Math.sqrt(hashRand(ni*7.7))*58;
    var nq=P(30+Math.cos(na)*nd,-190+Math.sin(na)*nd*0.8);
    peak(nq[0],nq[1],glyph*(1.05+hashRand(ni*5.9)*0.7),"rgba(148,164,196,.85)",true);
  }
  for(var mi=0;mi<20;mi++){   /* 環島邊緣山脈 */
    var ma=mi/20*TAU+hashRand(mi*3.1)*0.16;
    var mq=P(Math.cos(ma)*232,Math.sin(ma)*232);
    peak(mq[0],mq[1],glyph*(1.15+hashRand(mi*6.1)*0.6),"rgba(150,124,88,.62)",hashRand(mi*8.3)>0.55);
  }
  var vq=P(182,112);          /* 熔火巨龍的火山錐 */
  peak(vq[0],vq[1],glyph*2.1,"rgba(128,74,52,.9)",false);
  g.fillStyle="#e86a2a";g.beginPath();g.arc(vq[0],vq[1]-glyph*1.72,glyph*0.34,0,TAU);g.fill();
  for(var ri=0;ri<7;ri++){    /* 古代遺跡石柱 */
    var ra=hashRand(ri*5.3+4)*TAU,rd=12+Math.sqrt(hashRand(ri*8.9))*46;
    var rq=P(135+Math.cos(ra)*rd,-110+Math.sin(ra)*rd*0.85);
    g.fillStyle="rgba(146,118,78,.88)";
    g.fillRect(rq[0]-glyph*0.22,rq[1]-glyph*0.75,glyph*0.44,glyph*1.35);
    g.fillRect(rq[0]-glyph*0.36,rq[1]-glyph*0.95,glyph*0.72,glyph*0.24);
  }
  /* ---- 放射道路：平滑細線 ---- */
  if(typeof ROAD_LINES!=="undefined"){
    g.lineCap="round";g.lineJoin="round";
    ROAD_LINES.forEach(function(line){
      var pts=line.map(function(pt){return P(pt[0],pt[1]);});
      [ [3.4,"rgba(255,250,232,.72)"],[1.6,"rgba(156,116,66,.88)"] ].forEach(function(st){
        g.strokeStyle=st[1];g.lineWidth=st[0];
        g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
        for(var i=1;i<pts.length-1;i++){
          var mx2=(pts[i][0]+pts[i+1][0])/2,my2=(pts[i][1]+pts[i+1][1])/2;
          g.quadraticCurveTo(pts[i][0],pts[i][1],mx2,my2);
        }
        g.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
        g.stroke();
      });
    });
  }
  g.restore();
  /* 島嶼岸線 */
  blobPath(c0[0],c0[1],CFG.world.radius*scale,1.2,0.045);
  g.strokeStyle="rgba(255,250,225,.75)";g.lineWidth=3;g.stroke();
  blobPath(c0[0],c0[1],(CFG.world.radius+7)*scale,1.2,0.045);
  g.strokeStyle="rgba(240,252,248,.35)";g.lineWidth=1.4;g.stroke();
  /* ---- 風鈴村城鎮安全區虛線圈＋房屋群/城門小圖示 ---- */
  var vp=P(26,20);
  g.fillStyle="rgba(46,125,107,.08)";
  g.beginPath();g.arc(vp[0],vp[1],CFG.world.villageR*scale,0,TAU);g.fill();
  g.strokeStyle="rgba(46,125,107,.85)";g.lineWidth=1.6;g.setLineDash([5,4]);
  g.beginPath();g.arc(vp[0],vp[1],CFG.world.villageR*scale,0,TAU);g.stroke();
  g.setLineDash([]);
  function house(x,y,sz,roof){
    g.fillStyle="#fff6e0";g.fillRect(x-sz*0.5,y-sz*0.12,sz,sz*0.72);
    g.strokeStyle="rgba(107,68,35,.8)";g.lineWidth=1;g.strokeRect(x-sz*0.5,y-sz*0.12,sz,sz*0.72);
    g.fillStyle=roof;
    g.beginPath();g.moveTo(x-sz*0.66,y-sz*0.12);g.lineTo(x,y-sz*0.78);g.lineTo(x+sz*0.66,y-sz*0.12);
    g.closePath();g.fill();
  }
  /* 城鎮房屋群（主街兩排＋廣場）＋南城門 */
  [[-8.5,16],[8.5,16],[-8.5,7],[8.5,7],[-8.5,-9],[8.5,-9],[-8.5,-18],[8.5,-18],
   [-6,-24.5],[6,-24.5],[-15.5,12],[15.5,12],[-15.5,-5],[15.5,-5]].forEach(function(off,hi){
    var hp=P(26+off[0],20+off[1]);
    house(hp[0],hp[1],8.5,["#b5502e","#2e7d7b","#c46a2e","#4a6b9e","#8a4a6e"][hi%5]);
  });
  var gtp=P(26,44);
  g.fillStyle="#8a5a2e";g.fillRect(gtp[0]-7,gtp[1]-3,14,6);
  g.strokeStyle="#fff8e7";g.lineWidth=1.4;g.strokeRect(gtp[0]-7,gtp[1]-3,14,6);
  g.fillStyle="#b5502e";
  g.beginPath();g.arc(gtp[0]-7,gtp[1],3.4,0,TAU);g.fill();
  g.beginPath();g.arc(gtp[0]+7,gtp[1],3.4,0,TAU);g.fill();
  /* ---- 區域名稱（每區只出現一次：小圖示＋襯線名） ---- */
  var LABEL_OFF={plain:[-46,-34],forest:[0,-40],lake:[6,-52],
    snow:[0,-14],volcano:[0,-46],ruins:[0,-42]};
  g.textAlign="center";
  ZONES.forEach(function(zn){
    var off=LABEL_OFF[zn.id]||[0,-36];
    var q=P(zn.x,zn.z);
    var lx=q[0]+off[0]*scale,ly=q[1]+off[1]*scale;
    var fs=clamp(scale*16,14,21);
    g.font=fs*0.78+"px sans-serif";
    g.fillText(zn.icon,lx,ly-fs*0.95);
    g.font="900 "+fs+"px "+SERIF;
    try{g.letterSpacing="3px";}catch(e){}
    g.lineWidth=4;g.strokeStyle="rgba(247,236,210,.92)";
    g.strokeText(zn.name,lx,ly);
    g.fillStyle="#43331c";g.fillText(zn.name,lx,ly);
    try{g.letterSpacing="0px";}catch(e){}
  });
  /* 風之神像：小徽章＋小字（與村莊標籤錯開） */
  var sp=P(0,-9);
  g.fillStyle="#0d9488";g.beginPath();g.arc(sp[0],sp[1],5.5,0,TAU);g.fill();
  g.strokeStyle="#fff8e7";g.lineWidth=1.6;g.stroke();
  g.fillStyle="#fff";
  g.fillRect(sp[0]-1.1,sp[1]-3.4,2.2,6.8);
  g.fillRect(sp[0]-3.4,sp[1]-1.1,6.8,2.2);
  g.font="700 11.5px "+SERIF;
  g.lineWidth=3.5;g.strokeStyle="rgba(247,236,210,.94)";
  g.strokeText("風之神像",sp[0]-4,sp[1]-11);
  g.fillStyle="#7c4a12";g.fillText("風之神像",sp[0]-4,sp[1]-11);
  g.font="900 12.5px "+SERIF;
  g.strokeText("風鈴村",vp[0]+2,vp[1]+CFG.world.villageR*scale+15);
  g.fillStyle="#6b4423";g.fillText("風鈴村",vp[0]+2,vp[1]+CFG.world.villageR*scale+15);
  /* 玩家箭頭＋暱稱 */
  var pp=P(G.px,G.pz);
  g.fillStyle="rgba(37,99,235,.18)";
  g.beginPath();g.arc(pp[0],pp[1],13,0,TAU);g.fill();
  g.save();g.translate(pp[0],pp[1]);
  g.rotate(Math.atan2(Math.sin(G.face),-Math.cos(G.face)));
  g.fillStyle="#2563eb";
  g.beginPath();g.moveTo(0,-10);g.lineTo(6.5,7.5);g.lineTo(0,3.8);g.lineTo(-6.5,7.5);g.closePath();g.fill();
  g.strokeStyle="#fff8e7";g.lineWidth=1.8;g.stroke();
  g.restore();
  g.font="900 11.5px "+SERIF;
  g.lineWidth=3.5;g.strokeStyle="rgba(247,236,210,.94)";
  g.strokeText(sanitizeNickname(G.nickname),pp[0],pp[1]-17);
  g.fillStyle="#7c4a12";g.fillText(sanitizeNickname(G.nickname),pp[0],pp[1]-17);
  /* 羅盤 */
  var nx=w-34,ny=36;
  g.strokeStyle="rgba(255,250,235,.8)";g.lineWidth=1.3;
  g.beginPath();g.arc(nx,ny,17,0,TAU);g.stroke();
  g.fillStyle="rgba(255,250,235,.95)";
  g.beginPath();g.moveTo(nx,ny-14);g.lineTo(nx+4.5,ny+3);g.lineTo(nx,ny);g.lineTo(nx-4.5,ny+3);
  g.closePath();g.fill();
  g.font="900 12px "+SERIF;g.fillText("N",nx,ny+29);
  /* 四周暗角融入介面底，無邊框 */
  var vg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*0.42,w/2,h/2,Math.max(w,h)*0.72);
  vg.addColorStop(0,"rgba(10,24,28,0)");vg.addColorStop(1,"rgba(10,24,28,.38)");
  g.fillStyle=vg;g.fillRect(0,0,w,h);
  /* 傳送門小徽章按鈕定位（選中才有細光環，見 CSS） */
  PORTALS.forEach(function(pt){
    var btn=$("mapPortal-"+pt.zoneId);if(!btn)return;
    var q=P(pt.x,pt.z);
    btn.style.left=q[0]+"px";btn.style.top=q[1]+"px";
    btn.classList.toggle("sel",mapSelZone===pt.zoneId);
  });
  positionMapPop(w,h);
}
/* 錨點旁小彈窗定位：預設在圖示右側，靠右緣改左側，上下夾在地圖內 */
function positionMapPop(w,h){
  var pop=$("mapPop");if(!pop||!mapSelZone)return;
  var wrap=$("mapWrap");
  if(w===undefined){w=wrap.clientWidth;h=wrap.clientHeight;}
  if(w<10||h<10)return;
  var pt=portalOf(mapSelZone),q=mapProject(pt.x,pt.z,w,h);
  var pw=pop.offsetWidth||176,ph=pop.offsetHeight||92,gap=26,pad=8;
  var flip=true; /* 原神式右側傳送面板：固定靠右垂直置中 */
  var left=Math.max(pad,w-pad-pw);
  var top=Math.max(pad,Math.min((h-ph)/2,h-pad-ph));
  pop.style.left=left+"px";pop.style.top=top+"px";
  pop.classList.toggle("flip",flip);
  /* 箭頭對準錨點高度（夾在彈窗邊緣內） */
  var ay=Math.max(14,Math.min(q[1]-top,ph-14));
  pop.style.setProperty("--pop-arrow-y",ay+"px");
}
function selectMapPortal(zoneId){
  if(mapSelZone===zoneId){deselectMapPortal();SFX.equip();return;}
  mapSelZone=zoneId;
  var zn=zoneById(zoneId);
  $("mapPopIcon").textContent=zn.icon;
  $("mapPopIcon").style.background=portalOf(zoneId).css+"33";
  $("mapPopName").textContent=zn.name+"傳送門";
  $("mapPop").classList.add("show");
  drawMap();
  SFX.equip();
}
function deselectMapPortal(){
  if(!mapSelZone)return;
  mapSelZone=null;
  $("mapPop").classList.remove("show");
  drawMap();
}
function openMap(){
  if(G.mapOpen)return;
  exitMouseLock();
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  if(!G.playing){toast("開始冒險後才能使用地圖傳送");return;}
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.forgeOpen)closeForge();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  if(G.boardOpen)closeBoard();
  G.mapOpen=true;
  mapSelZone=null;$("mapPop").classList.remove("show");
  if(typeof clearAllInput==="function")clearAllInput();
  $("map").classList.add("open");
  document.body.classList.add("map-open");
  drawMap();
  audio();SFX.equip();
}
function closeMap(){
  G.mapOpen=false;
  mapSelZone=null;$("mapPop").classList.remove("show");
  $("map").classList.remove("open");
  document.body.classList.remove("map-open");
  if(typeof resumeGameInput==="function")resumeGameInput();
  updateHUD();
}
function toggleMap(){if(G.mapOpen)closeMap();else openMap();}
function teleportTo(zoneId){
  var pt=portalOf(zoneId),zn=zoneById(zoneId);
  closeMap();
  G.px=pt.dx;G.pz=pt.dz;G.py=groundH(pt.dx,pt.dz);
  G.vy=0;G.vx=0;G.vz=0;G.dashT=0;G.gliding=false;hero.glider.visible=false;
  G.face=Math.PI;G.camYaw=G.face+Math.PI;
  G.invuln=Math.max(G.invuln,1.5);
  /* 安全圈：抵達時若有精英／Boss 在附近，先把牠們送回各自領地 */
  clearSafeArrival((pt.x+pt.dx)/2,(pt.z+pt.dz)/2);
  G.camLook=null;G.camDistSm=undefined;camera.position.set(G.px+Math.sin(G.camYaw)*G.camDist,G.py+4,
    G.pz+Math.cos(G.camYaw)*G.camDist);
  var isNew=!G.zonesVisited[zn.id];
  G.zoneId=zn.id;
  $("zoneName").textContent="📍 "+zn.icon+" "+zn.name;
  if(isNew){G.zonesVisited[zn.id]=true;if(zn.id!=="plain")questEvent("zone");}
  burst(new THREE.Vector3(G.px,G.py+1.4,G.pz),pt.color,56,3.4,0.9,0.4,4.5);
  ringFx(new THREE.Vector3(G.px,G.py,G.pz),pt.color,4.5,0.9,G.py+0.15);
  SFX.chest();SFX.pickup();
  showRegionBanner(zn);
  if(typeof boardEvent==="function")boardEvent("portal",{zone:zoneId});
  toast("🌀 "+zn.name);
  updateHUD();saveGame();
}
/* 靠近提示（snackbar）快捷鍵文字：觸控裝置顯示「點此…」，鍵盤顯示按鍵徽章 */
function snackHintHtml(key,touchText,keyText){
  var coarse=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches;
  return coarse?touchText:"<kbd>"+key+"</kbd>"+keyText;
}
/* 靠近傳送門提示＋門體動畫 */
var portalNearId=null;
function updatePortals(dt){
  var near=null,nd=1e9;
  (window.__portals||[]).forEach(function(p){
    p.ring.rotation.z+=dt*1.6;
    var pulse=0.5+Math.sin(G.time*2.8+p.x)*0.5;
    p.disc.material.uniforms.uOpacity.value=0.34+pulse*0.2;
    p.disc.material.uniforms.uTime.value=G.time;
    p.pillar.material.uniforms.uOpacity.value=0.24+pulse*0.16;
    p.pillar.material.uniforms.uTime.value=G.time;
    if(p.motes)p.motes.material.uniforms.uTime.value=G.time;
    p.gring.material.uniforms.uOpacity.value=0.55+pulse*0.35;
    p.crys.forEach(function(cry,i){
      cry.rotation.y+=dt*2.2;
      cry.position.y=5.05+Math.sin(G.time*2.4+i*2.1+p.x)*0.12;
    });
    var d=Math.hypot(G.px-p.x,G.pz-p.z);
    if(d<nd){nd=d;near=p;}
    if(G.playing&&d<42&&Math.random()<dt*7)
      burst(new THREE.Vector3(p.x+rand(-1.6,1.6),p.gy+rand(0.3,3.6),p.z+rand(-0.6,0.6)),
        p.color,1,0.35,1.0,0.3,2.2);
  });
  var prompt=$("portalPrompt");
  if(G.playing&&near&&nd<7.5&&!anyMenuOpen()){
    if(portalNearId!==near.zoneId){
      portalNearId=near.zoneId;
      var zn=zoneById(near.zoneId);
      $("portalPromptText").textContent="🌀 "+zn.name+"傳送門";
      $("portalPromptHint").innerHTML=snackHintHtml("M","點此開地圖傳送","開地圖傳送");
    }
    prompt.classList.add("show");
  }else{
    portalNearId=null;
    prompt.classList.remove("show");
  }
}
