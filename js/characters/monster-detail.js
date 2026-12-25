/* 《蒼嵐物語》js/characters/monster-detail.js — 怪物模型精緻化輔助（第三批）
   職責：給 data.js MONSTER_TYPES 的 build 函式共用的細節零件——
   眼睛高光、腮紅、斑紋色塊、內耳、尾尖、爪、葉片/晶簇、發光點、
   環帶等，減少球/錐/盒拼裝感，比照主角的材質分層標準。
   效能：幾何與材質全域快取共用（單位幾何＋scale），細節零件
   一律 castShadow=false；每隻怪新增約 6–14 個小零件（Boss 12–20）。
   依賴：THREE（載入期只建快取表，幾何在首次呼叫時才建立）；
   build 在生成怪物時才呼叫，故載入順序只需在 enemies 之前。
   不改碰撞半徑/數值：零件都貼在既有輪廓表面或既有附屬件上。 */
var _mGeoCache={},_mMatCache={};
function _mGeo(kind){
  if(!_mGeoCache[kind]){
    if(kind==="sph")_mGeoCache[kind]=new THREE.SphereGeometry(1,14,11);
    else if(kind==="cone")_mGeoCache[kind]=new THREE.ConeGeometry(1,1,9);
    else if(kind==="box")_mGeoCache[kind]=new THREE.BoxGeometry(1,1,1);
    else if(kind==="cyl")_mGeoCache[kind]=new THREE.CylinderGeometry(1,1,1,10);
    else if(kind==="octa")_mGeoCache[kind]=new THREE.OctahedronGeometry(1);
    else if(kind==="dode")_mGeoCache[kind]=new THREE.DodecahedronGeometry(1,0);
  }
  return _mGeoCache[kind];
}
function _mMat(color,basic){
  var k=(basic?"b":"l")+color;
  if(!_mMatCache[k])_mMatCache[k]=basic
    ?new THREE.MeshBasicMaterial({color:color})
    :new THREE.MeshLambertMaterial({color:color});
  return _mMatCache[k];
}
/* 通用零件：單位幾何縮放定位；rot 為 [rx,ry,rz] 可省略 */
function mPart(g,kind,color,x,y,z,sx,sy,sz,rot,basic){
  var m=new THREE.Mesh(_mGeo(kind),_mMat(color,basic));
  m.position.set(x,y,z);
  m.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);
  if(rot)m.rotation.set(rot[0]||0,rot[1]||0,rot[2]||0);
  m.castShadow=false;
  g.add(m);return m;
}
/* 眼睛高光：主高光＋小副高光，讓眼睛有神（主角標準） */
function mEyeHi(g,x,y,z,r){
  mPart(g,"sph",0xffffff,x+r*0.38,y+r*0.42,z+r*0.82,r*0.34,r*0.34,r*0.2,null,true);
  mPart(g,"sph",0xffffff,x-r*0.3,y-r*0.28,z+r*0.88,r*0.16,r*0.16,r*0.12,null,true);
}
/* 腮紅/色暈：壓扁的柔色塊貼臉頰 */
function mCheek(g,x,y,z,r,color){
  return mPart(g,"sph",color||0xf8a5b8,x,y,z,r,r*0.62,r*0.32);
}
/* 斑紋色塊：壓扁球貼在身體表面（肚皮斑/背紋/翼膜色塊共用） */
function mSpot(g,x,y,z,r,color,flat,rot){
  return mPart(g,"sph",color,x,y,z,r,r*(flat==null?0.55:flat),r*0.4,rot);
}
/* 細條紋：裂紋/條紋/牙線/鰭條（薄盒） */
function mStripe(g,x,y,z,w,h,color,rot,basic){
  return mPart(g,"box",color,x,y,z,w,h,0.03,rot,basic);
}
/* 發光點：果實/符文/餘燼/珍珠（Basic 材質，不受受擊閃白影響） */
function mGlow(g,x,y,z,r,color){
  return mPart(g,"octa",color,x,y,z,r,r*1.25,r,null,true);
}
/* 尖刺/角/晶簇：錐體，rot 控制方向 */
function mShard(g,x,y,z,r,h,color,rot,basic){
  return mPart(g,"cone",color,x,y,z,r,h,r,rot,basic);
}
/* 葉片：壓扁拉長球，rot 擺角度 */
function mLeaf(g,x,y,z,s,color,rot){
  return mPart(g,"sph",color,x,y,z,s*0.42,s,s*0.16,rot);
}
/* 三爪：腳趾/爪尖，朝 +z 伸出 */
function mClaws(g,x,y,z,s,color){
  for(var i=-1;i<=1;i++)
    mPart(g,"cone",color,x+i*s*0.85,y,z+s*0.7,s*0.42,s*1.7,s*0.42,
      [Math.PI/2.25,0,i*0.28]);
}
/* 環帶：項圈/圍巾條紋/核心光環/帽帶（torus 依半徑建，數量少） */
function mRing(g,x,y,z,r,tube,color,rot,basic){
  var m=new THREE.Mesh(new THREE.TorusGeometry(r,tube,8,22),_mMat(color,basic));
  m.position.set(x,y,z);
  m.rotation.set(rot?rot[0]||0:Math.PI/2,rot?rot[1]||0:0,rot?rot[2]||0:0);
  m.castShadow=false;g.add(m);return m;
}
/* 尾巴：錐體＋異色尾尖（輪廓件，投陰影） */
function mTail(g,x,y,z,len,r,color,tipColor,rot){
  var t=mPart(g,"cone",color,x,y,z,r,len,r,rot);
  t.castShadow=true;
  var dir=new THREE.Vector3(0,1,0);
  if(rot)dir.applyEuler(new THREE.Euler(rot[0]||0,rot[1]||0,rot[2]||0));
  var tip=mPart(g,"sph",tipColor,
    x+dir.x*len*0.52,y+dir.y*len*0.52,z+dir.z*len*0.52,r*0.72,r*0.95,r*0.72);
  tip.castShadow=true;
  return t;
}
/* 內耳：粉色小錐貼在既有耳朵內側 */
function mInnerEar(g,x,y,z,s,color,rot){
  return mPart(g,"cone",color||0xf8a5b8,x,y,z,s*0.55,s*1.5,s*0.3,rot);
}

