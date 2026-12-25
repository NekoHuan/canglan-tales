/* 《蒼嵐物語》js/characters/markers.js — 敵人頭頂標記（原神式）
   頭上只有「Lv.等級」＋一條細紅血條：不寫名字、不寫精英/BOSS，
   強度靠體型/造型/金冠飾與交戰時頂部中央長血條辨識。
   元素附著時血條上方出現小元素圖示（平常不顯示）；警戒「！」
   在 enemy-behavior。classic script 共享全域，載入順序見 index.html。 */
function hpBarSprite(level){
  var c=document.createElement("canvas");c.width=168;c.height=52;
  var tex=new THREE.CanvasTexture(c);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(1.55,0.48,1);sp.renderOrder=20;
  return {sprite:sp,canvas:c,tex:tex,
    draw:function(frac){
      var g=c.getContext("2d");g.clearRect(0,0,168,52);
      /* Lv. 白字＋深色陰影，靠血條左端上方（原神式） */
      g.font="800 25px 'PingFang TC','Microsoft JhengHei',sans-serif";
      g.textAlign="left";g.textBaseline="alphabetic";
      g.shadowColor="rgba(0,0,0,.85)";g.shadowBlur=5;g.shadowOffsetY=2;
      g.fillStyle="#ffffff";
      g.fillText("Lv."+level,2,26);
      g.shadowBlur=0;g.shadowOffsetY=0;
      /* 細紅血條：深色底襯＋白細邊，紅色填充 */
      g.fillStyle="rgba(0,0,0,.55)";g.fillRect(0,34,168,11);
      g.fillStyle="#e5322d";
      g.fillRect(1.5,35.5,165*clamp(frac,0,1),8);
      g.strokeStyle="rgba(255,255,255,.75)";g.lineWidth=1.4;
      g.strokeRect(0.7,34.7,166.6,9.6);
      tex.needsUpdate=true;
    }};
}
/* 元素附著小圖示：無圓徽底，只留元素符號＋陰影，附著期間才顯示。
   貼圖依元素快取共用；setElem 切換附著元素。 */
var _elemIconTex={};
function _elemIconTexture(elem){
  if(!_elemIconTex[elem]){
    var c=document.createElement("canvas");c.width=c.height=96;
    var g=c.getContext("2d");
    g.font="62px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
    g.textAlign="center";g.textBaseline="middle";
    g.shadowColor="rgba(0,0,0,.8)";g.shadowBlur=7;g.shadowOffsetY=2;
    g.fillText(ELEM_EMOJI[elem]||"❔",48,52);
    _elemIconTex[elem]=new THREE.CanvasTexture(c);
  }
  return _elemIconTex[elem];
}
function elemIconSprite(elem){
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({
    map:_elemIconTexture(elem),transparent:true,depthTest:false}));
  sp.scale.set(0.44,0.44,1);sp.renderOrder=21;sp.visible=false;
  sp.userData.setElem=function(next){
    if(sp.userData.elem!==next){
      sp.userData.elem=next;
      sp.material.map=_elemIconTexture(next);
      sp.material.needsUpdate=true;
    }
  };
  sp.userData.elem=elem;
  return sp;
}
