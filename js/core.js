/* 《蒼嵐物語》js/core.js — 基礎層：工具/共用池化、renderer/scene/camera、強制橫式、畫面品質與難度邏輯。
   依賴：config/data/bus/THREE。對外：$/clamp/lerp/rand、scene/camera/renderer、applyQuality/setDifficulty、Ease/makePool。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
"use strict";
/* 錯誤條：fixed overlay、不推擠版面、可點按關閉、6 秒自動消失，
   不要常駐擋畫面（曾因 openBoard 載入順序錯誤整條紅字擋住 HUD） */
var __errTimer=null;
/* 最近一次錯誤紀錄：意見回饋送出時自動附上（版本/時間/畫面），
   朋友說壞了不用來回問。只存這一筆、獨立 key，不碰遊戲存檔。 */
function recordLastError(msg){
  try{
    var screen="首頁";
    if(typeof G!=="undefined"&&G&&G.playing){
      screen="遊戲中";
      try{ if(typeof zoneById==="function"&&G.zoneId)screen+="・"+zoneById(G.zoneId).name; }catch(_){}
    }
    var rec={msg:String(msg||"").slice(0,300),
      time:new Date().toISOString(),
      version:window.BUILD_VERSION||"",
      screen:screen};
    window.__lastError=rec;
    try{localStorage.setItem("canglan-last-error",JSON.stringify(rec));}catch(_){}
  }catch(_){}
}
window.addEventListener("error",function(e){
  var msg=e.message||(e.error&&e.error.message)||"";
  /* 「Script error.」是 WebKit 對跨來源/注入腳本錯誤的遮罩訊息，
     無 filename/lineno、玩家無從處理（iPhone Safari 分享時實測跳出），
     只記 console 不顯示紅條；同源真正錯誤有訊息與位置，照常顯示 */
  if(!msg||/^Script error\.?$/.test(msg)){
    if(window.console)console.warn("[masked script error]",msg,e.filename||"",e.lineno||0);
    if(msg)recordLastError(msg);
    return;
  }
  recordLastError(msg+((e.filename)?"（"+String(e.filename).split("/").pop()+":"+(e.lineno||0)+"）":""));
  var d=document.getElementById("err");if(!d)return;
  d.style.display="block";
  d.textContent="發生錯誤："+msg+"（點此關閉）";
  if(__errTimer)clearTimeout(__errTimer);
  __errTimer=setTimeout(function(){d.style.display="none";},6000);
});
/* 未處理 promise rejection（iOS 上 audio resume 等）只記 console，
   不跳紅條嚇玩家；各呼叫處仍應自行 catch */
window.addEventListener("unhandledrejection",function(e){
  if(window.console)console.warn("[unhandledrejection]",e.reason);
  var r=e.reason;
  recordLastError("promise: "+((r&&r.message)||String(r||"")));
});
document.addEventListener("DOMContentLoaded",function(){
  var d=document.getElementById("err");
  if(d)d.addEventListener("pointerdown",function(ev){ev.stopPropagation();d.style.display="none";});
});
/* ===== 禁止瀏覽器縮放（iOS Safari）=====
   iOS Safari 忽略 user-scalable=no；雙指操作（搖桿＋攻擊）會觸發
   捏合縮放、連點會觸發雙擊縮放，舞台被放大裁切只剩一角。
   gesturestart 是 iOS 專屬手勢事件，preventDefault 可擋捏合；
   多指 touchmove 同步擋下；CSS touch-action:none 見 style.css。 */
