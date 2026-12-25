/* 《蒼嵐物語》js/ui/grow.js — 武器養成：列表、3D 漂浮預覽、強化/突破/精煉操作卡。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
/* ===== 獨立武器養成介面：左武器列表、右大圖數值＋三張操作卡 ===== */
var growSelId=null;
var growTab="grow"; /* 原神式三頁：詳情/強化(到上限自動變突破)/精煉 */
var growFilled=false; /* 快捷放入：材料已自動填到上限 */
var growResult=null;  /* 完成結算 {title,lines} */
/* 快捷放入計畫：模擬升到當前上限，材料/金幣不足就停在能到的等級 */
function growPlan(item){
  var g=growOf(item),cap=lvCapOf(g),lv=g.lv,ore=0,coins=0;
  while(lv<cap){var c=enhanceCost(lv);
    if(INV.mats.ore<ore+c.ore||G.coins<coins+c.coins)break;
    ore+=c.ore;coins+=c.coins;lv++;}
  return {toLv:lv,levels:lv-g.lv,ore:ore,coins:coins,cap:cap};
}
function ownedWeapons(){
  return ITEMS.filter(function(it){return it.slot==="weapon"&&INV.owned[it.id];});
}
function growWeaponCard(item){
  var g=growOf(item);
  return '<button type="button" class="growWeapon r-'+item.rarity+" e-"+item.elem+(growSelId===item.id?" sel":"")+
    '" data-grow-id="'+item.id+'" aria-label="養成 '+item.name+'">'+
    '<span class="elemBadge" aria-hidden="true">'+ELEM_EMOJI[item.elem]+'</span>'+
    '<span class="rarStars" aria-hidden="true">'+
    ({common:"★",rare:"★★",epic:"★★★",legend:"★★★★"}[item.rarity]||"")+'</span>'+
    itemIconHtml(item)+
    '<span class="nm">'+item.name+'</span>'+
    '<span class="meta">Lv.'+g.lv+'・R'+g.rank+'</span></button>';
}
/* 數據列／材料列（原神式：一行一數據，材料圖示＋有/需） */
function growRow(lb,vl){return '<div class="growRow"><span class="lb">'+lb+
  '</span><span class="vl">'+vl+'</span></div>';}