/* ===== 原神式模型分層（20261226l）=====
   材質分層：敵人 Lambert 平面色換成 Standard 材質快取——
   毛皮/布料高粗糙、甲殼/金屬低粗糙帶金屬度、發光件保留 Basic。
   依顏色亮度與飽和粗分三檔，材質全域共用不新增燈光。
   元素色只點綴：胸前小發光核心（元素色），不整隻染色。
   精英/Boss 辨識靠視覺記號：金冠飾（金色尖片環）＋體型，
   頭上不寫精英/BOSS 文字。 */
var _mStdCache={};
function _mStdMat(color){
  if(!_mStdCache[color]){
    var r=((color>>16)&255)/255,g=((color>>8)&255)/255,b=(color&255)/255;
    var mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?((mx-mn)/mx):0;
    var metal=(sat<0.18&&mx>0.45&&mx<0.92)?0.55:0.05;   /* 灰銀/骨金屬感 */
    var rough=metal>0.2?0.38:(sat>0.55?0.55:0.88);      /* 甲殼亮面/毛皮霧面 */
    _mStdCache[color]=new THREE.MeshStandardMaterial({
      color:color,roughness:rough,metalness:metal});
  }
  return _mStdCache[color];
}
function mPolish(group,def,elem,elite,boss){
  group.traverse(function(o){
    if(o.isMesh&&o.material&&o.material.isMeshLambertMaterial)
      o.material=_mStdMat(o.material.color.getHex());
  });
  var elemColor=(typeof ELEM!=="undefined"&&ELEM[elem])?ELEM[elem].color:0xffffff;
  /* 胸前元素核心：小發光寶石＋金托，飛行怪貼身體正面 */
  var cy=def.flying?-0.18:def.barY*0.46;
  var cz=(def.radius||0.6)*0.86;
  var core=mGlow(group,0,cy,cz,boss?0.17:0.1,elemColor);
  core.castShadow=false;
  mRing(group,0,cy,cz-0.03,boss?0.24:0.15,0.028,0xd9b96a,[0,0,0],true);
  group.userData.elemCore=core;
  if(elite||boss){
    /* 金冠飾：頭頂一圈金色尖片（Boss 更大＋元素寶石），取代文字標籤 */
    var n=boss?7:5,cr=boss?0.52:0.36,cyTop=def.barY-(boss?0.42:0.3);
    for(var i=0;i<n;i++){
      var a=(i/(n-1)-0.5)*1.9;
      mShard(group,Math.sin(a)*cr,cyTop+Math.cos(a*1.4)*0.08,Math.cos(a)*cr*0.55,
        boss?0.09:0.065,boss?0.42:0.3,0xf6c453,[0.25,0,-a*0.55],true);
    }
    mRing(group,0,cyTop-0.1,0,cr,0.035,0xd9b96a,null,true);
    if(boss)mGlow(group,0,cyTop+0.16,cr*0.55,0.11,elemColor);
  }
  return group;
}