["gesturestart","gesturechange","gestureend"].forEach(function(t){
  document.addEventListener(t,function(e){e.preventDefault();},{passive:false});
});
document.addEventListener("touchmove",function(e){
  if(e.touches&&e.touches.length>1)e.preventDefault();
},{passive:false});
document.addEventListener("dblclick",function(e){e.preventDefault();},{passive:false});
/* ================= 基礎 ================= */
var $=function(id){return document.getElementById(id)};
var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
var lerp=function(a,b,t){return a+(b-a)*t};
var rand=function(a,b){return a+Math.random()*(b-a)};
var randi=function(a,b){return Math.floor(rand(a,b+1))};
var TAU=Math.PI*2;
function angLerp(a,b,t){var d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*t}
/* 共用緩動（fx/combat/ui 共用，勿各檔重寫） */
var Ease={
  outCubic:function(f){return 1-Math.pow(1-f,3);},
  outQuart:function(f){return 1-Math.pow(1-f,4);},
  inOut:function(f){return f<0.5?2*f*f:1-Math.pow(-2*f+2,2)/2;},
  smooth:function(a,b,x){var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
};
/* 共用物件池工廠：make=建立、reset=重用前重置；上限防無限成長 */
function makePool(cap,make,reset){
  var free=[];
  return {
    get:function(){var o=free.pop()||make();if(reset)reset(o);return o;},
    put:function(o){if(free.length<cap)free.push(o);},
    size:function(){return free.length;}
  };
}
var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ===== 強制橫式 =====
   iOS App 容器可能不跟著手機旋轉，viewport 永遠是直式。
   解法：把整個舞台旋轉 90 度並交換寬高，手機橫放後畫面正好是橫屏。 */
var viewW=innerWidth,viewH=innerHeight;
/* 遊戲永遠固定橫式：桌機寬螢幕本來就是橫式、不旋轉；
   只有手機直式容器才把舞台旋轉 90 度強制橫式。 */
var forcedLand=false;
/* ===== 全螢幕（2026-12-24 使用者要求：手機不要看到網頁列）=====
   Android/桌機：requestFullscreen 必須在使用者手勢內呼叫
   （進入世界按鈕、設定全螢幕按鈕），成功後再鎖橫屏
   （orientation.lock 在 Android Chrome 需先全螢幕）。
   iOS Safari 不支援元素全螢幕 API：靜默略過、不報錯，
   改靠 manifest/apple-mobile-web-app-capable 加入主畫面後
   全螢幕開啟。已是全螢幕/主畫面模式就不重複請求。 */
function isFullscreen(){
  return !!(document.fullscreenElement||document.webkitFullscreenElement);
}
function isStandalone(){
  return isFullscreen()||
    (window.matchMedia&&window.matchMedia("(display-mode: fullscreen)").matches)||
    (window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||
    navigator.standalone===true;
}
function lockLandscape(){
  try{
    if(screen.orientation&&screen.orientation.lock){
      var p=screen.orientation.lock("landscape");
      if(p&&p.catch)p.catch(function(){});
    }
  }catch(e){}
}
function tryFullscreen(){
  if(isStandalone()){lockLandscape();return;}
  var el=document.documentElement;
  var req=el.requestFullscreen||el.webkitRequestFullscreen;
  if(!req)return; /* iOS Safari：無此 API，靠加入主畫面 */
  try{
    var p=req.call(el);
    if(p&&p.then)p.then(lockLandscape).catch(function(){});
    else lockLandscape();
  }catch(e){}
}
function toggleFullscreen(){
  if(isFullscreen()){
    var exit=document.exitFullscreen||document.webkitExitFullscreen;
    if(exit){try{var p=exit.call(document);if(p&&p.catch)p.catch(function(){});}catch(e){}}
  }else tryFullscreen();
}
function refreshFullscreenBtn(){
  var btn=$("fullscreenBtn");if(!btn)return;
  btn.textContent=isFullscreen()?"離開全螢幕":"進入全螢幕";
}
document.addEventListener("fullscreenchange",function(){
  refreshFullscreenBtn();applyLayout();
});
document.addEventListener("webkitfullscreenchange",function(){
  refreshFullscreenBtn();applyLayout();
});
function applyLayout(){
  var vw=innerWidth,vh=innerHeight;
  var coarse=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches;
  forcedLand=(vh>vw&&(coarse||vw<=920));
  var stage=$("stage");
  /* 若瀏覽器仍被縮放（visualViewport.scale>1）：舞台改以可見區
     尺寸與中心定位，讓畫面填滿可見範圍而非放大裁切只剩一角；
     正常情況回到 50%/50% 置中。鍵盤彈出 scale=1 不受影響。 */
  var vv=window.visualViewport;
  /* 舞台必須填滿 layout viewport（innerWidth/innerHeight＝100dvh），
     不能用 visualViewport 尺寸：iOS Safari 橫式時 vv.height 不含
     工具列區（約只有螢幕高 82%），拿它定舞台高會在底部露出一條
     body 深色黑條（2026-12-24 實機截圖）。鍵盤彈出只縮 vv、
     inner 不變，舞台維持全屏不縮，表單浮層自行避讓鍵盤。
     只有真的被捏合縮放（scale>1）才改以 vv 可見區定位填滿，
     避免畫面放大裁切只剩一角。 */
  if(vv&&vv.scale>1.01){
    vw=Math.round(vv.width);vh=Math.round(vv.height);
    forcedLand=(vh>vw&&(coarse||vw<=920));
    stage.style.left=(vv.offsetLeft+vv.width/2)+"px";
    stage.style.top=(vv.offsetTop+vv.height/2)+"px";
  }else{
    stage.style.left="50%";stage.style.top="50%";
  }
  /* +2px overscan：旋轉/次像素取整不露髮絲邊 */
  if(forcedLand){
    viewW=vh;viewH=vw;
    stage.style.width=(vh+2)+"px";stage.style.height=(vw+2)+"px";
    stage.style.transform="translate(-50%,-50%) rotate(90deg)";
  }else{
    viewW=vw;viewH=vh;
    stage.style.width=(vw+2)+"px";stage.style.height=(vh+2)+"px";
    stage.style.transform="translate(-50%,-50%)";
  }
  document.body.classList.toggle("forced-land",forcedLand);
  document.body.classList.toggle("eff-land",viewW>viewH);
  if(window.__renderer){
    window.__renderer.setSize(viewW,viewH);
    if(typeof camera!=="undefined"&&camera){
      camera.aspect=viewW/viewH;camera.fov=baseFov();camera.updateProjectionMatrix();
    }
  }
}
/* 把螢幕座標增量換算成舞台座標增量（搖桿、拖曳視角共用） */
function stageDelta(dx,dy){
  if(!forcedLand)return {x:dx,y:dy};
  return {x:dy,y:-dx}; /* 舞台固定順時針旋轉 90 度 */
}
/* alpha:true 讓選角主題背景（畫布下方的 DOM 層）透出來；
   平時天空穹頂覆蓋整個畫面，遊戲畫面不受影響 */
var renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setClearColor(0x000000,0);
window.__renderer=renderer;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
applyLayout();
renderer.setSize(viewW,viewH);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap; /* 柔和長影，像線上遊戲的黃昏光 */
renderer.shadowMap.autoUpdate=false; /* 陰影由主迴圈節流更新，不必每幀重繪整遍場景 */
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.14;
$("game").appendChild(renderer.domElement);

var scene=new THREE.Scene();
/* 區域氛圍霧：顏色與距離依所在區域平滑過渡（見 updateAtmosphere） */
scene.fog=new THREE.Fog(0xd8ecc8,70,340);
function baseFov(){
  var a=viewW/Math.max(1,viewH);
  return a>=1.7?66:(a>=1.15?68:74);   /* 寬視角：看得到遠方地平線，不壓迫 */
}
/* near 拉到 0.5、far 收緊：遠山在 300–600 外，舊的 0.1/1100 深度精度
   不足，重疊山面會 z-fighting 閃爍；0.5/920 精度提升約六倍 */
var camera=new THREE.PerspectiveCamera(baseFov(),viewW/viewH,0.5,920);

/* 天空穹頂 shader：天頂→地平線漸層＋太陽光暈，顏色依區域氛圍即時混合
   （雪原紫藍黃昏、原野清晨金綠、火山暗紅…），遠山與霧同色系才有景深 */
var skyUniforms={
  topColor:{value:new THREE.Color(0x4a9be0)},
  horizonColor:{value:new THREE.Color(0xf7e3b0)},
  sunColor:{value:new THREE.Color(0xffe3ae)},
  sunDir:{value:new THREE.Vector3(0.72,0.52,0.32).normalize()},
  moonDir:{value:new THREE.Vector3(-0.55,0.62,-0.4).normalize()},
  nightF:{value:0}
};
(function(){
  var skyMat=new THREE.ShaderMaterial({
    uniforms:skyUniforms,side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,
    vertexShader:"varying vec3 vDir;void main(){vDir=normalize(position);"+
      "vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;}",
    fragmentShader:"uniform vec3 topColor;uniform vec3 horizonColor;"+
      "uniform vec3 sunColor;uniform vec3 sunDir;uniform vec3 moonDir;"+
      "uniform float nightF;varying vec3 vDir;"+
      "float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}"+
      "void main(){vec3 d=normalize(vDir);float h=clamp(d.y,-0.08,1.0);"+
      "vec3 col=mix(horizonColor,topColor,pow(max(h,0.0),0.5));"+
      "col=mix(col,horizonColor*1.06,pow(1.0-max(h,0.0),6.0)*0.55);"+
      "float s=max(dot(d,normalize(sunDir)),0.0);"+
      "col+=sunColor*(pow(s,240.0)*1.2+pow(s,20.0)*0.36+pow(s,3.0)*0.14)*(1.0-nightF*0.85);"+
      "float m=max(dot(d,normalize(moonDir)),0.0);"+
      "col+=vec3(0.82,0.88,1.0)*(smoothstep(0.9993,0.9997,m)*1.15+pow(m,90.0)*0.30+pow(m,7.0)*0.10)*nightF;"+
      "vec3 cell=floor(d*160.0);float star=step(0.9975,hash(cell));"+
      "float tw=0.65+0.35*sin(hash(cell+7.0)*40.0);"+
      "col+=vec3(1.0,0.98,0.92)*star*tw*nightF*smoothstep(0.04,0.35,d.y)*0.9;"+
      "gl_FragColor=vec4(col,1.0);}"
  });
  var sky=new THREE.Mesh(new THREE.SphereGeometry(860,32,18),skyMat);
  sky.renderOrder=-10;sky.frustumCulled=false;
  scene.add(sky);
  window.__sky=sky;   /* 每幀跟隨鏡頭，天空永遠在 far 平面內 */
})();

/* 暖色低角度太陽 → 長而柔和的影子；半球光給天空/地面反光 */
var sun=new THREE.DirectionalLight(0xffe3ae,1.7);
sun.position.set(78,58,34);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-56;sun.shadow.camera.right=56;
sun.shadow.camera.top=56;sun.shadow.camera.bottom=-56;
sun.shadow.camera.near=10;sun.shadow.camera.far=340;
sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.55;
scene.add(sun);scene.add(sun.target);
var hemiLight=new THREE.HemisphereLight(0xbfe3ff,0x6fae56,0.92);
scene.add(hemiLight);
/* 不另加 AmbientLight：半球光已涵蓋，少一盞燈少一份 shader 成本 */

/* ===== 畫面品質（自動調節）=====
   卡頓主因：手機全解析度渲染＋2048 陰影每幀重繪＋特效物件只生不回收。
   自動模式量測幀時：掉幀就降解析度／陰影，順暢再慢慢升回，不用玩家操心。 */
/* 桌機畫質優先：預設最精緻（高解析陰影＋植被/粒子全密度），
   自動模式只在嚴重掉幀時才降級（門檻見主迴圈），手機仍能開能玩 */
/* 起始檔位：桌機 GPU 全開；軟體渲染（無 GPU 環境）與手機小螢幕從較低檔起步，
   之後由自動調節依實際幀時升降——不為手機犧牲桌機效果 */
function initialQualityTier(){
  try{
    var gl=renderer.getContext();
    var ext=gl.getExtension("WEBGL_debug_renderer_info");
    var name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):"";
    name+=" "+String(gl.getParameter(gl.RENDERER)||"");
    if(/swiftshader|software|llvmpipe/i.test(name)){
      window.__softwareGL=true;
      renderer.shadowMap.enabled=false; /* 無 GPU 環境關陰影保載入；真桌機不受影響 */
      return 4;
    }
  }catch(e){}
  var coarse=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches;
  if(coarse&&Math.min(viewW,viewH)<560)return 2;
  return 0;
}
var qualityMode="auto",qualityTier=0,shadowHalf=false,qualityToastShown=false;
function applyQuality(tier){
  qualityTier=clamp(tier,0,QUALITY_TIERS.length-1);
  var q=QUALITY_TIERS[qualityTier];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q.pr));
  shadowHalf=q.half;
  if(sun.shadow.mapSize.x!==q.shadow){
    sun.shadow.mapSize.set(q.shadow,q.shadow);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}
  }
  renderer.shadowMap.needsUpdate=true;
  /* 植被/環境粒子密度跟著檔位走（模組就緒後才存在） */
  if(window.__densityMeshes)window.__densityMeshes.forEach(function(m){
    m.count=Math.max(1,Math.floor(m.userData.fullCount*q.veg));
  });
  if(typeof setVegDensity==="function")setVegDensity(q.veg);
  if(typeof setFxDensity==="function")setFxDensity(q.fx);
  /* 霧感模糊跟檔位走：弱裝置變淡保幀率，桌機精緻檔維持 14px */
  if(document.documentElement&&document.documentElement.style)
    document.documentElement.style.setProperty("--u-blur",(q.blur||14)+"px");
}
/* ===== 效能儀表（開發用，預設隱藏）=====
   設定「效能儀表」或 F9 開關，玩家平常看不到。顯示 FPS/幀時/
   畫質檔位/霧感 blur/繪製次數與場景標籤（村莊/Boss/霧感介面），
   量測後再調參數，不憑感覺。 */