function growArrow(cur,next){return cur+'<span class="arr">→</span><span class="next">'+next+'</span>';}
function matChip(icon,name,have,need){
  return '<span class="matChip'+(have<need?" lack":"")+'">'+icon+' '+name+' '+have+'/'+need+'</span>';
}
function itemPreviewHtml(item,compact){
  var isW=item.slot==="weapon",g=isW?growOf(item):null;
  var nParts=isW?(g.stars>=2?14:(g.stars===1?7:0)+(g.rank-1)*2):7;
  var parts="";
  for(var i=0;i<nParts;i++){
    var left=8+((i*37)%84),delay=(i*0.37)%2.6,size=3.5+((i*13)%4);
    parts+='<i style="left:'+left+'%;animation-delay:'+delay.toFixed(2)+
      's;width:'+size+'px;height:'+size+'px"></i>';
  }
  var badge=isW?starText(g)+'・R'+g.rank:
    (item.slot==="armor"?"斗篷":item.slot==="acc"?"飾品":"藥水");
  return '<div class="weaponPreview'+(compact?" dPreview":"")+' stars-'+(isW?g.stars:1)+
    '" style="--elem:'+itemAccentCss(item)+
    '" role="img" aria-label="'+item.name+' 預覽'+
    (isW?'，突破 '+starText(g)+'，精煉 R'+g.rank:'')+'">'+
    '<div class="wpHalo"></div><div class="wpSlot"></div>'+
    '<div class="wpParticles">'+parts+'</div><div class="wpFlash"></div>'+
    '<div class="wpBadge">'+badge+'</div></div>';
}
function weaponPreviewHtml(item){return itemPreviewHtml(item,false);}
function growMainHtml(item){
  var g=growOf(item),wg=WEAPON_GROW[item.id],cap=lvCapOf(g);
  var hero='<div class="growStage">'+weaponPreviewHtml(item)+
    '<div class="growStageMeta">'+starText(g)+'・精煉 R'+g.rank+'</div></div>'+
    '<div class="growPanel"><div class="growPanelHead">'+
    '<div class="growTitleWrap"><span class="growHeroName">'+item.name+'</span>'+
    '<span class="growStars" aria-label="突破 '+starText(g)+'">'+starText(g)+'</span></div>'+
    '</div><div class="tags">'+itemTags(item)+'</div>'+
    '<div class="growStatRows">'+
    growRow("基礎攻擊力",'<span class="growAtkBig">'+weaponAtk(item)+'</span>')+
    growRow("等級","Lv."+g.lv+" / "+cap)+
    growRow("突破",starText(g))+
    growRow("精煉","R"+g.rank+" / R5")+
    '</div>'+
    '<div class="growPassive"><span class="growPassiveLb">被動</span>'+
    '戰技與大招傷害提升 <b>'+refineBonusPct(item)+'%</b>・'+refineSpecText(item)+'</div>';
  /* 強化卡：快捷放入自動填材料到上限，預覽等級/攻擊/費用，一次升多級 */
  var plan=growPlan(item),showLv=growFilled?plan.toLv:Math.min(cap,g.lv+1);
  var ec1=g.lv<cap?enhanceCost(g.lv):null;
  var needOre=growFilled?plan.ore:(ec1?ec1.ore:0);
  var needCoins=growFilled?plan.coins:(ec1?ec1.coins:0);
  var canEnh=g.lv<cap&&plan.levels>0;
  var enhRows;
  if(g.lv>=WEAPON_MAX_LV){
    enhRows=growRow("攻擊",weaponAtk(item))+growRow("等級","Lv.30・已滿級");
  }else{
    enhRows=growRow("攻擊",growArrow(weaponAtk(item),weaponAtkAt(item,showLv,g.stars)))+
      growRow("等級",growArrow("Lv."+g.lv+" / "+cap,"Lv."+showLv+" / "+cap))+
      '<div class="matRow">'+matChip("⛏️","精鍛礦",INV.mats.ore,needOre)+
      matChip("🪙","金幣",G.coins,needCoins)+'</div>';
  }
  var enhCard='<div class="growOp"><div class="growOpTitle">強化'+
    '<span class="state">Lv.'+g.lv+'/'+cap+'</span></div>'+
    '<div class="growRows">'+enhRows+'</div>'+
    '<div class="growOpActions">'+
    '<button type="button" class="growBtn mini" data-act="quickfill" data-id="'+item.id+'"'+
    ((canEnh&&!growFilled)?"":" disabled")+'>快捷放入</button>'+
    '<button type="button" class="growBtn" data-act="enhancePlan" data-id="'+item.id+
    '" data-times="'+(growFilled?plan.levels:1)+'"'+(canEnh?"":" disabled")+'>強化'+
    (growFilled&&plan.levels>1?"（升至 Lv."+plan.toLv+"）":"")+'</button>'+
    '</div></div>';
  /* 突破卡 */
  var bc=breakthroughCost(item),btRows,canBt=false;
  if(!bc){
    btRows=growRow("突破","★★")+
      growRow("上限","Lv.30")+
      growRow("外觀","✨ 發光中");
  }else{
    var needLv=g.stars===0?10:20;
    var lackCore=Object.keys(bc.cores).some(function(e){
      return (INV.mats.cores[e]||0)<bc.cores[e];});
    canBt=g.lv>=needLv&&G.coins>=bc.coins&&!lackCore;
    btRows=growRow("攻擊",growArrow(weaponAtkAt(item,needLv,g.stars),weaponAtkAt(item,needLv,g.stars+1)))+
      growRow("上限",growArrow("Lv."+cap,"Lv."+(g.stars===0?20:30)))+
      (g.stars===1?growRow("外觀",growArrow("一般","✨ 發光")):"")+
      '<div class="matRow">'+
      Object.keys(bc.cores).map(function(e){
        return matChip(ELEM_EMOJI[e],CORE_NAME[e],INV.mats.cores[e]||0,bc.cores[e]);
      }).join("")+
      matChip("🪙","金幣",G.coins,bc.coins)+
      (g.lv<needLv?'<span class="matChip lack">需 Lv.'+needLv+'</span>':"")+'</div>';
  }
  var btCard='<div class="growOp"><div class="growOpTitle">突破'+
    '<span class="state">'+starText(g)+'</span></div>'+
    '<div class="growRows">'+btRows+'</div>'+
    '<div class="growOpActions">'+
    '<button type="button" class="growBtn bt" data-act="breakthrough" data-id="'+item.id+'"'+(canBt?"":" disabled")+'>突破</button>'+
    '</div></div>';
  /* 精煉卡 */
  var dup=INV.dup[item.id]||0,rfRows;
  if(g.rank>=5){
    rfRows=growRow("被動","R5・已滿階")+
      growRow("技能",refineBonusPct(item)+"%")+
      growRow("專屬",refineSpecText(item));
  }else{
    rfRows=growRow("被動",growArrow("R"+g.rank,"R"+(g.rank+1)))+
      growRow("技能",
        growArrow(refineBonusPct(item)+"%",(wg.refinePer*(g.rank+1))+"%"))+
      growRow("專屬",growArrow(refineSpecText(item),
        wg.refineSpec+" +"+(wg.refineSpecPer*(g.rank+1))+"%"))+
      '<div class="matRow">'+matChip("⚔️","同名武器",dup,1)+'</div>';
  }
  var rfCard='<div class="growOp"><div class="growOpTitle">精煉'+
    '<span class="state">R'+g.rank+'/R5</span></div>'+
    '<div class="growRows">'+rfRows+'</div>'+
    '<div class="growOpActions">'+
    '<button type="button" class="growBtn rf" data-act="refine" data-id="'+item.id+'"'+
    ((g.rank<5&&dup>0)?"":" disabled")+'>精煉</button>'+

    '</div></div>';
  if(growTab==="enhance"||growTab==="break")growTab="grow";
  var atCap=g.lv>=cap&&g.stars<2; /* 到上限中間頁自動變突破，突破完自動回強化 */
  var detailCard='<div class="growOp"><div class="growOpTitle">詳情'+
    '<span class="state">Lv.'+g.lv+'/'+cap+'</span></div>'+
    '<div class="growRows">'+
    growRow("基礎攻擊力",weaponAtk(item))+
    growRow("突破",starText(g)+"・上限 Lv."+cap)+
    growRow("精煉","R"+g.rank+" / R5")+
    growRow("被動","戰技與大招傷害提升 "+refineBonusPct(item)+"%・"+refineSpecText(item))+
    '</div></div>';
  var tabs=[["detail","詳情"],["grow",atCap?"突破":"強化"],["refine","精煉"]].map(function(t){
    return '<button type="button" class="growTab'+(growTab===t[0]?" on":"")+
      '" data-grow-tab="'+t[0]+'" aria-pressed="'+(growTab===t[0])+'">'+t[1]+'</button>';
  }).join("");
  var opCard=growTab==="detail"?detailCard:
    (growTab==="refine"?rfCard:(atCap?btCard:enhCard));
  var resultHtml=growResult?'<div class="growResult" role="status">'+
    '<div class="growResultTitle">'+growResult.title+'</div>'+
    growResult.lines.map(function(l){return '<div class="growRow"><span class="lb">'+
      l[0]+'</span><span class="vl">'+l[1]+'</span></div>';}).join("")+
    '<button type="button" class="growBtn mini" data-grow-result="1">確認</button></div>':"";
  /* 原神武器介面：左分頁、中央大武器、右數值、下材料操作 */
  return '<div class="growTabs" role="tablist" aria-label="養成操作">'+tabs+'</div>'+
    hero+'<div class="growOpWrap">'+opCard+'</div>'+resultHtml;
}
/* ===== 武器預覽：重用遊戲內 3D 模型，獨立小畫布緩慢旋轉 =====
   畫布節點常駐重用（renderGrow 重建版面時搬移），避免反覆建立 WebGL context。
   突破 ★1 材質微光、★2 明顯發光＋元素點光；精煉階數再疊光暈強度。 */
