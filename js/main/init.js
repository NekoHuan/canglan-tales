/* 《蒼嵐物語》js/main/init.js — 進場預熱/初始化（由 js/main.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 進場預熱（消除剛進遊戲的卡頓） =================
   診斷：卡頓來自首次建立資源的尖峰——數十種材質 shader 首次編譯、
   4096 陰影貼圖首次渲染、Canvas 貼圖首次上傳、25 塊草叢首次填充、
   特效粒子池首次建立，全擠在進場頭幾秒；跑一陣子建完就不卡了。
   解法：開始畫面期間把這些工作拆成小步、每幀用約 7ms 分批做完，
   進度條顯示在開始按鈕下方，完成才開放按鈕。 */
var warmQueue=[],warmIdx=0,warmDone=false,warmStartT=0,warmTimer=null;
function warmStep(label,run){warmQueue.push({label:label,run:run});}
function initWarmup(){
  warmStartT=performance.now();
  /* 不只靠 rAF：分頁節流時計時器也能推進預熱，且 7 秒必定放行 */
  warmTimer=setInterval(runWarmup,120);
  setTimeout(finishWarmup,4500);
  /* 無 GPU 的軟體渲染環境編譯全部 shader 會反而更卡：只做輕量步驟。
     真實桌機/手機 GPU 走完整預熱。 */
  if(window.__softwareGL){
    warmStep("繪製地圖",function(){drawMinimap();return true;});
    return;
  }
  ["startBtn","changeCharBtn","newGameBtn"].forEach(function(id){
    var b=$(id);if(b)b.disabled=true;
  });
  /* 草叢：先排入全部 25 塊，再分步填充 */
  if(typeof updateGrassChunks==="function")updateGrassChunks(G.px,G.pz,true,0);
  for(var gi=0;gi<9;gi++)(function(){
    warmStep("鋪設草地",function(){
      updateGrassChunks(G.px,G.pz,false,3);
      return true;
    });
  })();
  /* 貼圖上傳：收集場景裡所有 Canvas 貼圖分批 initTexture */
  var texSet=[];
  scene.traverse(function(o){
    var mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    mats.forEach(function(m){
      if(m.map&&texSet.indexOf(m.map)<0)texSet.push(m.map);
    });
  });
  for(var ti=0;ti<texSet.length;ti+=8)(function(slice){
    warmStep("載入貼圖",function(){
      slice.forEach(function(t){
        try{renderer.initTexture(t);}catch(e){}
      });
      return true;
    });
  })(texSet.slice(ti,ti+8));
  /* 特效粒子池與招牌特效程式預建（地下施放，玩家看不到） */
  warmStep("準備特效",function(){
    var under=new THREE.Vector3(G.px,-60,G.pz);
    for(var bi=0;bi<28;bi++)burst(under,0xffffff,4,1,0.05,0.3,1);
    ringFx(under,0xffffff,2,0.05,-60);
    slashArc(under,0,0xffffff,1,0.5,1,0.05);
    ["fire","wind","ice","thunder","light","water","grass","rock"].forEach(function(el){
      groundSig(el,G.px,-60,3,0.05);
    });
    tornadoFx(under,false,"wind",0.05);
    return true;
  });
  warmStep("繪製地圖",function(){drawMinimap();return true;});
}
function runWarmup(){
  if(warmDone)return;
  /* 安全上限：預熱再慢也不擋玩家超過 7 秒 */
  if(performance.now()-warmStartT>4500){finishWarmup();return;}
  var t0=performance.now();
  while(warmIdx<warmQueue.length&&performance.now()-t0<7){
    var step=warmQueue[warmIdx];
    var done=true;
    try{done=step.run()!==false;}catch(e){done=true;}
    if(done)warmIdx++;
    else break;   /* 非同步步驟（shader 編譯）等它完成 */
  }
  var pct=warmQueue.length?Math.round(warmIdx/warmQueue.length*100):100;
  var fill=$("warmFill"),txt=$("warmText");
  if(fill)fill.style.width=pct+"%";
  if(txt&&warmIdx<warmQueue.length)
    txt.textContent="正在準備世界… "+warmQueue[warmIdx].label+" "+pct+"%";
  if(warmIdx>=warmQueue.length)finishWarmup();
}
function finishWarmup(){
  if(warmDone)return;
  warmDone=true;
  if(warmTimer){clearInterval(warmTimer);warmTimer=null;}
  ["startBtn","changeCharBtn","newGameBtn"].forEach(function(id){
    var b=$(id);if(b)b.disabled=false;
  });
  var fill=$("warmFill"),txt=$("warmText"),wrap=$("warmWrap");
  if(fill)fill.style.width="100%";
  if(txt)txt.textContent="世界準備完成 ✓";
  if(wrap)setTimeout(function(){wrap.classList.add("done");},700);
}

/* 初始化：先載入存檔（難度要在怪物生成前套用），再生成世界 */
var loadedSave=readSave();
if(loadedSave){applySave(loadedSave);saveArmed=true;}
recalcStats();applyEquipmentVisuals();
spawnInitial();
applyLayout();
updateCharacterLabels();updateHUD();updateQuest();drawMinimap();refreshCardButtons();
initWarmup();
/* 首頁停留預載兩位角色模型，選角切換不閃 fallback */
if(hero.preloadCharacters)hero.preloadCharacters();
requestAnimationFrame(loop);