var perfMeterOn=false,perfEl=null,perfAcc=0,perfN=0,perfWorst=0,perfShowT=0;
function setPerfMeter(on){
  perfMeterOn=!!on;
  if(perfMeterOn&&!perfEl&&typeof document!=="undefined"){
    perfEl=document.createElement("div");perfEl.id="perfMeter";
    perfEl.style.cssText="position:absolute;left:calc(10px + var(--sa-left,0px));top:calc(64px + var(--sa-top,0px));"+
      "z-index:90;pointer-events:none;background:rgba(8,18,22,.72);color:#d9f2e2;"+
      "font:12px/1.55 ui-monospace,Menlo,monospace;padding:7px 10px;border-radius:8px;"+
      "white-space:pre;text-shadow:0 1px 3px rgba(0,0,0,.7)";
    (document.getElementById("stage")||document.body).appendChild(perfEl);
  }
  if(perfEl)perfEl.style.display=perfMeterOn?"block":"none";
  var bar=(typeof document!=="undefined")&&document.getElementById("perfBar");
  if(bar)Array.prototype.forEach.call(bar.children,function(b){
    b.classList.toggle("on",b.getAttribute("data-perf")===(perfMeterOn?"1":"0"));});
  perfAcc=0;perfN=0;perfWorst=0;perfShowT=0;
}
function perfSceneLabel(menuOpen){
  if(menuOpen)return "霧感介面";
  if(typeof G==="undefined"||!G.playing)return "首頁";
  if(typeof enemies!=="undefined"&&enemies.some(function(e){
    return e.boss&&!e.dead&&Math.hypot(e.x-G.px,e.z-G.pz)<46;}))return "Boss戰";
  if(Math.hypot(G.px-26,G.pz-21)<32)return "風鈴村";
  return "野外";
}
function perfTick(dtRaw,menuOpen){
  if(!perfMeterOn||!perfEl||!(dtRaw>0)||dtRaw>0.5)return;
  perfAcc+=dtRaw*1000;perfN++;perfWorst=Math.max(perfWorst,dtRaw*1000);
  perfShowT+=dtRaw;
  if(perfShowT<0.5)return;
  var avg=perfN?perfAcc/perfN:0,q=QUALITY_TIERS[qualityTier]||{};
  var info=(typeof renderer!=="undefined"&&renderer.info)?renderer.info.render:{};
  perfEl.textContent="FPS "+(avg?Math.round(1000/avg):0)+"  幀時 "+avg.toFixed(1)+"ms"+
    "  最慢 "+perfWorst.toFixed(1)+"ms\n"+
    "場景 "+perfSceneLabel(menuOpen)+"  畫質檔 "+qualityTier+"（"+qualityMode+"）"+
    "  霧感 blur "+(q.blur||14)+"px\n"+
    "繪製 "+(info.calls||0)+" 次  三角 "+Math.round((info.triangles||0)/1000)+"k"+
    "  像素比 "+(typeof renderer!=="undefined"?renderer.getPixelRatio().toFixed(2):"-");
  perfAcc=0;perfN=0;perfWorst=0;perfShowT=0;
}
function setQualityMode(mode){
  qualityMode=mode;
  var ids={auto:"qAuto",smooth:"qSmooth",fine:"qFine"};
  Object.keys(ids).forEach(function(k){var el=$(ids[k]);if(el)el.classList.toggle("on",k===mode);});
  applyQuality(mode==="fine"?0:(mode==="smooth"?3:initialQualityTier()));
}
applyQuality(initialQualityTier());