var wpRenderer=null,wpScene=null,wpCamera=null,wpPivot=null,wpLight=null,
    wpCanvas=null,wpRaf=0,wpFailed=false,growFlashPending=false;
function wpEnsure(){
  if(wpRenderer||wpFailed)return !!wpRenderer;
  try{
    wpCanvas=document.createElement("canvas");
    wpCanvas.setAttribute("aria-hidden","true");
    wpRenderer=new THREE.WebGLRenderer({canvas:wpCanvas,alpha:true,antialias:true});
    wpRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    wpRenderer.setSize(220,220,false);
    wpRenderer.setClearColor(0x000000,0);
    wpScene=new THREE.Scene();
    wpCamera=new THREE.PerspectiveCamera(34,1,0.1,50);
    wpCamera.position.set(0,0.25,4.4);wpCamera.lookAt(0,0,0);
    wpScene.add(new THREE.AmbientLight(0xffffff,0.95));
    var key=new THREE.DirectionalLight(0xffffff,1.15);
    key.position.set(2.5,3.5,4);wpScene.add(key);
    var rim=new THREE.DirectionalLight(0xcfe4ff,0.55);
    rim.position.set(-3,1.5,-2.5);wpScene.add(rim);
    wpLight=new THREE.PointLight(0xffffff,0,9);
    wpLight.position.set(0,0.4,1.6);wpScene.add(wpLight);
    wpPivot=new THREE.Group();wpScene.add(wpPivot);
  }catch(e){wpFailed=true;return false;}
  return true;
}
function wpClearPivot(){
  while(wpPivot.children.length){
    var old=wpPivot.children[0];wpPivot.remove(old);
    old.traverse(function(o){
      if(o.isMesh&&o.material&&o.userData.wpClonedMat)o.material.dispose();
      if(o.isMesh&&o.geometry&&o.userData.wpClonedGeo)o.geometry.dispose();
    });
  }
}
function wpCloneMats(root,cloneGeo){
  root.traverse(function(o){
    o.visible=true;o.castShadow=false;o.receiveShadow=false;
    if(!o.isMesh)return;
    if(cloneGeo){o.geometry=o.geometry.clone();o.userData.wpClonedGeo=true;}
    if(o.material){o.material=o.material.clone();o.userData.wpClonedMat=true;}
  });
}
/* 斗篷面板重染：複製幾何後依該斗篷 vis 漸層上色，不動主角身上的斗篷 */
function wpRecolorPanel(m,len,cTop,cBot){
  var pos=m.geometry.attributes.position,cols=[];
  var a=new THREE.Color(cTop),b=new THREE.Color(cBot),tmp=new THREE.Color();
  for(var i=0;i<pos.count;i++){
    var f=clamp(-pos.getY(i)/len,0,1);
    tmp.copy(a).lerp(b,f*f*(3-2*f));
    cols.push(tmp.r,tmp.g,tmp.b);
  }
  m.geometry.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
}
function buildPotionModel(item){
  var liquid={p_heal:0xef4444,p_heal2:0xdc2626,p_energy:0x3b82f6,
    p_power:0xf97316}[item.id]||0xef4444;
  var big=item.id==="p_heal2"?1.18:1;
  var holder=new THREE.Group();
  function part(geo,material,x,y,z){
    var m=new THREE.Mesh(geo,material);
    m.position.set(x||0,y||0,z||0);
    m.userData.wpClonedMat=true;m.userData.wpClonedGeo=true;
    holder.add(m);return m;
  }
  var glass=new THREE.MeshStandardMaterial({color:0xdff3ff,transparent:true,
    opacity:0.32,roughness:0.12,metalness:0});
  var body=part(new THREE.SphereGeometry(0.30,28,22),glass,0,-0.06,0);
  body.scale.set(big,1.05*big,big);
  var juice=part(new THREE.SphereGeometry(0.255,24,18),
    new THREE.MeshStandardMaterial({color:liquid,emissive:liquid,
      emissiveIntensity:0.38,roughness:0.35}),0,-0.11,0);
  juice.scale.set(big,0.94*big,big);
  part(new THREE.CylinderGeometry(0.105,0.145,0.24,18),glass,0,0.30,0);
  var lip=part(new THREE.TorusGeometry(0.115,0.026,10,24),mat(0xe6b355,0.35,0.5),0,0.415,0);
  lip.rotation.x=Math.PI/2;
  part(new THREE.CylinderGeometry(0.095,0.082,0.15,14),mat(0xc68b4e,0.85),0,0.50,0);
  var band=part(new THREE.TorusGeometry(0.30*big,0.022,8,32),mat(0xe6b355,0.35,0.5),0,-0.30*big,0);
  band.rotation.x=Math.PI/2;
  /* 瓶身標誌：一眼分辨藥水種類 */
  if(item.id==="p_heal"||item.id==="p_heal2"){
    part(new THREE.BoxGeometry(0.085,0.26,0.03),mat(0xffffff,0.5),0,-0.06,0.285*big);
    part(new THREE.BoxGeometry(0.26,0.085,0.03),mat(0xffffff,0.5),0,-0.06,0.285*big);
  }else if(item.id==="p_energy"){
    var star=part(new THREE.OctahedronGeometry(0.13),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xf59e0b,
        emissiveIntensity:1.1,roughness:0.25}),0,-0.05,0.27);
    star.scale.y=1.45;
  }else{
    var flame=part(new THREE.ConeGeometry(0.13,0.34,14),
      new THREE.MeshStandardMaterial({color:0xff7b1c,emissive:0xea580c,
        emissiveIntensity:0.9,roughness:0.4}),0,-0.03,0.26);
    flame.rotation.x=0.18;
    part(new THREE.ConeGeometry(0.065,0.20,12),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xf59e0b,
        emissiveIntensity:1.0,roughness:0.4}),0,-0.08,0.31);
  }
  return holder;
}
/* 組裝任一裝備的展示模型（複製遊戲內模型；武器依突破/精煉加發光） */
function buildItemHolder(item,stars,rank){
  stars=stars||0;rank=rank||1;
  var holder=new THREE.Group();
  if(item.slot==="weapon"){
    var elemColor=new THREE.Color(ELEM[item.elem].color);
    var src=hero.weaponModels[item.wtype||"daggers"];
    (Array.isArray(src)?src:[src]).forEach(function(m,i){
      if(!m)return;
      var c=m.clone(true);
      c.visible=true;c.position.set(0,0,0);c.rotation.set(0,0,0);c.scale.set(1,1,1);
      if(Array.isArray(src)){           /* 雙短劍：左右各一把，微微交叉 */
        c.position.x=i===0?-0.34:0.34;
        c.rotation.z=i===0?0.30:-0.30;
      }
      if(item.wtype==="bow"&&c.children.length)
        c.children[c.children.length-1].visible=true;   /* 弓連箭一起展示 */
      wpCloneMats(c,false);
      c.traverse(function(o){
        if(!o.isMesh||!o.material||!o.material.emissive)return;
        var m2=o.material;
        var base=m2.emissiveIntensity==null?1:m2.emissiveIntensity;
        if(m2.emissive.getHex()===0){
          m2.emissive.copy(elemColor);
          m2.emissiveIntensity=stars>=2?0.30:(stars===1?0.13:0);
        }else{
          m2.emissiveIntensity=base*(stars>=2?2.6:(stars===1?1.65:1))
            *(1+(rank-1)*0.16);
        }
      });
      holder.add(c);
    });
  }else if(item.slot==="armor"){
    var cape=hero.cape.clone(true);
    cape.visible=true;cape.position.set(0,0,0);cape.rotation.set(0,0,0);
    cape.scale.set(item.vis.sx||1,item.vis.sy||1,1);
    wpCloneMats(cape,true);
    /* cape 子件順序：斗篷、白邊、內襯、左金扣、左寶石、右金扣、右寶石 */
    if(cape.children[0])wpRecolorPanel(cape.children[0],0.70,item.vis.top,item.vis.bot);
    if(cape.children[2])wpRecolorPanel(cape.children[2],0.60,item.vis.inTop,item.vis.inBot);
    [4,6].forEach(function(idx){
      var gm=cape.children[idx];
      if(gm&&gm.material){
        gm.material.color=new THREE.Color(item.vis.gem);
        if(gm.material.emissive)gm.material.emissive=new THREE.Color(item.vis.gem);
      }
    });
    holder.add(cape);
    /* 白毛領：斗篷的招牌毛邊 */
    var collar=new THREE.Mesh(new THREE.TorusGeometry(0.175,0.058,12,28),
      mat(0xf7f8ff,0.95));
    collar.position.set(0,0.03,0.01);collar.rotation.x=Math.PI/2-0.30;
    collar.scale.set(1,0.9,1);
    collar.userData.wpClonedMat=true;collar.userData.wpClonedGeo=true;
    holder.add(collar);
    for(var ci=0;ci<12;ci++){
      var ca=ci/12*TAU;
      var puff=new THREE.Mesh(new THREE.SphereGeometry(0.045,14,10),mat(0xf7f8ff,0.95));
      puff.position.set(Math.sin(ca)*0.185,0.03+Math.cos(ca)*0.035,
        Math.cos(ca)*0.155+0.01);
      puff.userData.wpClonedMat=true;puff.userData.wpClonedGeo=true;
      holder.add(puff);
    }
  }else if(item.slot==="acc"){
    var srcAcc=hero.accGroups[item.id];
    if(srcAcc){
      var acc=srcAcc.clone(true);
      acc.visible=true;acc.position.set(0,0,0);acc.rotation.set(0,0,0);
      acc.scale.set(1,1,1);
      wpCloneMats(acc,false);
      holder.add(acc);
    }
  }else{
    holder.add(buildPotionModel(item));
  }
  return holder;
}
/* 依包圍球置中並縮放到固定大小，各裝備大小一致 */
function fitItemHolder(item,holder,fitScale){
  var box=new THREE.Box3().setFromObject(holder);
  var center=box.getCenter(new THREE.Vector3());
  var sphere=box.getBoundingSphere(new THREE.Sphere());
  holder.position.sub(center);
  var fit=new THREE.Group();fit.add(holder);
  fit.scale.setScalar((fitScale||1.42)/Math.max(0.001,sphere.radius));
  if(item.slot==="weapon")fit.rotation.z=item.wtype==="bow"?0:-0.32;
  else if(item.slot==="acc")fit.rotation.z=-0.08;
  return fit;
}
function wpAccentColor(item){
  if(item.slot==="weapon")return new THREE.Color(ELEM[item.elem].color);
  return new THREE.Color(itemAccentCss(item));
}
function wpBuild(item){
  wpClearPivot();
  var isW=item.slot==="weapon",g=isW?growOf(item):null;
  wpPivot.add(fitItemHolder(item,
    buildItemHolder(item,isW?g.stars:0,isW?g.rank:1)));
  wpPivot.rotation.set(0,-0.5,0);
  wpPivot.position.y=0;
  wpLight.color.copy(wpAccentColor(item));
  wpLight.intensity=isW
    ?(g.stars>=2?2.4:(g.stars===1?1.1:0.25))+(g.rank-1)*0.35
    :0.7;
}
/* 列表靜態縮圖：離屏渲染一張快照並快取，之後不再重算 */
function itemThumb(item){
  if(itemThumbCache[item.id])return itemThumbCache[item.id];
  if(!wpEnsure())return null;
  try{
    wpClearPivot();
    wpPivot.add(fitItemHolder(item,buildItemHolder(item,0,1),1.72));
    wpPivot.rotation.set(0,-0.42,0);
    wpPivot.position.y=0;
    wpLight.color.copy(wpAccentColor(item));
    wpLight.intensity=0.45;
    wpRenderer.setSize(160,160,false);
    wpCamera.aspect=1;wpCamera.updateProjectionMatrix();
    wpRenderer.render(wpScene,wpCamera);
    var url=wpCanvas.toDataURL("image/png");
    wpClearPivot();
    itemThumbCache[item.id]=url;
    return url;
  }catch(e){return null;}
}
function wpLoop(now){
  wpRaf=0;
  if(!(G.growOpen||G.shopOpen||G.bagOpen)||!wpRenderer)return;
  var t=(now||0)/1000;
  if(!reduced){
    wpPivot.rotation.y=-0.42+Math.sin(t*0.55)*0.55;
    wpPivot.position.y=Math.sin(t*1.4)*0.045;
  }
  wpRenderer.render(wpScene,wpCamera);
  wpRaf=requestAnimationFrame(wpLoop);
}
/* 詳情／養成預覽：漂浮旋轉動畫只在點進來時跑，列表維持靜態縮圖 */
function setupItemPreview(item,rootSel){
  var slot=document.querySelector(rootSel+" .wpSlot");
  if(!slot||!item)return;
  if(wpEnsure()){
    slot.appendChild(wpCanvas);
    var sw=slot.clientWidth||196,sh=slot.clientHeight||196;
    wpRenderer.setSize(sw,sh,false);
    wpCamera.aspect=sw/sh;wpCamera.updateProjectionMatrix();
    wpBuild(item);
    wpRenderer.render(wpScene,wpCamera);
    if(!wpRaf)wpRaf=requestAnimationFrame(wpLoop);
  }else{
    var url=itemThumbCache[item.id];
    slot.innerHTML=url?'<img class="thumb" src="'+url+'" alt="">'
      :'<div class="wpFallback" style="background:'+itemIconBg(item)+'">'+
        SLOT_ICON[item.slot]+'</div>';
  }
  if(growFlashPending){
    growFlashPending=false;
    var pv=document.querySelector("#growMain .weaponPreview");
    if(pv)pv.classList.add("flash");
  }
}
function setupWeaponPreview(item){setupItemPreview(item,"#growMain");}
function renderGrow(){
  $("growCoins").textContent=G.coins;
  $("growGems").textContent=G.gems;
  $("growOre").textContent=INV.mats.ore;
  var list=ownedWeapons(),sel=null;
  list.forEach(function(it){if(it.id===growSelId)sel=it;});
  if(!sel){
    list.forEach(function(it){if(INV.equip.weapon===it.id)sel=it;});
    if(!sel)sel=list[0]||null;
    growSelId=sel?sel.id:null;
  }
  var listEl=$("growList"),mainEl=$("growMain");
  var keepListTop=listEl.scrollTop,keepMainTop=mainEl.scrollTop;
  listEl.innerHTML=list.length?list.map(growWeaponCard).join(""):
    '<div class="growWeapon"><span class="info"><span class="nm">還沒有武器</span>'+
    '<span class="meta">先去鐵匠鋪鍛造一把吧</span></span></div>';
  mainEl.innerHTML=sel?growMainHtml(sel):
    '<div class="growEmpty">還沒有可養成的武器，先去鐵匠鋪鍛造一把吧</div>';
  if(sel)setupWeaponPreview(sel);
  if(typeof bindBoardScroll==="function")bindBoardScroll();
  listEl.scrollTop=keepListTop;
  mainEl.scrollTop=keepMainTop;
}
