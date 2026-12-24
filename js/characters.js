/* 《蒼嵐物語》js/characters.js — 角色層：動物主角與武器/怪物模型建構（資料在 data.js）。
   依賴：core、data(CHARACTERS/MONSTER_TYPES)。對外：hero、buildHero、模型輔助 sph/cyl/cone。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 可選動物角色 =================
   七位角色共用同一副骨架、武器與動畫，能力完全相同，
   差異只有外觀（耳朵／尾巴／翅膀等專屬部件＋配色）與背景故事。 */
function charById(id){
  for(var i=0;i<CHARACTERS.length;i++)if(CHARACTERS[i].id===id)return CHARACTERS[i];
  return CHARACTERS[0];
}

/* ================= 主角：貓咪騎士「蒼嵐」 =================
   圓臉大頭貓咪：深藍灰毛色＋白口鼻、湛藍大眼睛（豎瞳、多層高光、
   會眨眼）、粉紅小鼻子與 ω 貓嘴、鬍鬚、腮紅；深色貓耳（內耳粉紅）
   會抖動、跑動時向後壓，長尾巴分節自然擺動。服裝延續深藍＋白：
   深藍小斗篷＋背心洋裝感上衣配白襯衫、深藍百褶裙、白過膝襪、黑鞋，
   領口紅寶石墜飾；小貓掌握持炎嵐雙生劍。骨架樞紐與舊版相同，
   待機／跑步／衝刺／五段普攻／疾風斬／大招／平滑收招直接套用。 */
