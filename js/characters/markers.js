/* 《蒼嵐物語》js/characters/markers.js — 怪物血條/階級/屬性標記（由 js/characters.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 怪物（六種） ================= */
function hpBarSprite(){
  var c=document.createElement("canvas");c.width=96;c.height=14;
  var tex=new THREE.CanvasTexture(c);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(1.35,0.2,1);sp.renderOrder=20;
  return {sprite:sp,canvas:c,tex:tex,
    draw:function(frac,elite){
      var g=c.getContext("2d");g.clearRect(0,0,96,14);
      g.fillStyle="rgba(0,0,0,.55)";g.fillRect(0,2,96,10);
      g.fillStyle=elite?"#f59e0b":"#ef4444";
      g.fillRect(1.5,3.5,93*clamp(frac,0,1),7);
      g.strokeStyle="rgba(255,255,255,.85)";g.strokeRect(0.5,2.5,95,9);
      tex.needsUpdate=true;
    }};
}
/* 頭頂階級標記：精英皇冠／Boss 骷髏，一眼分辨階級 */
function tierMarkerSprite(boss){
  var c=document.createElement("canvas");c.width=256;c.height=80;
  var g=c.getContext("2d");
  g.textAlign="center";
  g.font="900 46px 'PingFang TC','Microsoft JhengHei',sans-serif";
  g.lineWidth=9;g.strokeStyle="rgba(0,0,0,.65)";
  var txt=boss?"💀 BOSS":"👑 精英";
  g.strokeText(txt,128,54);
  g.fillStyle=boss?"#e9d5ff":"#fde68a";
  g.fillText(txt,128,54);
  var tex=new THREE.CanvasTexture(c);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  sp.scale.set(boss?3.4:2.7,boss?1.06:0.84,1);
  sp.renderOrder=21;
  return sp;
}
/* 怪物頭頂屬性圖示：彩色圓徽＋元素 emoji，換武器前一眼看懂克制 */
function elemIconSprite(elem,boss){
  var c=document.createElement("canvas");c.width=c.height=112;
  var g=c.getContext("2d");
  g.beginPath();g.arc(56,56,48,0,TAU);
  g.fillStyle=(ELEM[elem]?ELEM[elem].css:"#666");g.fill();
  g.lineWidth=7;g.strokeStyle="rgba(255,255,255,.95)";g.stroke();
  g.beginPath();g.arc(56,56,40,0,TAU);
  g.lineWidth=2.5;g.strokeStyle="rgba(0,0,0,.28)";g.stroke();
  g.font="52px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  g.textAlign="center";g.textBaseline="middle";
  g.fillText(ELEM_EMOJI[elem]||"❔",56,60);
  var tex=new THREE.CanvasTexture(c);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  var sc=boss?1.05:0.72;
  sp.scale.set(sc,sc,1);sp.renderOrder=21;
  return sp;
}