/* ===== 怪物強度五段：簡單／普通／困難／噩夢／地獄，預設困難 =====
   原本的怪物數值視為「簡單」基準，往上逐段提高血量與攻擊
   （攻擊倍率略低於血量，避免被秒殺），小怪／精英／Boss 與
   Boss 絕招傷害都吃同一倍率；金幣／經驗／星石／材料掉落
   同步提高，高難度有回報。切換即時生效：已生成的怪物血量
   上限與目前血量同比例調整（血條百分比不變），攻擊與飛行中
   的怪物投射物同步縮放；之後重生的怪物直接用新倍率生成。 */
var diffIdx=2;
function diff(){return DIFFS[diffIdx];}
function refreshDiffUI(){
  var btns=$("diffBar").children;
  for(var i=0;i<btns.length;i++)btns[i].classList.toggle("on",i===diffIdx);
}
function setDifficulty(idx,quiet){
  idx=clamp(idx,0,DIFFS.length-1);
  var old=diff();diffIdx=idx;var d=diff();
  var hpRatio=d.hp/old.hp,atkRatio=d.atk/old.atk;
  if(hpRatio!==1||atkRatio!==1){
    enemies.forEach(function(e){
      if(e.dead)return;
      e.maxHp*=hpRatio;e.hp*=hpRatio;e.atk*=atkRatio;
      e.bar.draw(clamp(e.hp/e.maxHp,0,1),e.elite);
    });
    projectiles.forEach(function(pr){pr.atk*=atkRatio;});
  }
  refreshDiffUI();
  if(!quiet){
    SFX.equip();
    toast("怪物強度："+d.name);
    saveGame();
  }
}