function buildHero(){
  var g=new THREE.Group();
  var fur=0x5b6c96,furDark=0x3e4c72,furLight=0x7d90ba,
      white=0xf7f8ff,shirtShade=0xdfe6f5,
      navy=0x1c2c72,navyDeep=0x111c4e,navyLight=0x2c439e,
      azure=0x2f7bff,silver=0xc9d4ea,gold=0xe6b355,ruby=0xe0344a,
      black=0x17181f,pink=0xff9eb5,pinkDeep=0xf2708f;
  var gradTex=new THREE.DataTexture(new Uint8Array([120,175,228,255]),4,1,THREE.RedFormat);
  gradTex.minFilter=THREE.NearestFilter;gradTex.magFilter=THREE.NearestFilter;
  gradTex.needsUpdate=true;
  function toon(color,side){
    return new THREE.MeshToonMaterial({color:color,gradientMap:gradTex,side:side||THREE.FrontSide});
  }
  function toonVC(side){
    return new THREE.MeshToonMaterial({vertexColors:true,gradientMap:gradTex,side:side||THREE.FrontSide});
  }
  function vgrad(geo,cTop,cBot,yTop,yBot){
    var pos=geo.attributes.position,cols=[];
    var a=new THREE.Color(cTop),b=new THREE.Color(cBot),tmp=new THREE.Color();
    for(var i=0;i<pos.count;i++){
      var f=clamp((yTop-pos.getY(i))/Math.max(0.001,(yTop-yBot)),0,1);
      tmp.copy(a).lerp(b,f*f*(3-2*f));
      cols.push(tmp.r,tmp.g,tmp.b);
    }
    geo.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
    return geo;
  }
  function mesh(geo,material,x,y,z){
    var m=new THREE.Mesh(geo,material);
    m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
  }
  function tSph(r,color,x,y,z,sx,sy,sz){
    var m=mesh(new THREE.SphereGeometry(r,24,18),toon(color),x,y,z);
    m.scale.set(sx||1,sy||1,sz||1);return m;
  }
  function tCyl(rt,rb,h,color,x,y,z,seg,open){
    return mesh(new THREE.CylinderGeometry(rt,rb,h,seg||16,1,!!open),toon(color,open?THREE.DoubleSide:0),x,y,z);
  }
  function tCone(r,h,color,x,y,z,seg){
    return mesh(new THREE.ConeGeometry(r,h,seg||12),toon(color),x,y,z);
  }
  function tTorus(r,tube,color,x,y,z){
    var m=mesh(new THREE.TorusGeometry(r,tube,10,28),toon(color),x,y,z);
    m.rotation.x=Math.PI/2;return m;
  }
  /* 布片：裙片／飄帶／斗篷，樞紐在上緣、向下垂落 */
  function panel(len,w,cTop,cBot,curve){
    var s=new THREE.Shape();
    s.moveTo(-w/2,0);
    s.quadraticCurveTo(-w*0.56,-len*0.55,0,-len);
    s.quadraticCurveTo(w*0.56,-len*0.55,w/2,0);
    s.quadraticCurveTo(0,len*0.07,-w/2,0);
    var geo=new THREE.ShapeGeometry(s,10);
    var pos=geo.attributes.position;
    for(var i=0;i<pos.count;i++){
      var px=pos.getX(i),py=pos.getY(i);
      pos.setZ(i,-px*px*(curve==null?1.4:curve)-Math.pow(clamp(-py/len,0,1),2)*0.03);
    }
    geo.computeVertexNormals();
    vgrad(geo,cTop,cBot,0,-len);
    return mesh(geo,toonVC(THREE.DoubleSide));
  }
  function piping(points,r,color){
    var curve=new THREE.CatmullRomCurve3(points.map(function(p){
      return new THREE.Vector3(p[0],p[1],p[2]);
    }));
    return mesh(new THREE.TubeGeometry(curve,20,r,7),toon(color));
  }
  function gemMesh(color,size,emissive){
    return mesh(new THREE.OctahedronGeometry(size),
      new THREE.MeshStandardMaterial({color:color,emissive:emissive||color,
        emissiveIntensity:0.85,roughness:0.22,metalness:0.1}));
  }
  function bow(c1,c2,s){
    var b=new THREE.Group();
    [-1,1].forEach(function(sd){
      var wing=panel(0.15,0.105,c1,c2,2.2);
      wing.position.set(0.015*sd,0.02,0);
      wing.rotation.z=sd*1.95;wing.rotation.y=sd*0.25;b.add(wing);
      var tail=panel(0.16,0.052,c2,c1,1.6);
      tail.position.set(0.035*sd,-0.01,-0.012);
      tail.rotation.z=sd*0.28;b.add(tail);
    });
    b.add(tSph(0.030,silver,0,0,0.018));
    var bg=gemMesh(azure,0.024,0x1d4ed8);bg.position.z=0.035;b.add(bg);
    b.scale.setScalar(s||1);
    return b;
  }
  var flow=[];
  function addFlow(obj,phase,k){
    flow.push({obj:obj,phase:phase,k:k==null?1:k,
      baseX:obj.rotation.x,baseZ:obj.rotation.z});
  }

  var hips=new THREE.Group();hips.position.y=0.98;g.add(hips);
  /* ===== 腿：白過膝襪＋黑鞋（圓潤貓腿） ===== */
  function leg(side){
    var pivot=new THREE.Group();pivot.position.set(0.110*side,0,0);
    pivot.add(tSph(0.095,fur,0,-0.03,0,1,0.9,0.95));              /* 毛茸茸大腿根 */
    pivot.add(tCyl(0.082,0.066,0.42,white,0,-0.24,0,14));         /* 過膝襪上段 */
    pivot.add(tCyl(0.087,0.084,0.046,white,0,-0.152,0,14));       /* 襪口白蕾絲 */
    for(var li=0;li<8;li++){var la=li/8*TAU;pivot.add(tSph(0.016,white,Math.sin(la)*0.086,-0.132,Math.cos(la)*0.086,1,0.75,1));}
    pivot.add(tCyl(0.084,0.083,0.016,azure,0,-0.185,0,14));
    var sockBow=bow(navy,navyLight,0.42);
    sockBow.position.set(0.052*side,-0.17,0.062);sockBow.rotation.y=side*0.5;
    pivot.add(sockBow);
    var shin=new THREE.Group();shin.position.set(0,-0.46,0);pivot.add(shin);
    shin.add(tSph(0.062,white,0,0,0));                            /* 膝蓋（襪） */
    shin.add(tCyl(0.066,0.050,0.38,white,0,-0.19,0,14));          /* 小腿襪 */
    shin.add(piping([[0,-0.03,0.064],[0,-0.19,0.056],[0,-0.35,0.048]],0.0035,0xb9c6e4));
    /* 黑圓頭鞋＋鞋帶＋藍寶石鞋扣 */
    var foot=tSph(0.088,black,0,-0.445,0.052,0.78,0.48,1.45);shin.add(foot);
    shin.add(mesh(new THREE.BoxGeometry(0.11,0.024,0.055),toon(0x23242e),0,-0.415,0.058));
    var buckle=gemMesh(0xf6c453,0.020,0xd97706);buckle.position.set(0,-0.405,0.09);buckle.scale.set(1.25,0.8,0.6);shin.add(buckle);
    shin.add(mesh(new THREE.BoxGeometry(0.105,0.024,0.27),toon(0x0c0d12),0,-0.488,0.048));
    hips.add(pivot);return {pivot:pivot,shin:shin};
  }
  var legLObj=leg(-1),legRObj=leg(1);
  var legL=legLObj.pivot,legR=legRObj.pivot;

  /* ===== 深藍百褶裙：褶襇幾何＋深淺交替色＋裙襬小白點 ===== */
  var skirt=new THREE.Group();hips.add(skirt);
  (function pleatedSkirt(){
    var rings=6,segs=84,positions=[],colors=[],indices=[];
    var cA=new THREE.Color(0x27388a),cB=new THREE.Color(0x141f57),
        cC=new THREE.Color(0x3d55b8),tmp=new THREE.Color();
    for(var ri=0;ri<=rings;ri++){
      var t=ri/rings;
      var y=0.15-t*0.44;
      var baseR=0.205+t*t*0.20;
      for(var si=0;si<=segs;si++){
        var a=si/segs*TAU;
        var pleat=Math.cos(a*14);
        var r=baseR+pleat*0.018*t;
        positions.push(Math.sin(a)*r,y+Math.abs(pleat)*0.008*t,Math.cos(a)*r*0.92);
        tmp.copy(cB).lerp(cA,0.5+0.5*pleat);
        if(t>0.82)tmp.lerp(cC,(t-0.82)*2.2);
        colors.push(tmp.r,tmp.g,tmp.b);
      }
    }
    for(var ri2=0;ri2<rings;ri2++)for(var si2=0;si2<segs;si2++){
      var p0=ri2*(segs+1)+si2,p1=p0+1,p2=p0+segs+1,p3=p2+1;
      indices.push(p0,p2,p1,p1,p2,p3);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    skirt.add(mesh(geo,toonVC(THREE.DoubleSide)));
    for(var di=0;di<14;di++){
      var da=di/14*TAU+0.22;
      var dot=tSph(0.012,0xdfe9ff,Math.sin(da)*0.39,-0.235,Math.cos(da)*0.36,1,1,0.5);
      dot.material=new THREE.MeshBasicMaterial({color:0xdfe9ff,transparent:true,opacity:0.85});
      dot.userData.noShadow=true;skirt.add(dot);
    }
  })();
  var skirtTrim=tTorus(0.205,0.020,navyDeep,0,0.165,0);hips.add(skirtTrim);
  (function skirtLace(){
    for(var li2=0;li2<20;li2++){
      var la2=li2/20*TAU;
      skirt.add(tSph(0.030,white,Math.sin(la2)*0.398,-0.272,Math.cos(la2)*0.366,1,0.72,1));
    }
    var goldLine=tTorus(0.392,0.008,gold,0,-0.232,0);goldLine.scale.set(1,0.92,1);skirt.add(goldLine);
    [-0.5,0,0.5].forEach(function(sa){
      var st=gemMesh(0xf6c453,0.026,0xd97706);
      st.position.set(Math.sin(sa)*0.40,-0.20,Math.cos(sa)*0.37);st.scale.y=1.4;skirt.add(st);
    });
  })();

  /* ===== 長尾巴：三節鏈，深藍灰毛＋深藍條紋＋白尾尖 =====
     tails[0]/tails[1] 沿用舊動畫的彈簧跟隨（速度越快尾巴揚得越高），
     第三節在 tick 裡加待機慢搖的波浪。 */
  var tailBase=new THREE.Group();tailBase.position.set(0.03,0.02,-0.19);hips.add(tailBase);
  var tail1=new THREE.Group();tail1.rotation.y=0.58;tailBase.add(tail1);
  tail1.add(tSph(0.118,fur,0,0,-0.06,1,0.95,1.15));
  var t1c=tCyl(0.082,0.098,0.30,fur,0,-0.035,-0.17,12);t1c.rotation.x=1.72;tail1.add(t1c);
  var tail2=new THREE.Group();tail2.position.set(0,-0.07,-0.30);tail1.add(tail2);
  tail2.add(tSph(0.098,fur,0,0,-0.03));
  var t2c=tCyl(0.070,0.084,0.30,fur,0,0.045,-0.13,12);t2c.rotation.x=-1.95;tail2.add(t2c);
  var stripe=tTorus(0.078,0.016,furDark,0,0.055,-0.155);stripe.rotation.x=0.62;tail2.add(stripe);
  var tail3=new THREE.Group();tail3.position.set(0,0.115,-0.245);tail2.add(tail3);
  tail3.add(tSph(0.088,fur,0,0.01,-0.02));
  var t3c=tCyl(0.048,0.068,0.26,fur,0,0.085,-0.075,12);t3c.rotation.x=-2.35;tail3.add(t3c);
  tail3.add(tSph(0.082,furLight,0,0.165,-0.12,1,1.2,1));
  var tails=[tail1,tail2];

  /* ===== 軀幹：深藍背心洋裝＋白襯衫前襟＋紅寶石墜飾 ===== */
  var torso=new THREE.Group();torso.position.y=0.14;hips.add(torso);
  var profile=[[0.205,-0.06],[0.218,0.02],[0.192,0.16],[0.186,0.28],
               [0.202,0.40],[0.188,0.50],[0.132,0.58],[0.072,0.62]]
    .map(function(p){return new THREE.Vector2(p[0],p[1])});
  var bodiceGeo=new THREE.LatheGeometry(profile,26);
  vgrad(bodiceGeo,navyLight,navyDeep,0.62,-0.06);
  var bodice=mesh(bodiceGeo,toonVC());bodice.scale.z=0.80;torso.add(bodice);
  /* 白襯衫 V 形前襟 */
  (function shirtFront(){
    var s=new THREE.Shape();
    s.moveTo(-0.082,0);s.lineTo(0.082,0);
    s.quadraticCurveTo(0.066,-0.22,0.014,-0.40);
    s.lineTo(-0.014,-0.40);
    s.quadraticCurveTo(-0.066,-0.22,-0.100,0);
    var geo=new THREE.ShapeGeometry(s,8);
    var pos=geo.attributes.position;
    for(var i=0;i<pos.count;i++){
      var px=pos.getX(i);
      pos.setZ(i,-px*px*2.2);
    }
    geo.computeVertexNormals();
    vgrad(geo,white,shirtShade,0,-0.40);
    var m=mesh(geo,toonVC(THREE.DoubleSide),0,0.575,0.152);
    m.rotation.x=-0.05;torso.add(m);
  })();
  torso.add(piping([[-0.108,0.565,0.132],[-0.055,0.40,0.158],[-0.010,0.24,0.146]],0.009,gold));
  torso.add(piping([[0.108,0.565,0.132],[0.055,0.40,0.158],[0.010,0.24,0.146]],0.009,gold));
  [0.30,0.20].forEach(function(by){
    torso.add(tSph(0.016,silver,0,by,0.152,1,1,0.55));
  });
  /* 白襯衫領子＋小領結 */
  [-1,1].forEach(function(sd){
    var col=panel(0.12,0.095,white,shirtShade,2.6);
    col.position.set(0.062*sd,0.615,0.095);
    col.rotation.z=sd*0.55;col.rotation.y=sd*0.35;col.rotation.x=-0.25;
    torso.add(col);
  });
  var neckBow=bow(navy,azure,0.44);
  neckBow.position.set(0,0.60,0.150);torso.add(neckBow);
  /* 脖子（毛）＋紅寶石墜飾 */
  torso.add(tCyl(0.058,0.066,0.16,fur,0,0.62,0,12));
  torso.add(piping([[-0.055,0.63,0.045],[0,0.56,0.095],[0.055,0.63,0.045]],0.0045,silver));
  var gem=gemMesh(ruby,0.046,0xa1122a);
  gem.position.set(0,0.515,0.175);gem.scale.y=1.3;torso.add(gem);
  var gemRing=tTorus(0.052,0.009,gold,0,0.515,0.175);
  torso.add(tSph(0.027,gold,0,0.435,0.168,1,0.92,1));
  torso.add(tSph(0.010,0x92400e,0,0.418,0.188));
  gemRing.rotation.x=0;torso.add(gemRing);

  /* ===== 小斗篷：深藍漸層披風＋白毛領＋金扣（cape 樞紐隨速度飄） ===== */
  var cape=new THREE.Group();cape.position.set(0,0.54,-0.13);torso.add(cape);
  var cloak=panel(0.70,0.56,navy,azure,0.85);
  cloak.position.z=-0.045;cloak.rotation.x=0.10;cape.add(cloak);
  var cloakTrim=panel(0.735,0.59,white,0xdfe8fb,0.85);
  cloakTrim.position.set(0,-0.008,-0.062);cloakTrim.rotation.x=0.10;cape.add(cloakTrim);
  var cloakIn=panel(0.60,0.46,navyLight,0x7db4ff,0.9);
  cloakIn.position.set(0,-0.02,-0.065);cloakIn.rotation.x=0.13;cape.add(cloakIn);
  var cloakGems=[];
  [-1,1].forEach(function(sd){
    var clasp=tSph(0.030,gold,0.185*sd,0.02,0.03,1,1,0.6);cape.add(clasp);
    var cg=gemMesh(azure,0.020,0x1d4ed8);cg.position.set(0.185*sd,0.02,0.052);cape.add(cg);
    cloakGems.push(cg);
  });
  var furCollar=tTorus(0.168,0.056,white,0,0.545,-0.01);
  furCollar.scale.set(1,0.88,1);furCollar.rotation.x=Math.PI/2-0.28;torso.add(furCollar);
  for(var ci=0;ci<16;ci++){
    var ca=ci/16*TAU;
    torso.add(tSph(0.042,white,Math.sin(ca)*0.175,0.545+Math.cos(ca)*0.030,Math.cos(ca)*0.148-0.01,1,0.85,1));
  }
  [-1,1].forEach(function(sd){
    torso.add(piping([[0.16*sd,0.52,0.10],[0.205*sd,0.34,0.115],[0.20*sd,0.14,0.09],[0.16*sd,0.0,0.05]],0.034,white));
  });
  /* 腰後蝴蝶結＋雙飄帶（跟隨速度擺動） */
  var backBow=bow(navy,navyLight,1.0);
  backBow.position.set(0,0.20,-0.21);backBow.rotation.y=Math.PI;hips.add(backBow);
  [[-1,navy,azure],[1,navyLight,0x7db4ff]].forEach(function(p,i){
    var rib=new THREE.Group();rib.position.set(0.08*p[0],0.18,-0.22);
    var rp=panel(0.50,0.09,p[1],p[2],1.1);
    rp.rotation.x=0.10;rib.add(rp);
    rib.rotation.z=p[0]*0.14;
    hips.add(rib);addFlow(rib,i*1.9,0.8);
  });

  /* ===== 手臂：白泡泡袖＋毛茸茸手臂＋小貓掌 ===== */
  function arm(side){
    var pivot=new THREE.Group();pivot.position.set(0.228*side,0.47,0);
    pivot.add(tSph(0.072,fur,0,0.01,0,1,0.92,0.95));
    var puff=tSph(0.088,navy,0.014*side,-0.05,0,1,1.12,1);pivot.add(puff);
    pivot.add(tCyl(0.070,0.064,0.10,white,0.010*side,-0.145,0,14));
    pivot.add(tTorus(0.066,0.014,gold,0.010*side,-0.19,0));
    pivot.add(tCyl(0.056,0.050,0.18,fur,0,-0.21,0,12));
    var fore=new THREE.Group();fore.position.set(0,-0.28,0);pivot.add(fore);
    fore.add(tSph(0.050,fur,0,0,0));
    fore.add(tCyl(0.050,0.046,0.19,fur,0,-0.095,0,12));
    /* 白貓掌：圓掌＋粉紅肉墊＋指縫線 */
    var paw=tSph(0.082,fur,0,-0.225,0.008,1,0.92,1.05);fore.add(paw);
    var pad=tSph(0.034,pink,0,-0.245,0.068,1.15,0.85,0.45);fore.add(pad);
    [-0.028,0,0.028].forEach(function(tx){
      fore.add(tSph(0.013,pinkDeep,tx,-0.185,0.072,1,1.25,0.45));
    });
    fore.add(tTorus(0.047,0.006,silver,0,-0.165,0));
    pivot.rotation.z=0.13*side;
    torso.add(pivot);return {pivot:pivot,fore:fore};
  }
  var armLObj=arm(-1),armRObj=arm(1);
  var armL=armLObj.pivot,armR=armRObj.pivot;

  /* ===== 武器：炎嵐雙生劍（火風雙屬性華麗長劍） ===== */
  var sword=new THREE.Group();sword.position.set(0,-0.235,0.01);
  var bladeShape=new THREE.Shape();
  bladeShape.moveTo(-0.072,0);
  bladeShape.lineTo(0.072,0);
  bladeShape.quadraticCurveTo(0.078,0.72,0.046,1.06);
  bladeShape.quadraticCurveTo(0.03,1.24,0,1.36);
  bladeShape.quadraticCurveTo(-0.052,1.16,-0.064,0.8);
  bladeShape.quadraticCurveTo(-0.072,0.4,-0.072,0);
  var bladeGeo=new THREE.ExtrudeGeometry(bladeShape,
    {depth:0.03,bevelEnabled:true,bevelThickness:0.014,bevelSize:0.014,bevelSegments:2,curveSegments:10});
  bladeGeo.translate(0,0,-0.015);
  var blade=new THREE.Mesh(bladeGeo,
    new THREE.MeshPhongMaterial({color:0xf4fbff,shininess:110,specular:0xdff4ff,
      emissive:0x1f8fa8,emissiveIntensity:0.6}));
  blade.position.y=0.18;blade.castShadow=true;sword.add(blade);
  var coreShape=new THREE.Shape();
  coreShape.moveTo(-0.02,0);coreShape.lineTo(0.02,0);
  coreShape.quadraticCurveTo(0.022,0.6,0.01,1.02);
  coreShape.quadraticCurveTo(0.004,1.12,0,1.18);
  coreShape.quadraticCurveTo(-0.012,1.0,-0.018,0.55);
  coreShape.quadraticCurveTo(-0.02,0.25,-0.02,0);
  var coreGeo=new THREE.ExtrudeGeometry(coreShape,
    {depth:0.052,bevelEnabled:false,curveSegments:8});
  coreGeo.translate(0,0,-0.026);
  var bladeCore=new THREE.Mesh(coreGeo,
    new THREE.MeshBasicMaterial({color:0x2dd4bf,transparent:true,opacity:0.55}));
  bladeCore.position.y=0.22;sword.add(bladeCore);
  var bladeGems=[],guardWings=[],guardGems=[];
  [[-0.045,0xff7b1c],[0.045,0x14b8a6]].forEach(function(p){
    var bg=gemMesh(p[1],0.032,p[1]);bg.position.set(p[0],0.3,0.035);sword.add(bg);
    var bg2=gemMesh(p[1],0.032,p[1]);bg2.position.set(p[0],0.3,-0.035);sword.add(bg2);
    bladeGems.push(bg,bg2);
  });
  [-1,1].forEach(function(sd){
    var wing=tCone(0.068,0.30,silver,0.155*sd,0.2,0,8);
    wing.scale.z=0.42;wing.rotation.z=-1.18*sd;sword.add(wing);
    var wing2=tCone(0.05,0.22,navy,0.125*sd,0.12,0,8);
    wing2.scale.z=0.42;wing2.rotation.z=-1.45*sd;sword.add(wing2);
    guardWings.push(wing,wing2);
    var wg=gemMesh(sd<0?0xff7b1c:0x2dd4bf,0.038,sd<0?0xff5a00:0x0d9488);
    wg.position.set(0.27*sd,0.27,0);sword.add(wg);
    guardGems.push(wg);
  });
  var guardGem=gemMesh(azure,0.062,0x1d4ed8);
  guardGem.position.set(0,0.15,0);guardGem.scale.z=0.7;sword.add(guardGem);
  sword.add(tCyl(0.055,0.07,0.07,silver,0,0.13,0,10));
  sword.add(tCyl(0.034,0.034,0.25,navyDeep,0,0,0,10));
  [-0.08,0,0.08].forEach(function(ry,i){
    var ring=tTorus(0.037,0.011,i===1?azure:silver,0,ry,0);sword.add(ring);
  });
  sword.add(tSph(0.052,silver,0,-0.155,0));
  [[-1,0xff7b1c],[1,0x14b8a6]].forEach(function(p){
    var drop=tCone(0.04,0.13,p[1],0.055*p[0],-0.22,0,8);
    drop.rotation.x=Math.PI;drop.rotation.z=0.35*p[0];sword.add(drop);
  });
  var ribbons=[];
  [[-1,navy,azure],[1,azure,0x7db4ff]].forEach(function(p){
    var rp=new THREE.Group();rp.position.set(0.045*p[0],-0.17,0);
    var strip=panel(0.30,0.062,p[1],p[2],1.2);
    rp.add(strip);
    rp.rotation.z=0.22*p[0];
    sword.add(rp);ribbons.push(rp);
  });
  sword.scale.setScalar(0.95);
  /* ===== 9 把代表武器模型：每把外觀、握持都不同 =====
     weaponR 掛右前臂（揮砍樞紐）、weaponL 掛左前臂（副手短劍／弓）、
     orbFloat 掛軀幹（法器浮空水晶球）、scabbard 掛左腰（太刀刀鞘）。
     切換武器只切換顯示與發光材質，姿勢動畫共用骨架。 */
  var weaponR=new THREE.Group();weaponR.position.set(0,-0.235,0.01);
  weaponR.rotation.x=Math.PI/2.15;
  armRObj.fore.add(weaponR);
  weaponR.add(sword);
  var weaponL=new THREE.Group();weaponL.position.set(0,-0.235,0.01);
  armLObj.fore.add(weaponL);
  function bladeMesh(w,len,color,glow,curve){
    var sh=new THREE.Shape(),cv=curve||0;
    sh.moveTo(-w,0);sh.lineTo(w,0);
    sh.quadraticCurveTo(w+cv,len*0.62,w*0.55+cv,len*0.86);
    sh.quadraticCurveTo(w*0.3+cv,len*0.96,cv,len);
    sh.quadraticCurveTo(-w*0.55+cv*0.6,len*0.88,-w*0.85,len*0.55);
    sh.quadraticCurveTo(-w,len*0.3,-w,0);
    var geo=new THREE.ExtrudeGeometry(sh,{depth:0.028,bevelEnabled:true,
      bevelThickness:0.012,bevelSize:0.012,bevelSegments:2,curveSegments:10});
    geo.translate(0,0,-0.014);
    return mesh(geo,new THREE.MeshPhongMaterial({color:color,shininess:110,
      specular:0xdff4ff,emissive:glow,emissiveIntensity:0.6}));
  }
  function gripParts(g,guardColor,gripColor,gemColor,guardW){
    var guard=tCone(0.055,guardW||0.34,guardColor,0,0.16,0,8);
    guard.scale.z=0.45;guard.rotation.z=Math.PI/2;g.add(guard);
    g.add(tCyl(0.032,0.032,0.24,gripColor,0,0,0,10));
    [-0.07,0.02].forEach(function(ry){g.add(tTorus(0.035,0.01,silver,0,ry,0));});
    var pom=gemMesh(gemColor,0.045,gemColor);pom.position.y=-0.16;g.add(pom);
  }
  var weaponModels={dual:sword};
  var weaponGlowMats={dual:blade.material};
  /* 風・雙短劍：右手正握、左手反握，短寬弧刃＋青色寶石 */
  (function(){
    function dagger(){
      var g=new THREE.Group();
      var b=bladeMesh(0.085,0.78,0xd9fbe8,0x14b8a6,0.1);b.position.y=0.17;g.add(b);
      gripParts(g,0x0d9488,0x134e4a,0x2dd4bf,0.3);
      var rib=panel(0.24,0.05,0x0d9488,0x99f6e4,1.2);
      rib.position.set(0.04,-0.15,0);rib.rotation.z=0.3;g.add(rib);
      g.userData.blade=b;return g;
    }
    var dR=dagger();dR.visible=false;weaponR.add(dR);
    var dL=dagger();dL.visible=false;
    dL.rotation.x=Math.PI*0.92;dL.rotation.z=0.25;weaponL.add(dL);
    weaponModels.daggers=[dR,dL];
    weaponGlowMats.daggers=dR.userData.blade.material;
  })();
  /* 火・雙手大劍：寬厚巨刃、長握把、熔岩核心 */
  (function(){
    var g=new THREE.Group();
    var b=bladeMesh(0.16,1.55,0xffe3c2,0xff5a00,0);b.position.y=0.24;g.add(b);
    var core=tCyl(0.022,0.035,1.25,0xff7b1c,0,0.9,0,8);
    core.material=new THREE.MeshBasicMaterial({color:0xff8c1a,transparent:true,opacity:0.85});
    g.add(core);
    gripParts(g,0x9a3412,0x431407,0xffd166,0.52);
    [-1,1].forEach(function(sd){
      var horn=tCone(0.06,0.3,0xf59e0b,0.26*sd,0.22,0,8);
      horn.scale.z=0.45;horn.rotation.z=-0.9*sd;g.add(horn);
    });
    g.scale.setScalar(1.02);g.visible=false;weaponR.add(g);
    weaponModels.greatsword=g;weaponGlowMats.greatsword=b.material;
  })();
  /* 冰・長槍：長槍桿＋冰晶槍頭＋雪花護手，握點在槍桿下段 */
  (function(){
    var g=new THREE.Group();
    g.add(tCyl(0.03,0.034,2.05,0x1e3a5f,0,0.55,0,10));
    [-0.3,0.25,0.8].forEach(function(ry){g.add(tTorus(0.037,0.011,silver,0,ry,0));});
    var tip=mesh(new THREE.ConeGeometry(0.085,0.62,6),
      new THREE.MeshPhongMaterial({color:0xe0f2fe,shininess:120,specular:0xffffff,
        emissive:0x38bdf8,emissiveIntensity:0.75}));
    tip.position.y=1.86;g.add(tip);
    var tipGem=gemMesh(0x38bdf8,0.06,0x0284c7);tipGem.position.y=1.52;g.add(tipGem);
    [-1,1].forEach(function(sd){
      var wing=tCone(0.055,0.3,0xbae6fd,0.13*sd,1.42,0,6);
      wing.scale.z=0.4;wing.rotation.z=-1.25*sd;g.add(wing);
      var rib=panel(0.34,0.055,0x0369a1,0x7dd3fc,1.3);
      rib.position.set(0.05*sd,1.38,0);rib.rotation.z=0.28*sd;g.add(rib);
    });
    var butt=gemMesh(0xa5f3fc,0.045,0x38bdf8);butt.position.y=-0.52;g.add(butt);
    g.visible=false;weaponR.add(g);
    weaponModels.spear=g;weaponGlowMats.spear=tip.material;
  })();
  /* 雷・太刀：細長微彎刀身、圓鍔、纏繩握把＋左腰刀鞘 */
  (function(){
    var g=new THREE.Group();
    var b=bladeMesh(0.045,1.3,0xfef9c3,0xfacc15,0.16);b.position.y=0.2;g.add(b);
    var tsuba=tCyl(0.11,0.11,0.03,gold,0,0.17,0,18);g.add(tsuba);
    g.add(tCyl(0.034,0.034,0.3,0x3b0764,0,0,0,10));
    [-0.09,-0.02,0.05].forEach(function(ry){g.add(tTorus(0.037,0.009,0xa855f7,0,ry,0));});
    var pom=gemMesh(0xfacc15,0.04,0xfacc15);pom.position.y=-0.19;g.add(pom);
    g.visible=false;weaponR.add(g);
    weaponModels.katana=g;weaponGlowMats.katana=b.material;
  })();
  var scabbard=new THREE.Group();
  (function(){
    var tube=tCyl(0.045,0.038,0.95,0x2e1065,0,0,0,10);scabbard.add(tube);
    scabbard.add(tTorus(0.048,0.012,gold,0,0.42,0));
    scabbard.add(tTorus(0.042,0.01,0xa855f7,0,-0.4,0));
    var sg=gemMesh(0xfacc15,0.035,0xfacc15);sg.position.set(0,0.2,0.05);scabbard.add(sg);
    scabbard.position.set(-0.3,-0.02,-0.05);
    scabbard.rotation.z=1.15;scabbard.rotation.x=0.25;
    scabbard.visible=false;hips.add(scabbard);
  })();
  /* 水・法器：浮空水晶球＋金環＋環繞小水滴（掛軀幹，不握在手上） */
  var orbFloat=new THREE.Group();orbFloat.position.set(0.46,0.82,0.12);
  var orbSpin=new THREE.Group();orbFloat.add(orbSpin);
  (function(){
    var ball=mesh(new THREE.SphereGeometry(0.17,24,18),
      new THREE.MeshPhongMaterial({color:0x60a5fa,transparent:true,opacity:0.72,
        shininess:140,specular:0xffffff,emissive:0x2563eb,emissiveIntensity:0.65}));
    orbSpin.add(ball);
    var core=mesh(new THREE.OctahedronGeometry(0.085),
      new THREE.MeshStandardMaterial({color:0xbfdbfe,emissive:0x3b82f6,
        emissiveIntensity:1.5,roughness:0.2}));
    orbSpin.add(core);
    var ring=mesh(new THREE.TorusGeometry(0.25,0.022,10,36),toon(gold));
    ring.rotation.x=Math.PI/2.4;orbSpin.add(ring);
    var ring2=mesh(new THREE.TorusGeometry(0.29,0.013,8,36),toon(silver));
    ring2.rotation.x=Math.PI/1.7;ring2.rotation.y=0.6;orbSpin.add(ring2);
    for(var i=0;i<3;i++){
      var a=i/3*TAU;
      var drop=mesh(new THREE.SphereGeometry(0.045,12,10),
        new THREE.MeshStandardMaterial({color:0x93c5fd,emissive:0x2563eb,
          emissiveIntensity:1.1,roughness:0.2}));
      drop.position.set(Math.cos(a)*0.3,Math.sin(a*2)*0.06,Math.sin(a)*0.3);
      drop.scale.y=1.35;orbSpin.add(drop);
    }
    orbFloat.visible=false;torso.add(orbFloat);
    weaponModels.orb=orbFloat;weaponGlowMats.orb=ball.material;
  })();
  /* 草・長弓：左手持弓，彎曲弓臂＋弓弦＋葉飾，箭在拉弓時出現 */
  var bowArrow=null;
  (function(){
    var g=new THREE.Group();
    var limbMat=toon(0x5b3a1e);
    [-1,1].forEach(function(sd){
      var limb=mesh(new THREE.TorusGeometry(0.62,0.035,8,20,1.5),limbMat,0,0,0);
      limb.rotation.z=sd>0?-0.35:Math.PI+0.35;
      limb.position.y=sd*0.08;g.add(limb);
      var tipG=gemMesh(0x22c55e,0.04,0x16a34a);
      tipG.position.set(0.1,sd*0.72,0);g.add(tipG);
      var leaf=panel(0.2,0.07,0x16a34a,0x86efac,1.6);
      leaf.position.set(0.16,sd*0.42,0);leaf.rotation.z=sd*0.9;g.add(leaf);
    });
    g.add(tCyl(0.042,0.042,0.22,0x14532d,0,0,0,10));
    var centerGem=gemMesh(0x4ade80,0.055,0x16a34a);
    centerGem.position.set(0.05,0,0);g.add(centerGem);
    var string=mesh(new THREE.CylinderGeometry(0.006,0.006,1.42,5),
      new THREE.MeshBasicMaterial({color:0xfef9c3}),0.1,0,0);
    g.add(string);
    bowArrow=new THREE.Group();
    var shaft=tCyl(0.014,0.014,0.85,0x8a5a33,0,0,0,7);
    shaft.rotation.z=Math.PI/2;bowArrow.add(shaft);
    var head2=tCone(0.035,0.14,0x4ade80,0.48,0,0,7);
    head2.rotation.z=-Math.PI/2;bowArrow.add(head2);
    [-1,1].forEach(function(sd){
      var fl=panel(0.14,0.05,0x16a34a,0xbbf7d0,1.4);
      fl.position.set(-0.36,0,0.02*sd);fl.rotation.z=1.35;fl.rotation.y=sd*0.7;
      bowArrow.add(fl);
    });
    bowArrow.position.set(0.1,0,0);bowArrow.visible=false;g.add(bowArrow);
    g.rotation.x=0.15;g.visible=false;weaponL.add(g);
    weaponModels.bow=g;weaponGlowMats.bow=centerGem.material;
  })();
  /* 岩・大錘：長柄＋巨大石錘頭＋熔紋寶石 */
  (function(){
    var g=new THREE.Group();
    g.add(tCyl(0.036,0.042,1.35,0x5b3a1e,0,0.42,0,10));
    [-0.12,0.05,0.55].forEach(function(ry){g.add(tTorus(0.045,0.012,0x78716c,0,ry,0));});
    var headG2=new THREE.Group();headG2.position.y=1.18;g.add(headG2);
    var stoneMat=new THREE.MeshStandardMaterial({color:0x8a7a68,roughness:0.95,
      emissive:0xb45309,emissiveIntensity:0.35,flatShading:true});
    var head3=mesh(new THREE.DodecahedronGeometry(0.34,0),stoneMat,0,0,0);
    head3.scale.set(1.35,1,1);headG2.add(head3);
    [-1,1].forEach(function(sd){
      var cap=mesh(new THREE.CylinderGeometry(0.24,0.28,0.14,8),toon(0x57534e),0.44*sd,0,0);
      cap.rotation.z=Math.PI/2;headG2.add(cap);
      var spike=tCone(0.07,0.22,0xa8a29e,0.58*sd,0,0,6);
      spike.rotation.z=-Math.PI/2*sd;headG2.add(spike);
    });
    var crack=gemMesh(0xf59e0b,0.09,0xd97706);crack.position.set(0,0.1,0.3);headG2.add(crack);
    var pom2=tSph(0.055,0x57534e,0,-0.3,0);g.add(pom2);
    g.visible=false;weaponR.add(g);
    weaponModels.hammer=g;weaponGlowMats.hammer=stoneMat;
  })();
  /* 光・聖錘權杖：金柄＋聖光錘頭＋星星寶石＋小翅膀 */
  (function(){
    var g=new THREE.Group();
    g.add(tCyl(0.032,0.036,1.15,gold,0,0.4,0,10));
    [-0.1,0.12,0.62].forEach(function(ry){g.add(tTorus(0.04,0.011,white,0,ry,0));});
    var headG3=new THREE.Group();headG3.position.y=1.08;g.add(headG3);
    var maceMat=new THREE.MeshStandardMaterial({color:0xfde68a,roughness:0.3,
      metalness:0.55,emissive:0xf59e0b,emissiveIntensity:0.55});
    var ball2=mesh(new THREE.SphereGeometry(0.21,20,16),maceMat,0,0,0);
    ball2.scale.set(1.25,0.95,0.95);headG3.add(ball2);
    for(var i=0;i<6;i++){
      var a=i/6*TAU;
      var fl2=tCone(0.055,0.24,white,Math.cos(a)*0.27,Math.sin(a)*0.2,0,6);
      fl2.rotation.z=a-Math.PI/2;headG3.add(fl2);
    }
    [-1,1].forEach(function(sd){
      var wing=panel(0.34,0.13,white,0xfde68a,1.2);
      wing.position.set(0.2*sd,0.12,-0.05);wing.rotation.z=sd*1.9;headG3.add(wing);
    });
    var star=gemMesh(0xfff7d6,0.1,0xfbbf24);star.position.y=0.34;star.scale.y=1.5;headG3.add(star);
    var pom3=gemMesh(0xfbbf24,0.045,0xf59e0b);pom3.position.y=-0.24;g.add(pom3);
    g.visible=false;weaponR.add(g);
    weaponModels.mace=g;weaponGlowMats.mace=maceMat;
  })();
  var curWeaponType="dual";
  function setWeaponType(type){
    curWeaponType=type||"dual";
    Object.keys(weaponModels).forEach(function(k){
      var m=weaponModels[k];
      if(Array.isArray(m))m.forEach(function(o){o.visible=(k===curWeaponType);});
      else m.visible=(k===curWeaponType);
    });
    scabbard.visible=(curWeaponType==="katana");
    if(bowArrow)bowArrow.visible=false;
  }

  /* ===== 頭部：大圓貓臉 ===== */
  var headG=new THREE.Group();headG.position.y=0.66;torso.add(headG);
  var headR=0.30,headSX=1.08,headSY=0.94,headSZ=0.96,headCY=0.20;
  var head=mesh(new THREE.SphereGeometry(headR,40,30),toon(fur),0,headCY,0);
  head.scale.set(headSX,headSY,headSZ);
  head.material.emissive=new THREE.Color(0x36436b);head.material.emissiveIntensity=0.45;
  headG.add(head);
  /* 臉頰毛尖（兩側小尖角，讓臉型更像貓） */
  [-1,1].forEach(function(sd){
    var cheek=tCone(0.085,0.20,fur,0.30*sd,0.10,0.02,10);
    cheek.scale.z=0.55;cheek.rotation.z=sd*1.95;headG.add(cheek);
    var cheek2=tCone(0.065,0.16,furLight,0.295*sd,0.20,0.03,10);
    cheek2.scale.z=0.55;cheek2.rotation.z=sd*2.25;headG.add(cheek2);
  });
  [-1,1].forEach(function(sd){
    headG.add(tSph(0.115,fur,0.265*sd,0.03,0.09,1,0.85,0.8));
    headG.add(tSph(0.090,furLight,0.285*sd,0.13,0.06,1,0.9,0.75));
    headG.add(tSph(0.075,fur,0.24*sd,-0.06,0.13,1,0.8,0.8));
  });
  /* 貓耳：深色外耳＋粉紅內耳＋耳尖小毛，樞紐在耳根（tick 抖動） */
  var ears=[];
  [-1,1].forEach(function(sd){
    var ear=new THREE.Group();ear.position.set(0.195*sd,0.415,-0.01);
    var outer=tCone(0.135,0.36,furDark,0,0.15,0,14);
    outer.scale.z=0.58;ear.add(outer);
    var outer2=tCone(0.115,0.30,fur,0,0.125,0.018,14);
    outer2.scale.z=0.58;ear.add(outer2);
    var inner=tCone(0.082,0.235,pink,0,0.095,0.052,12);
    inner.scale.z=0.4;ear.add(inner);
    var inner2=tCone(0.045,0.14,pinkDeep,0,0.06,0.068,10);
    inner2.scale.z=0.4;ear.add(inner2);
    var tuft=tCone(0.030,0.11,white,0.012*sd,0.36,-0.01,8);
    tuft.rotation.z=-0.25*sd;ear.add(tuft);
    ear.rotation.z=-0.17*sd;
    ear.userData.side=sd;ear.userData.baseZ=-0.17*sd;
    headG.add(ear);ears.push(ear);
  });
  /* 右耳小蝴蝶結（深藍＋湛藍寶石） */
  var earBow=bow(0xe6b355,0xf6d38a,0.62);
  earBow.position.set(0.30,0.40,0.10);earBow.rotation.set(-0.15,0.35,-0.3);
  headG.add(earBow);addFlow(earBow,1.2,0.35);
  var earBowL=bow(0xe6b355,0xf6d38a,0.62);
  earBowL.position.set(-0.30,0.40,0.10);earBowL.rotation.set(-0.15,-0.35,0.3);
  headG.add(earBowL);addFlow(earBowL,2.8,0.35);
  [-1,1].forEach(function(sd){
    headG.add(tSph(0.032,gold,0.315*sd,0.30,0.12,1,0.92,1));
    headG.add(tSph(0.011,0x92400e,0.315*sd,0.282,0.145));
  });
  /* 額頭小毛簇＋藍色挑染 */
  [[-0.055,0.22,fur],[0,0.27,furDark],[0.055,0.22,0x2f4bd8]].forEach(function(p){
    var spike=tCone(0.046,p[1],p[2],p[0],0.485,0.06,8);
    spike.scale.z=0.55;spike.rotation.x=-0.35;spike.rotation.z=-p[0]*2.2;
    headG.add(spike);
  });

  /* 星星睡帽：深藍帽身斜垂右側、白毛邊、金星、白毛球（主視覺招牌） */
  var capGroup=null;
  (function nightcap(){
    var cap=new THREE.Group();capGroup=cap;
    cap.position.set(0.01,0.50,-0.045);
    cap.rotation.set(-0.20,0,-0.16);
    var brim=tTorus(0.265,0.072,white,0,0,0);
    brim.scale.set(1.06,0.94,1);cap.add(brim);
    for(var bi=0;bi<18;bi++){
      var ba=bi/18*TAU;
      cap.add(tSph(0.052,white,Math.sin(ba)*0.285,Math.sin(ba*3)*0.012,Math.cos(ba)*0.255,1,0.85,1));
    }
    var dome=tSph(0.285,navy,0,0.07,-0.01,1.06,0.74,0.96);cap.add(dome);
    var stripe=tTorus(0.272,0.026,white,0,0.115,-0.01);
    stripe.scale.set(1.06,0.94,1);stripe.rotation.x=Math.PI/2-0.35;cap.add(stripe);
    /* 垂尾：往右下彎的帽尖＋白毛球 */
    var droop=[[0.20,0.16,-0.03,0.150],[0.34,0.15,-0.04,0.125],[0.46,0.09,-0.04,0.100],[0.54,0.0,-0.04,0.078]];
    droop.forEach(function(d){cap.add(tSph(d[3],navy,d[0],d[1],d[2],1,0.9,0.95));});
    for(var pi=0;pi<7;pi++){
      var pa=pi/7*TAU;
      cap.add(tSph(0.052,white,0.60+Math.sin(pa)*0.045,-0.075+Math.cos(pa)*0.04,-0.04+Math.sin(pa*2)*0.03));
    }
    cap.add(tSph(0.075,white,0.60,-0.075,-0.04));
    /* 金星徽章 */
    var starShape=new THREE.Shape();
    for(var si=0;si<10;si++){
      var sr=si%2?0.038:0.085,sang=si/10*TAU+Math.PI/2;
      var sx=Math.cos(sang)*sr,sy=Math.sin(sang)*sr;
      if(si===0)starShape.moveTo(sx,sy);else starShape.lineTo(sx,sy);
    }
    starShape.closePath();
    var starGeo=new THREE.ExtrudeGeometry(starShape,{depth:0.025,bevelEnabled:true,bevelThickness:0.008,bevelSize:0.008,bevelSegments:1});
    var starBadge=mesh(starGeo,new THREE.MeshStandardMaterial({color:0xf6c453,emissive:0xd97706,emissiveIntensity:0.45,roughness:0.3,metalness:0.55}),0.17,0.20,0.20);
    starBadge.rotation.set(-0.35,0.25,-0.2);cap.add(starBadge);
    var snow=gemMesh(0xe0f2fe,0.034,0x7dd3fc);
    snow.position.set(-0.22,0.10,0.20);snow.scale.y=1.4;cap.add(snow);
    headG.add(cap);
  })();

  /* 臉部精繪：1024px Canvas（開眼／眨眼兩張，tick 切換） */
  function faceTexture(blink){
    var c=document.createElement("canvas");c.width=1024;c.height=1024;
    var x=c.getContext("2d");
    x.clearRect(0,0,1024,1024);
    /* 白色口鼻與臉頰（柔邊） */
    function softPatch(cx,cy,rx,ry,alpha){
      var gr=x.createRadialGradient(cx,cy,10,cx,cy,rx);
      gr.addColorStop(0,"rgba(250,251,255,"+alpha+")");
      gr.addColorStop(0.72,"rgba(250,251,255,"+(alpha*0.92)+")");
      gr.addColorStop(1,"rgba(250,251,255,0)");
      x.fillStyle=gr;
      x.save();x.translate(cx,cy);x.scale(1,ry/rx);x.translate(-cx,-cy);
      x.beginPath();x.arc(cx,cy,rx,0,TAU);x.fill();x.restore();
    }
    softPatch(512,738,262,196,0.96);
    softPatch(252,668,168,148,0.5);
    softPatch(772,668,168,148,0.5);
    /* 額頭虎斑紋 */
    x.strokeStyle="rgba(24,30,52,.55)";x.lineCap="round";
    [[512,128,512,218,17],[432,140,442,222,14],[592,140,582,222,14]].forEach(function(l){
      x.lineWidth=l[4];
      x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();
    });
    function drawEye(cx,cy,dir){
      x.save();x.translate(cx,cy);x.scale(dir*1.12,1.10);   /* local +x = 眼尾方向 */
      if(blink){
        /* 開心眨眼：∩ 形粗弧＋小睫毛 */
        x.beginPath();
        x.moveTo(-118,34);
        x.quadraticCurveTo(-30,-88,66,-66);
        x.quadraticCurveTo(112,-52,130,6);
        x.strokeStyle="#1b1e33";x.lineWidth=27;x.lineCap="round";x.stroke();
        x.lineWidth=11;
        [[96,-38,128,-66],[52,-62,70,-96]].forEach(function(l){
          x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();
        });
        x.restore();return;
      }
      /* 眼影暈染 */
      var shadow=x.createRadialGradient(0,-105,10,0,-105,180);
      shadow.addColorStop(0,"rgba(110,150,255,.22)");
      shadow.addColorStop(0.6,"rgba(255,170,195,.20)");
      shadow.addColorStop(1,"rgba(255,170,195,0)");
      x.fillStyle=shadow;
      x.beginPath();x.ellipse(0,-88,165,118,0,0,TAU);x.fill();
      /* 眼白：圓杏仁形 */
      function almond(){
        x.beginPath();
        x.moveTo(-128,30);
        x.quadraticCurveTo(-96,-112,16,-130);
        x.quadraticCurveTo(104,-122,132,-24);
        x.quadraticCurveTo(96,92,-8,104);
        x.quadraticCurveTo(-98,98,-128,30);
        x.closePath();
      }
      almond();
      var sclera=x.createLinearGradient(0,-130,0,110);
      sclera.addColorStop(0,"#eef2ff");sclera.addColorStop(0.45,"#ffffff");
      sclera.addColorStop(1,"#ffe9ec");
      x.fillStyle=sclera;x.fill();
      x.save();almond();x.clip();
      /* 虹膜：深海藍→皇家藍→湛藍→亮青 */
      var iris=x.createLinearGradient(0,-140,0,130);
      iris.addColorStop(0,"#06145c");iris.addColorStop(0.30,"#0d2fb0");
      iris.addColorStop(0.62,"#1557e8");iris.addColorStop(0.85,"#1f8fff");
      iris.addColorStop(1,"#4fc4ff");
      x.beginPath();x.ellipse(4,-6,96,128,0,0,TAU);
      x.fillStyle=iris;x.fill();
      x.beginPath();x.ellipse(4,-6,90,124,0,0,TAU);
      x.lineWidth=12;x.strokeStyle="rgba(6,18,80,.85)";x.stroke();
      x.beginPath();x.ellipse(4,8,62,92,0,0,TAU);
      x.lineWidth=8;x.strokeStyle="rgba(140,220,255,.55)";x.stroke();
      /* 放射狀虹膜紋理 */
      x.strokeStyle="rgba(190,235,255,.35)";x.lineWidth=3.5;
      for(var ri=0;ri<16;ri++){
        var ra=ri/16*TAU;
        x.beginPath();
        x.moveTo(4+Math.cos(ra)*40,-6+Math.sin(ra)*62);
        x.lineTo(4+Math.cos(ra)*82,-6+Math.sin(ra)*114);
        x.stroke();
      }
      /* 貓瞳孔：圓潤豎瞳（不嚇人的寬度） */
      var pupil=x.createRadialGradient(4,-10,4,4,-6,80);
      pupil.addColorStop(0,"#141e54");pupil.addColorStop(1,"#04081f");
      x.beginPath();x.ellipse(4,-6,37,80,0,0,TAU);
      x.fillStyle=pupil;x.fill();
      /* 上眼瞼陰影 */
      var lidShade=x.createLinearGradient(0,-140,0,-24);
      lidShade.addColorStop(0,"rgba(8,16,64,.70)");
      lidShade.addColorStop(1,"rgba(8,16,64,0)");
      x.fillStyle=lidShade;
      x.beginPath();x.ellipse(4,-72,94,76,0,0,TAU);x.fill();
      /* 下方水光 */
      var glow=x.createRadialGradient(4,104,4,4,104,74);
      glow.addColorStop(0,"rgba(170,230,255,.55)");
      glow.addColorStop(1,"rgba(200,245,255,0)");
      x.fillStyle=glow;
      x.beginPath();x.ellipse(4,102,68,36,0,0,TAU);x.fill();
      /* 多層高光：大主光＋副光＋小點＋星芒 */
      x.fillStyle="rgba(255,255,255,.98)";
      x.beginPath();x.ellipse(-32,-56,21,27,-0.35,0,TAU);x.fill();
      x.beginPath();x.ellipse(38,50,14,17,0.3,0,TAU);x.fill();
      x.beginPath();x.arc(-52,22,10,0,TAU);x.fill();
      x.beginPath();x.arc(52,-78,7.5,0,TAU);x.fill();
      x.save();x.translate(46,-44);x.rotate(0.4);
      x.beginPath();
      x.moveTo(0,-24);x.quadraticCurveTo(3.5,-3.5,24,0);x.quadraticCurveTo(3.5,3.5,0,24);
      x.quadraticCurveTo(-3.5,3.5,-24,0);x.quadraticCurveTo(-3.5,-3.5,0,-24);
      x.closePath();x.fillStyle="rgba(255,255,255,.92)";x.fill();
      x.restore();
      x.restore();
      /* 下眼線＋下睫毛 */
      x.beginPath();
      x.moveTo(-112,52);
      x.quadraticCurveTo(-34,114,64,100);
      x.quadraticCurveTo(104,86,126,32);
      x.quadraticCurveTo(100,104,44,118);
      x.quadraticCurveTo(-50,122,-112,68);
      x.closePath();
      x.fillStyle="rgba(122,58,72,.60)";x.fill();
      x.strokeStyle="rgba(30,26,48,.85)";x.lineWidth=6;x.lineCap="round";
      [[78,98,96,120],[42,110,52,132],[2,114,4,136]].forEach(function(l){
        x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();
      });
      /* 上眼線：粗、眼尾飛揚 */
      x.beginPath();
      x.moveTo(-134,40);
      x.quadraticCurveTo(-96,-126,16,-146);
      x.quadraticCurveTo(96,-140,138,-42);
      x.quadraticCurveTo(162,-68,180,-104);
      x.quadraticCurveTo(150,-28,126,-10);
      x.quadraticCurveTo(74,-100,-2,-106);
      x.quadraticCurveTo(-88,-94,-118,50);
      x.closePath();
      x.fillStyle="#191426";x.fill();
      x.fillStyle="#191426";
      [[[128,-62],[184,-112],[138,-32]],
       [[112,-92],[158,-150],[122,-62]],
       [[88,-114],[116,-172],[96,-92]]].forEach(function(sp){
        x.beginPath();
        x.moveTo(sp[0][0],sp[0][1]);x.lineTo(sp[1][0],sp[1][1]);x.lineTo(sp[2][0],sp[2][1]);
        x.closePath();x.fill();
      });
      /* 雙眼皮褶線 */
      x.beginPath();
      x.moveTo(-104,-102);
      x.quadraticCurveTo(-22,-176,80,-152);
      x.quadraticCurveTo(116,-138,136,-106);
      x.strokeStyle="rgba(150,90,95,.50)";x.lineWidth=7;x.lineCap="round";x.stroke();
      x.restore();
    }
    function blush(cx,cy){
      var b=x.createRadialGradient(cx,cy,6,cx,cy,104);
      b.addColorStop(0,"rgba(255,110,145,.78)");
      b.addColorStop(0.65,"rgba(255,160,175,.24)");
      b.addColorStop(1,"rgba(255,160,175,0)");
      x.fillStyle=b;
      x.beginPath();x.ellipse(cx,cy,106,58,-0.12,0,TAU);x.fill();
      x.strokeStyle="rgba(255,120,150,.42)";x.lineWidth=6;x.lineCap="round";
      for(var hi=0;hi<3;hi++){
        x.beginPath();
        x.moveTo(cx-46+hi*38,cy+18);
        x.lineTo(cx-24+hi*38,cy-16);
        x.stroke();
      }
    }
    drawEye(284,462,-1);
    drawEye(740,462,1);
    /* 額頭與臉頰星芒（主視覺的閃亮毛感） */
    x.fillStyle="rgba(255,255,255,.95)";
    [[512,252,30],[408,300,19],[624,292,22],[330,596,15],[700,600,15]].forEach(function(sp){
      x.save();x.translate(sp[0],sp[1]);
      x.beginPath();
      x.moveTo(0,-sp[2]);x.quadraticCurveTo(3,-3,sp[2],0);x.quadraticCurveTo(3,3,0,sp[2]);
      x.quadraticCurveTo(-3,3,-sp[2],0);x.quadraticCurveTo(-3,-3,0,-sp[2]);
      x.closePath();x.fill();x.restore();
    });
    blush(196,668);
    blush(828,668);
    /* 鬍鬚根小點 */
    x.fillStyle="rgba(120,110,130,.55)";
    [[408,676],[392,706],[414,732],[616,676],[632,706],[610,732]].forEach(function(p){
      x.beginPath();x.arc(p[0],p[1],5,0,TAU);x.fill();
    });
    /* 粉紅小鼻子：圓潤倒三角＋高光 */
    x.beginPath();
    x.moveTo(462,640);
    x.quadraticCurveTo(512,618,562,640);
    x.quadraticCurveTo(560,688,512,708);
    x.quadraticCurveTo(464,688,462,640);
    x.closePath();
    var noseGrad=x.createLinearGradient(0,634,0,700);
    noseGrad.addColorStop(0,"#ffb3c6");noseGrad.addColorStop(1,"#f2708f");
    x.fillStyle=noseGrad;x.fill();
    x.strokeStyle="rgba(190,70,105,.65)";x.lineWidth=5;x.stroke();
    x.fillStyle="rgba(255,255,255,.85)";
    x.beginPath();x.ellipse(492,646,17,9,-0.4,0,TAU);x.fill();
    /* ω 貓嘴 */
    x.strokeStyle="#7c2d44";x.lineWidth=14;x.lineCap="round";
    x.beginPath();
    x.moveTo(512,710);
    x.quadraticCurveTo(512,752,470,758);
    x.quadraticCurveTo(432,760,422,726);
    x.stroke();
    x.beginPath();
    x.moveTo(512,710);
    x.quadraticCurveTo(512,752,554,758);
    x.quadraticCurveTo(592,760,602,726);
    x.stroke();
    /* 小舌頭（微微吐舌，超可愛） */
    x.beginPath();
    x.moveTo(474,758);
    x.quadraticCurveTo(512,776,550,758);
    x.quadraticCurveTo(548,820,512,828);
    x.quadraticCurveTo(476,820,474,758);
    x.closePath();
    x.fillStyle="#ff8fab";x.fill();
    x.strokeStyle="rgba(190,70,105,.5)";x.lineWidth=4;x.stroke();
    var tex=new THREE.CanvasTexture(c);
    tex.encoding=THREE.sRGBEncoding;
    tex.anisotropy=4;
    return tex;
  }
  var faceMat=new THREE.MeshBasicMaterial({
    map:faceTexture(false),transparent:true,depthWrite:false,side:THREE.DoubleSide});
  var faceBlinkTex=faceTexture(true),faceOpenTex=faceMat.map;
  (function facePatch(){
    var thetaMax=0.92,yTop=0.26,yBot=-0.24,segU=48,segV=32;
    var positions=[],uvs=[],indices=[];
    for(var vi=0;vi<=segV;vi++){
      var fv=vi/segV;
      var y=yTop+(yBot-yTop)*fv;
      var yn=clamp(y/(headR*headSY),-1,1);
      var ring=Math.sqrt(Math.max(0.02,1-yn*yn));
      for(var ui=0;ui<=segU;ui++){
        var fu=ui/segU;
        var th=(fu*2-1)*thetaMax;
        var px=(headR*headSX+0.004)*ring*Math.sin(th);
        var pz=(headR*headSZ+0.004)*ring*Math.cos(th);
        positions.push(px,headCY+y,pz);
        uvs.push(fu,1-fv);
      }
    }
    for(var v2=0;v2<segV;v2++)for(var u2=0;u2<segU;u2++){
      var p0=v2*(segU+1)+u2,p1=p0+1,p2=p0+segU+1,p3=p2+1;
      indices.push(p0,p1,p2,p1,p3,p2);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    var face=new THREE.Mesh(geo,faceMat);
    face.renderOrder=3;face.userData.noShadow=true;
    headG.add(face);
  })();
  /* 3D 鬍鬚：每側三根，微微下垂 */
  var whiskers=[];
  [-1,1].forEach(function(sd){
    var wg=new THREE.Group();wg.position.set(0.13*sd,0.115,0.255);
    [[0.05,0.30,0.10],[0.0,0.34,0.06],[-0.055,0.30,0.02]].forEach(function(p){
      var w=piping([[0,0,0],[0.16*sd,p[0]*0.6,0.045],[p[1]*sd,p[0],p[2]-0.06]],0.0042,0xffffff);
      w.userData.noShadow=true;wg.add(w);
    });
    headG.add(wg);whiskers.push(wg);
  });

  /* ===== 飾品（商店裝備後才顯示）：蝴蝶結／鈴鐺／羽飾／星石耳環／月亮髮夾 ===== */
  var accGroups={};
  (function buildAccessories(){
    /* 粉紅大蝴蝶結：左耳 */
    var bowG=bow(0xff8fab,0xffc2d4,1.25);
    bowG.position.set(-0.30,0.42,0.10);bowG.rotation.set(-0.15,-0.35,0.3);
    bowG.visible=false;headG.add(bowG);addFlow(bowG,2.6,0.35);
    accGroups.acc_bow=bowG;
    /* 金鈴鐺項圈：脖子前方，鈴鐺會晃 */
    var bellG=new THREE.Group();
    var collar=tTorus(0.115,0.026,0xdc2626,0,0.60,0.01);
    collar.rotation.x=Math.PI/2-0.35;bellG.add(collar);
    var bell=tSph(0.055,gold,0,0.50,0.155,1,0.92,1);bellG.add(bell);
    bellG.add(tSph(0.018,0x92400e,0,0.462,0.185));
    var bellBand=tTorus(0.056,0.008,0xb45309,0,0.50,0.155);
    bellBand.rotation.x=0.5;bellG.add(bellBand);
    bellG.visible=false;torso.add(bellG);
    accGroups.acc_bell=bellG;
    /* 疾風羽飾：右耳三片青色羽毛 */
    var featherG=new THREE.Group();
    featherG.position.set(0.33,0.44,0.02);
    [[0,0.30,0x2dd4bf,-0.5],[0.05,0.24,0x99f6e4,-0.95],[-0.05,0.22,0x14b8a6,-0.15]].forEach(function(f){
      var fe=panel(f[1],0.085,f[2],0xecfdf5,1.6);
      fe.position.set(f[0],0.02,0);fe.rotation.z=f[3]+Math.PI;fe.rotation.y=0.3;
      featherG.add(fe);
    });
    var fgem=gemMesh(0x2dd4bf,0.026,0x0d9488);fgem.position.set(0,0.03,0.04);featherG.add(fgem);
    featherG.visible=false;headG.add(featherG);addFlow(featherG,0.6,0.5);
    accGroups.acc_feather=featherG;
    /* 星石耳環：左耳垂下的紫色星星（發光） */
    var starG=new THREE.Group();
    starG.position.set(-0.345,0.34,0.05);
    starG.add(tCyl(0.006,0.006,0.13,silver,0,-0.05,0,6));
    var starMesh=mesh(new THREE.OctahedronGeometry(0.055),
      new THREE.MeshStandardMaterial({color:0xc4b5fd,emissive:0x8b5cf6,emissiveIntensity:1.3,roughness:0.2}));
    starMesh.position.y=-0.16;starMesh.scale.y=1.35;starG.add(starMesh);
    var star2=mesh(new THREE.OctahedronGeometry(0.032),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xf59e0b,emissiveIntensity:1.1,roughness:0.2}));
    star2.position.set(0.05,-0.10,0.01);starG.add(star2);
    starG.visible=false;headG.add(starG);addFlow(starG,4.1,0.6);
    accGroups.acc_star=starG;
    /* 月亮髮夾：額頭側金色月亮＋小星星 */
    var moonG=new THREE.Group();
    moonG.position.set(0.20,0.47,0.20);moonG.rotation.set(-0.3,0.45,-0.4);
    var moon=mesh(new THREE.TorusGeometry(0.062,0.026,10,24,Math.PI*1.45),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xd97706,emissiveIntensity:0.55,roughness:0.3,metalness:0.4}));
    moon.rotation.z=2.2;moonG.add(moon);
    var mstar=mesh(new THREE.OctahedronGeometry(0.034),
      new THREE.MeshStandardMaterial({color:0xfff7d6,emissive:0xfbbf24,emissiveIntensity:1.2,roughness:0.2}));
    mstar.position.set(0.075,0.055,0.01);moonG.add(mstar);
    moonG.visible=false;headG.add(moonG);addFlow(moonG,1.8,0.3);
    accGroups.acc_moon=moonG;
  })();
  /* ===== 裝備外觀切換：武器劍身／斗篷顏色／飾品顯示 ===== */
  function recolorPanel(m,len,cTop,cBot){
    var pos=m.geometry.attributes.position,cols=[];
    var a=new THREE.Color(cTop),b=new THREE.Color(cBot),tmp=new THREE.Color();
    for(var i=0;i<pos.count;i++){
      var f=clamp(-pos.getY(i)/len,0,1);
      tmp.copy(a).lerp(b,f*f*(3-2*f));
      cols.push(tmp.r,tmp.g,tmp.b);
    }
    m.geometry.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
    m.geometry.attributes.color.needsUpdate=true;
  }
  function setWeaponVisual(v,type){
    setWeaponType(type);
    if(!v||!v.blade)return;   /* 非雙生劍模型自帶配色，只切換顯示 */
    blade.material.color=new THREE.Color(v.blade);
    blade.material.emissive=new THREE.Color(v.glow);
    blade.material.emissiveIntensity=0.6;
    blade.scale.set(v.sx||1,v.sy||1,1);
    bladeCore.scale.set(v.sx||1,v.sy||1,1);
    bladeGems.forEach(function(gm,i){
      var c=v.gems[i%v.gems.length];
      gm.material.color=new THREE.Color(c);gm.material.emissive=new THREE.Color(c);
    });
    guardGems.forEach(function(gm,i){
      var c=v.gems[i%v.gems.length];
      gm.material.color=new THREE.Color(c);gm.material.emissive=new THREE.Color(c);
    });
    guardGem.material.color=new THREE.Color(v.gems[0]);
    guardGem.material.emissive=new THREE.Color(v.gems[0]);
    guardWings.forEach(function(w,i){
      w.material.color=new THREE.Color(i%2?v.wing2:v.wing);
    });
    ribbons.forEach(function(rp,i){
      recolorPanel(rp.children[0],0.30,v.ribbons[i][0],v.ribbons[i][1]);
    });
  }
  function setCloakVisual(v){
    recolorPanel(cloak,0.70,v.top,v.bot);
    recolorPanel(cloakIn,0.60,v.inTop,v.inBot);
    cloakGems.forEach(function(gm){
      gm.material.color=new THREE.Color(v.gem);
      gm.material.emissive=new THREE.Color(v.gem);
    });
    cape.scale.set(v.sx||1,v.sy||1,1);
  }
  function setAccessoryVisual(id){
    Object.keys(accGroups).forEach(function(k){accGroups[k].visible=(k===id);});
  }

  /* ===== 滑翔翼：白＋深藍雙層羽翼（平時收起） ===== */
  var glider=new THREE.Group();glider.position.set(0,0.46,-0.16);glider.visible=false;
  [-1,1].forEach(function(s){
    var wing=panel(1.85,0.62,white,0xbcd2ff,0.5);
    wing.position.set(0.08*s,0,0);
    wing.rotation.z=s*1.42;wing.rotation.y=s*0.12;
    glider.add(wing);
    var wing2=panel(1.30,0.44,navy,azure,0.5);
    wing2.position.set(0.06*s,-0.14,-0.05);
    wing2.rotation.z=s*1.30;
    glider.add(wing2);
    glider.add(piping([[0,0.02,0.02],[0.95*s,0.28,0.02],[1.78*s,0.10,0.02]],0.018,silver));
  });
  torso.add(glider);
  g.traverse(function(o){if(o.isMesh&&!o.userData.noShadow)o.castShadow=true});
  var rimLight=new THREE.DirectionalLight(0xbfe0ff,0.55);
  rimLight.position.set(-2.5,3.5,-3.5);g.add(rimLight);
  rimLight.target.position.set(0,1.2,0);g.add(rimLight.target);

  /* 貓咪次級動畫：眨眼、耳朵抖動／壓平、尾尖慢搖、鬍鬚輕顫 */
  var blinkState=false,earFlat=0;
  function tick(t,dt,run,runAmp,dashing){
    var cyc=t%3.6;
    var closed=cyc<0.13||(cyc>0.24&&cyc<0.34&&Math.floor(t/3.6)%3===2);
    if(closed!==blinkState){
      blinkState=closed;
      faceMat.map=closed?faceBlinkTex:faceOpenTex;
      faceMat.needsUpdate=true;
    }
    var flatTarget=clamp(run*0.55+(dashing?0.45:0),0,1);
    earFlat=lerp(earFlat,flatTarget,1-Math.exp(-dt*7));
    ears.forEach(function(ear,i){
      var sd=ear.userData.side;
      var twitch=Math.pow(Math.max(0,Math.sin(t*0.85+i*2.4)),28)*Math.sin(t*42+i)*0.14;
      ear.rotation.z=ear.userData.baseZ+Math.sin(t*2.2+i*1.7)*0.028*(1-earFlat)
        -sd*earFlat*0.30+twitch*sd;
      ear.rotation.x=-earFlat*0.62+Math.sin(t*3.1+i*2.0)*0.02;
    });
    var idleW=clamp(1-runAmp*1.6,0,1);
    tail3.rotation.y=Math.sin(t*1.9)*0.34*idleW+Math.sin(t*4.4)*0.10*runAmp;
    tail3.rotation.x=Math.sin(t*2.4+1.0)*0.16*idleW-run*0.25;
    tail2.rotation.y=Math.sin(t*1.9-0.7)*0.16*idleW;
    whiskers.forEach(function(wg,i){
      wg.rotation.z=Math.sin(t*2.6+i*2.1)*0.022+runAmp*Math.sin(t*13+i)*0.02;
      wg.rotation.x=run*0.22;
    });
  }

  /* ===== 動物角色外觀切換 =====
     先快照原本貓咪騎士的材質／頂點色（武器、斗篷防具、飾品、滑翔翼、
     臉部貼圖不列入，維持裝備系統原樣），切換角色時依原色最近的
     配色錨點換成該角色的毛色／服裝色，漸層頂點色也同步轉換。
     物種特徵（狐耳蓬尾、兔長耳、熊貓圓耳黑眼圈、貓頭鷹翅膀耳羽、
     鹿角鈴鐺、企鵝鰭翅白肚）是獨立部件組，依角色顯示／隱藏。 */
  var recolorParts=[];
  (function snapshotColors(){
    var skipRoots=[cape,glider];
    Object.keys(weaponModels).forEach(function(k){
      var m=weaponModels[k];
      if(Array.isArray(m))m.forEach(function(o){skipRoots.push(o);});
      else skipRoots.push(m);
    });
    Object.keys(accGroups).forEach(function(k){skipRoots.push(accGroups[k]);});
    function skipped(o){
      var cur=o;
      while(cur){if(skipRoots.indexOf(cur)>=0)return true;cur=cur.parent;}
      return false;
    }
    g.traverse(function(o){
      if(!o.isMesh||skipped(o))return;
      var mat=o.material;
      if(!mat||mat.map)return;              /* 臉部精繪貼圖不換色 */
      var entry={mesh:o,baseColor:mat.color?mat.color.getHex():null,
        baseEmissive:mat.emissive?mat.emissive.getHex():null,baseColors:null};
      var colAttr=o.geometry&&o.geometry.attributes&&o.geometry.attributes.color;
      if(colAttr)entry.baseColors=new Float32Array(colAttr.array);
      if(entry.baseColor!==null||entry.baseColors)recolorParts.push(entry);
    });
  })();
  var COLOR_ANCHORS=[
    [0x5b6c96,"fur"],[0x3e4c72,"furDark"],[0x7d90ba,"furLight"],
    [0x1c2c72,"outfit"],[0x111c4e,"outfitDark"],[0x2c439e,"outfitLight"],
    [0x27388a,"outfit"],[0x141f57,"outfitDark"],[0x3d55b8,"outfitLight"],
    [0x2f7bff,"accent"],[0x7db4ff,"accentLight"],[0xe0344a,"gem"],
    [0x36436b,"furDark"],[0x2f4bd8,"accent"]
  ];
  function recolorOne(r,g2,b,palette,out){
    var best=null,bd=1e9;
    for(var i=0;i<COLOR_ANCHORS.length;i++){
      var a=new THREE.Color(COLOR_ANCHORS[i][0]);
      var d=(r-a.r)*(r-a.r)+(g2-a.g)*(g2-a.g)+(b-a.b)*(b-a.b);
      if(d<bd){bd=d;best=COLOR_ANCHORS[i];}
    }
    if(!best||bd>0.20){out.setRGB(r,g2,b);return out;}  /* 白／金／粉等保留 */
    var anchor=new THREE.Color(best[0]);
    var target=new THREE.Color(palette[best[1]]);
    var lumA=0.2126*anchor.r+0.7152*anchor.g+0.0722*anchor.b;
    var lumB=0.2126*r+0.7152*g2+0.0722*b;
    var k=lumA>0.02?clamp(lumB/lumA,0.70,1.30):1;
    out.setRGB(clamp(target.r*k,0,1),clamp(target.g*k,0,1),clamp(target.b*k,0,1));
    return out;
  }
  function featureGroup(){var fg=new THREE.Group();fg.visible=false;return fg;}
  var speciesFeatures={};
  /* 緋焰・小狐狸：尖耳＋超蓬大尾巴＋白口鼻 */
  (function foxFeatures(){
    var fg=featureGroup();headG.add(fg);speciesFeatures.fox=fg;
    [-1,1].forEach(function(sd){
      var ear=new THREE.Group();ear.position.set(0.20*sd,0.42,-0.01);
      var outer=tCone(0.145,0.46,0xe86a2a,0,0.19,0,14);outer.scale.z=0.55;ear.add(outer);
      var tip=tCone(0.075,0.20,0x431407,0,0.40,0,12);tip.scale.z=0.55;ear.add(tip);
      var inner=tCone(0.085,0.30,0xfff7ed,0,0.14,0.055,12);inner.scale.z=0.4;ear.add(inner);
      ear.rotation.z=-0.20*sd;fg.add(ear);
      var cheek=tCone(0.10,0.26,0xffb37a,0.31*sd,0.02,0.05,10);
      cheek.scale.z=0.5;cheek.rotation.z=sd*2.05;fg.add(cheek);
    });
    var muzzle=tSph(0.13,0xfff7ed,0,0.015,0.24,1.15,0.72,0.85);fg.add(muzzle);
    fg.add(tSph(0.035,0x1f2937,0,0.055,0.345,1.15,0.8,0.7));
    var tail=new THREE.Group();tail.position.set(0,0.02,-0.20);hips.add(tail);
    tail.visible=false;speciesFeatures.foxTail=tail;
    [[0,0.02,-0.10,0.17,0xe86a2a],[0,0.16,-0.24,0.21,0xf07f36],
     [0,0.36,-0.30,0.20,0xff9a4d],[0,0.55,-0.26,0.16,0xfff7ed]].forEach(function(q){
      tail.add(tSph(q[3],q[4],q[0],q[1],q[2],0.92,1.12,1));
    });
  })();
  /* 霜糖・雪兔：長耳（一耳微垂）＋圓尾＋小門牙 */
  (function rabbitFeatures(){
    var fg=featureGroup();headG.add(fg);speciesFeatures.rabbit=fg;
    [-1,1].forEach(function(sd){
      var ear=new THREE.Group();ear.position.set(0.16*sd,0.46,-0.02);
      var outer=tSph(0.105,0xffffff,0,0.30,0,0.72,2.55,0.42);ear.add(outer);
      var inner=tSph(0.070,0xf9a8d4,0,0.29,0.045,0.62,2.25,0.30);ear.add(inner);
      ear.rotation.z=sd<0?0.16:-0.52;      /* 右耳可愛微垂 */
      ear.rotation.x=sd<0?-0.06:0.10;
      fg.add(ear);
    });
    var bowR=bow(0xf472b6,0xfbcfe8,0.72);
    bowR.position.set(-0.24,0.48,0.12);bowR.rotation.set(-0.15,-0.3,0.25);fg.add(bowR);
    fg.add(mesh(new THREE.BoxGeometry(0.055,0.075,0.018),toon(0xffffff),0,-0.085,0.285));
    var tail=new THREE.Group();tail.position.set(0,0.03,-0.24);hips.add(tail);
    tail.visible=false;speciesFeatures.rabbitTail=tail;
    tail.add(tSph(0.14,0xffffff,0,0.02,-0.05,1,0.95,0.9));
    tail.add(tSph(0.09,0xfbcfe8,0.07,0.10,-0.10));
    tail.add(tSph(0.09,0xfbcfe8,-0.07,0.10,-0.10));
  })();
  /* 竹心・熊貓：黑圓耳＋黑眼圈＋竹葉髮飾＋短圓尾 */
  (function pandaFeatures(){
    var fg=featureGroup();headG.add(fg);speciesFeatures.panda=fg;
    [-1,1].forEach(function(sd){
      fg.add(tSph(0.13,0x111827,0.24*sd,0.43,-0.02,1,1,0.62));
      fg.add(tSph(0.075,0x374151,0.24*sd,0.43,0.045,1,1,0.5));
      var patch=mesh(new THREE.TorusGeometry(0.105,0.038,10,24),toon(0x111827),
        0.145*sd,0.235,0.255);
      patch.scale.set(0.78,1.08,0.45);patch.rotation.z=-0.38*sd;fg.add(patch);
    });
    var leaf1=panel(0.20,0.085,0x22c55e,0x86efac,1.5);
    leaf1.position.set(0.20,0.55,0.08);leaf1.rotation.set(-0.3,0.3,2.55);fg.add(leaf1);
    var leaf2=panel(0.16,0.07,0x16a34a,0xbbf7d0,1.5);
    leaf2.position.set(0.27,0.53,0.06);leaf2.rotation.set(-0.2,0.4,2.05);fg.add(leaf2);
    var tail=new THREE.Group();tail.position.set(0,0.02,-0.23);hips.add(tail);
    tail.visible=false;speciesFeatures.pandaTail=tail;
    tail.add(tSph(0.11,0x111827,0,0.01,-0.04));
  })();
  /* 星瞳・貓頭鷹：耳羽＋金色臉盤＋小喙＋翅膀＋尾羽 */
  (function owlFeatures(){
    var fg=featureGroup();headG.add(fg);speciesFeatures.owl=fg;
    [-1,1].forEach(function(sd){
      var tuft=tCone(0.085,0.34,0x4c1d95,0.23*sd,0.52,-0.01,10);
      tuft.scale.z=0.5;tuft.rotation.z=-0.38*sd;fg.add(tuft);
      var tuft2=tCone(0.055,0.24,0xf59e0b,0.27*sd,0.50,0.03,9);
      tuft2.scale.z=0.5;tuft2.rotation.z=-0.55*sd;fg.add(tuft2);
      var disc=mesh(new THREE.TorusGeometry(0.115,0.026,10,26),toon(0xfde68a),
        0.145*sd,0.235,0.262);
      disc.scale.set(0.85,1.05,0.45);fg.add(disc);
    });
    var beak=tCone(0.055,0.13,0xf59e0b,0,0.015,0.30,10);
    beak.rotation.x=Math.PI/2+0.35;beak.scale.x=1.25;fg.add(beak);
    var wings=new THREE.Group();torso.add(wings);wings.visible=false;
    speciesFeatures.owlWings=wings;
    [-1,1].forEach(function(sd){
      var wing=panel(0.62,0.30,0x4c1d95,0xf59e0b,1.15);
      wing.position.set(0.24*sd,0.46,-0.10);
      wing.rotation.set(0.08,sd*0.38,sd*0.42);wings.add(wing);
      var wing2=panel(0.46,0.22,0x7c3aed,0xfde68a,1.15);
      wing2.position.set(0.27*sd,0.40,-0.13);
      wing2.rotation.set(0.10,sd*0.45,sd*0.58);wings.add(wing2);
    });
    var tail=new THREE.Group();tail.position.set(0,0.04,-0.22);hips.add(tail);
    tail.visible=false;speciesFeatures.owlTail=tail;
    [-0.16,0,0.16].forEach(function(rz){
      var feather=panel(0.34,0.11,0x4c1d95,0xf59e0b,1.2);
      feather.rotation.set(0.55,0,rz);tail.add(feather);
    });
  })();
  /* 岩鈴・小鹿：鹿角＋長耳＋棕色口鼻＋鈴鐺項圈＋短尾 */
  (function deerFeatures(){
    var fg=featureGroup();headG.add(fg);speciesFeatures.deer=fg;
    [-1,1].forEach(function(sd){
      var ear=tSph(0.11,0xb7793f,0.32*sd,0.34,0,1.25,0.62,0.45);
      ear.rotation.z=-0.55*sd;fg.add(ear);
      fg.add(tSph(0.065,0xfde68a,0.33*sd,0.34,0.045,1.2,0.55,0.4));
      var antler=new THREE.Group();antler.position.set(0.15*sd,0.48,-0.02);fg.add(antler);
      antler.add(piping([[0,0,0],[0.05*sd,0.17,-0.01],[0.11*sd,0.34,-0.02]],0.020,0x8a5a2b));
      antler.add(piping([[0.035*sd,0.11,0],[0.13*sd,0.20,0.01]],0.014,0x8a5a2b));
      antler.add(piping([[0.075*sd,0.23,-0.01],[0.17*sd,0.30,0]],0.013,0xa06a35));
      antler.add(tSph(0.026,0xfbbf24,0.11*sd,0.35,-0.02));
    });
    var muzzle=tSph(0.115,0xf3d2a7,0,0.01,0.245,1.1,0.72,0.82);fg.add(muzzle);
    fg.add(tSph(0.032,0x451a03,0,0.045,0.335,1.15,0.8,0.7));
    [-1,1].forEach(function(sd){
      fg.add(tSph(0.026,0xfff7ed,0.27*sd,0.16,0.17,1,0.8,0.45));
      fg.add(tSph(0.020,0xfff7ed,0.30*sd,0.05,0.15,1,0.8,0.45));
    });
    var collar=new THREE.Group();torso.add(collar);collar.visible=false;
    speciesFeatures.deerCollar=collar;
    var band=tTorus(0.125,0.026,0x92400e,0,0.60,0.01);
    band.rotation.x=Math.PI/2-0.35;collar.add(band);
    collar.add(tSph(0.058,0xfbbf24,0,0.49,0.16,1,0.94,1));
    collar.add(tSph(0.018,0x92400e,0,0.452,0.19));
    var tail=new THREE.Group();tail.position.set(0,0.05,-0.22);hips.add(tail);
    tail.visible=false;speciesFeatures.deerTail=tail;
    var dt=tCone(0.085,0.24,0xb7793f,0,-0.03,-0.06,10);
    dt.rotation.x=2.65;tail.add(dt);
    tail.add(tSph(0.055,0xfff7ed,0,-0.13,-0.12));
  })();
  /* 潮汐・企鵝：白肚＋鰭狀翅膀＋橘喙＋頭頂小羽 */
  (function penguinFeatures(){
    var fg=featureGroup();headG.add(fg);speciesFeatures.penguin=fg;
    [-0.05,0,0.05].forEach(function(rz,i){
      var crest=tCone(0.035,0.17,i===1?0xf59e0b:0x38bdf8,rz*1.4,0.56,0.02,8);
      crest.scale.z=0.5;crest.rotation.z=rz*4;fg.add(crest);
    });
    var beak=tCone(0.062,0.15,0xf97316,0,0.02,0.30,10);
    beak.rotation.x=Math.PI/2+0.30;beak.scale.x=1.35;fg.add(beak);
    var belly=new THREE.Group();torso.add(belly);belly.visible=false;
    speciesFeatures.penguinBelly=belly;
    belly.add(tSph(0.175,0xffffff,0,0.24,0.115,0.92,1.35,0.48));
    belly.add(tSph(0.035,0xfda4af,0,0.43,0.205,1.2,0.8,0.4));
    var flippers=new THREE.Group();torso.add(flippers);flippers.visible=false;
    speciesFeatures.penguinFlippers=flippers;
    [-1,1].forEach(function(sd){
      var flip=panel(0.48,0.19,0x1e3a8a,0x38bdf8,1.25);
      flip.position.set(0.27*sd,0.44,-0.02);
      flip.rotation.set(0.05,sd*0.25,sd*0.52);flippers.add(flip);
    });
    var tail=new THREE.Group();tail.position.set(0,0.03,-0.22);hips.add(tail);
    tail.visible=false;speciesFeatures.penguinTail=tail;
    var pt=tCone(0.10,0.22,0x1e3a8a,0,-0.02,-0.05,10);
    pt.rotation.x=2.7;tail.add(pt);
  })();
  var currentSpecies="cat";
  function setCharacterVisual(def){
    if(!def)return;
    currentSpecies=def.id;
    var tmp=new THREE.Color();
    recolorParts.forEach(function(entry){
      var mat=entry.mesh.material;
      if(entry.baseColors&&mat.vertexColors){
        var attr=entry.mesh.geometry.attributes.color;
        for(var i=0;i<attr.count;i++){
          recolorOne(entry.baseColors[i*3],entry.baseColors[i*3+1],
            entry.baseColors[i*3+2],def.palette,tmp);
          attr.setXYZ(i,tmp.r,tmp.g,tmp.b);
        }
        attr.needsUpdate=true;
      }else if(entry.baseColor!==null&&mat.color){
        var base=new THREE.Color(entry.baseColor);
        recolorOne(base.r,base.g,base.b,def.palette,tmp);
        mat.color.copy(tmp);
      }
      if(entry.baseEmissive!==null&&mat.emissive){
        var eb=new THREE.Color(entry.baseEmissive);
        recolorOne(eb.r,eb.g,eb.b,def.palette,tmp);
        mat.emissive.copy(tmp);
      }
    });
    var isCat=def.id==="cat";
    ears.forEach(function(e){e.visible=isCat;});
    whiskers.forEach(function(w){w.visible=isCat||def.id==="fox";});
    if(capGroup)capGroup.visible=isCat;
    earBow.visible=isCat;earBowL.visible=isCat;
    tailBase.visible=isCat;
    Object.keys(speciesFeatures).forEach(function(k){
      speciesFeatures[k].visible=k.indexOf(def.id)===0;
    });
    g.scale.setScalar(def.scale||1.08);
    headG.scale.setScalar(def.headScale||1);
    torso.scale.set(def.torsoScale||1,1,def.torsoScale||1);
    hips.scale.set(def.hipsScale||1,1,def.hipsScale||1);
  }
  return {group:g,hips:hips,torso:torso,head:headG,armL:armL,armR:armR,
          foreL:armLObj.fore,foreR:armRObj.fore,
          legL:legL,legR:legR,shinL:legLObj.shin,shinR:legRObj.shin,
          skirt:skirt,skirtTrim:skirtTrim,blade:blade,bladeCore:bladeCore,
          ribbons:ribbons,tails:tails,cape:cape,sword:sword,glider:glider,gem:gem,
          weaponR:weaponR,weaponL:weaponL,orbFloat:orbFloat,orbSpin:orbSpin,
          bowArrow:bowArrow,weaponGlowMats:weaponGlowMats,weaponModels:weaponModels,accGroups:accGroups,
          weaponType:function(){return curWeaponType;},
          flow:flow,tick:tick,
          setWeaponVisual:setWeaponVisual,setCloakVisual:setCloakVisual,
          setAccessoryVisual:setAccessoryVisual,setCharacterVisual:setCharacterVisual,
          species:function(){return currentSpecies;}};
}
var hero=buildHero();
hero.group.scale.setScalar(1.08);
scene.add(hero.group);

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
