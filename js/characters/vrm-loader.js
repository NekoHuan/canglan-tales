/* 《蒼嵐物語》js/characters/vrm-loader.js — 現成 3D 模型載入與動畫對接
   模型：CC0 VRoid sample（pixiv），經 tools/slim_vrm.py 瘦身為
   js/models/<id>.js（base64 blob，約 1MB/位，可 snapshot push）。
   載入：動態 <script> 按需載入（選角/切換才抓該位），解碼後自建
   SkinnedMesh＋骨骼＋MToon 近似 toon 材質＋inverted hull 描邊。
   動畫：程序 rig 仍是姿勢來源（animate.js 不改），每幀把 proxy
   樞紐的世界旋轉 retarget 到 VRM humanoid 骨骼（A-pose 參考姿勢）。
   失敗處理：載入/建模例外時回報錯誤，hero 自動重試正式模型；
   程序人偶只作姿勢來源、永遠不可見，進世界前等待模型就緒。
   classic script：humanoid.js 之後、hero.js 之前；載入期不碰 THREE。 */
var VRM_MODEL_IDS={lanyin:1,lanya:1};
var _vrmCache={},_vrmLoading={};
function vrmAssetVersion(){
  var ss=document.getElementsByTagName("script");
  for(var i=0;i<ss.length;i++){
    var m=/[?&]v=([\w]+)/.exec(ss[i].src||"");
    if(m)return m[1];
  }
  return "1";
}
/* 按需載入模型資料檔；onProgress(0..1 粗略)、cb(err,data) */
function loadVrmData(id,onProgress,cb){
  if(window.__MODEL_DATA__&&window.__MODEL_DATA__[id])
    return cb(null,window.__MODEL_DATA__[id]);
  if(_vrmLoading[id]){_vrmLoading[id].push(cb);return;}
  _vrmLoading[id]=[cb];
  if(onProgress)onProgress(0.1);
  var s=document.createElement("script");
  s.src="js/models/"+id+".js?v="+vrmAssetVersion();
  s.onload=function(){
    if(onProgress)onProgress(0.7);
    var data=window.__MODEL_DATA__&&window.__MODEL_DATA__[id];
    var cbs=_vrmLoading[id];delete _vrmLoading[id];
    cbs.forEach(function(f){f(data?null:new Error("model data missing"),data);});
  };
  s.onerror=function(){
    var cbs=_vrmLoading[id];delete _vrmLoading[id];
    cbs.forEach(function(f){f(new Error("model load failed"));});
  };
  document.head.appendChild(s);
  setTimeout(function(){ /* 載入逾時也必須回呼，讓 hero 重試正式模型 */
    if(!_vrmLoading[id])return;
    var cbs=_vrmLoading[id];delete _vrmLoading[id];
    cbs.forEach(function(f){f(new Error("model load timeout"));});
  },15000);
}
function _b64ToBytes(b64){
  var bin=atob(b64),out=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
  return out;
}
function _f16ToF32(u16){
  var sign=(u16>>15)&1,exp=(u16>>10)&31,frac=u16&1023,val;
  if(exp===0)val=frac/1024*Math.pow(2,-14);
  else if(exp===31)val=frac?NaN:Infinity;
  else val=(1+frac/1024)*Math.pow(2,exp-15);
  return sign?-val:val;
}
/* 由瘦身資料建模型。回傳 {group,bones,blinkMeshes,height,dispose}。
   group 已旋轉 Y=PI（VRM0 正面 -Z -> 遊戲 +Z）並縮放到約 1.74m。 */
function buildVrmModel(data){
  var meta=data.meta,bytes=_b64ToBytes(data.bin);
  function sec(i){var s=meta.sections[i];
    return bytes.subarray(s.o,s.o+s.l);}
  function secView(i,Type){
    var s=meta.sections[i];
    return new Type(bytes.buffer,bytes.byteOffset+s.o,
      Math.floor(s.l/Type.BYTES_PER_ELEMENT));
  }
  /* 貼圖 */
  var textures=meta.images.map(function(im){
    var blob=new Blob([sec(im.s)],{type:"image/webp"});
    var url=URL.createObjectURL(blob);
    var tex=new THREE.Texture();
    tex.flipY=false;
    if("colorSpace" in tex&&THREE.SRGBColorSpace)
      tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=8;tex.generateMipmaps=true;
    tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
    var img=new Image();
    img.onload=function(){tex.image=img;tex.needsUpdate=true;
      URL.revokeObjectURL(url);};
    img.src=url;
    return tex;
  });
  /* 材質：MToon 近似（兩階 toon＋陰影色 emissive 微補） */
  var grad=(typeof humGradTex==="function")?humGradTex():null;
  var materials=meta.materials.map(function(m){
    var c=m.color||[1,1,1,1];
    var mat=new THREE.MeshToonMaterial({
      color:new THREE.Color(c[0],c[1],c[2]).multiplyScalar(0.58), /* 世界三光源合計>3，貼圖原色直乘會全白過曝；壓暗保膚色/髮色/服裝層次 */
      map:m.tex>=0?textures[m.tex]:null,
      gradientMap:grad,
      side:m.ds?THREE.DoubleSide:THREE.FrontSide,
      emissive:new THREE.Color(m.shade[0],m.shade[1],m.shade[2])
        .multiplyScalar(0.03)});
    if(m.alpha==="MASK")mat.alphaTest=m.cutoff||0.5;
    if(m.alpha==="BLEND"){mat.transparent=true;mat.depthWrite=true;mat.alphaTest=0.03; /* 寫深度防透明排序白色斑點 */
      mat.opacity=c[3]==null?1:c[3];}
    mat.userData.vrmName=m.name;
    return mat;
  });
  function outlineMat(m){
    var mat=new THREE.MeshBasicMaterial({
      color:new THREE.Color(m.outline[0],m.outline[1],m.outline[2]),
      side:THREE.BackSide});
    mat.onBeforeCompile=function(sh){
      sh.vertexShader=sh.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed+=normal*0.0016;");
    };
    if(m.alpha==="MASK")mat.alphaTest=m.cutoff||0.5;
    return mat;
  }
  /* 骨骼節點 */
  var nodes=meta.nodes.map(function(n){
    var o=new THREE.Bone();
    o.name=n.n;
    o.position.fromArray(n.t);
    o.quaternion.fromArray(n.r);
    o.scale.fromArray(n.s);
    return o;
  });
  meta.nodes.forEach(function(n,i){
    (n.c||[]).forEach(function(ci){nodes[i].add(nodes[ci]);});
  });
  var group=new THREE.Group();
  meta.roots.forEach(function(ri){group.add(nodes[ri]);});
  /* 網格 */
  var blinkMeshes=[],maxY=0;
  meta.meshes.forEach(function(mm,mi){
    var qpos=secView(mm.pos,Uint16Array),qnor=secView(mm.nor,Int8Array),
        quv=secView(mm.uv,Uint16Array),jnt=secView(mm.jnt,Uint8Array),
        wgt=secView(mm.wgt,Uint8Array);
    var idx=mm.idx32?secView(mm.idx,Uint32Array):secView(mm.idx,Uint16Array);
    var nv=mm.verts;
    var pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),
        uv=new Float32Array(nv*2),w=new Float32Array(nv*4);
    for(var i=0;i<nv;i++){
      for(var a=0;a<3;a++){
        pos[i*3+a]=mm.pmin[a]+qpos[i*3+a]/65535*mm.pscale[a];
        nor[i*3+a]=qnor[i*3+a]/127;
      }
      if(pos[i*3+1]>maxY)maxY=pos[i*3+1];
      uv[i*2]=quv[i*2]/65535;uv[i*2+1]=quv[i*2+1]/65535;
      for(var b=0;b<4;b++)w[i*4+b]=wgt[i*4+b]/255;
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
    geo.setAttribute("normal",new THREE.BufferAttribute(nor,3));
    geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));
    geo.setAttribute("skinIndex",
      new THREE.BufferAttribute(new Uint16Array(jnt),4));
    geo.setAttribute("skinWeight",new THREE.BufferAttribute(w,4));
    geo.setIndex(new THREE.BufferAttribute(
      mm.idx32?new Uint32Array(idx):new Uint16Array(idx),1));
    mm.prims.forEach(function(p){
      geo.addGroup(p.start,p.count,p.mat);
    });
    if(mm.morph!=null){
      var qm=secView(mm.morph,Int16Array);
      var delta=new Float32Array(nv*3);
      for(var k=0;k<nv*3;k++)delta[k]=qm[k]/32767*mm.morphScale;
      geo.morphAttributes.position=[new THREE.BufferAttribute(delta,3)];
      geo.morphTargetsRelative=true;
    }
    /* 找掛此 mesh 的 node 與 skin */
    var nodeIdx=-1,skinIdx=0;
    meta.nodes.forEach(function(n,ni){
      if(n.mesh===mi){nodeIdx=ni;skinIdx=n.skin<0?0:n.skin;}});
    var skinMeta=meta.skins[skinIdx];
    var ibmRaw=secView(skinMeta.ibm,Uint16Array);
    var ibm=[];
    for(var j=0;j<skinMeta.joints.length;j++){
      var arr=new Float32Array(16);
      for(var e=0;e<16;e++)arr[e]=_f16ToF32(ibmRaw[j*16+e]);
      ibm.push(new THREE.Matrix4().fromArray(arr));
    }
    var skeleton=new THREE.Skeleton(
      skinMeta.joints.map(function(ji){return nodes[ji];}),ibm);
    var mesh=new THREE.SkinnedMesh(geo,materials);
    mesh.frustumCulled=false;
    mesh.castShadow=true;mesh.receiveShadow=false;
    /* 必須傳 bindMatrix：不傳時 three 會 calculateInverses() 用
       尚未 updateMatrixWorld 的骨骼（全 identity）覆蓋瘦身資料的
       IBM，蒙皮頂點被骨骼世界變換二次拉伸（手臂垂地獵奇）。
       幾何在模型空間、mesh 節點 identity，故 bindMatrix=identity；
       bindMode attached 每幀以 mesh.matrixWorld 更新逆矩陣。 */
    mesh.bind(skeleton,new THREE.Matrix4());
    if(mm.morph!=null){mesh.morphTargetInfluences=[0];
      blinkMeshes.push(mesh);}
    if(nodeIdx>=0)nodes[nodeIdx].add(mesh);else group.add(mesh);
    /* 描邊殼（只套不透明/遮罩材質的 prim 所在 mesh，整體一層） */
    var hasOpaque=mm.prims.some(function(p){
      return meta.materials[p.mat].alpha!=="BLEND";});
    if(hasOpaque){
      var shell=new THREE.SkinnedMesh(geo,
        mm.prims.map(function(p){
          var m=meta.materials[p.mat];
          var om=outlineMat(m);
          /* 描邊殼只在 MASK 材質貼圖（裁切形狀）；不透明材質貼圖
             會把貼圖透明/白底區透成白色斑點，故不貼 */
          if(m.alpha==="MASK"&&m.tex>=0)om.map=textures[m.tex];
          if(m.alpha==="BLEND"){om.visible=false;}
          return om;
        }));
      shell.frustumCulled=false;
      shell.bind(skeleton,new THREE.Matrix4()); /* 同上，勿覆蓋 IBM */
      if(mm.morph!=null){shell.morphTargetInfluences=[0];
        blinkMeshes.push(shell);}
      if(nodeIdx>=0)nodes[nodeIdx].add(shell);else group.add(shell);
    }
  });
  var bones={};
  Object.keys(meta.human).forEach(function(k){
    bones[k]=nodes[meta.human[k]];});
  var height=maxY>0.5?maxY:1.55;
  group.rotation.y=Math.PI;
  var wrap=new THREE.Group();
  wrap.add(group);
  wrap.scale.setScalar(1.74/height);
  return {group:wrap,inner:group,bones:bones,blinkMeshes:blinkMeshes,
    height:1.74,restHips:bones.hips?bones.hips.position.clone():null,
    dispose:function(){
      textures.forEach(function(t){t.dispose();});
      wrap.traverse(function(o){
        if(o.geometry)o.geometry.dispose();
        if(o.material){(Array.isArray(o.material)?o.material:[o.material])
          .forEach(function(m){m.dispose();});}
      });
    }};
}
/* ===== Retarget：proxy 程序樞紐 -> VRM 骨骼 =====
   對照以「世界側」為準：模型旋轉 PI 後，VRM left 在世界 +x，
   對應程序 armR/legR（+x 側）；VRM right 對應程序 armL/legL。 */
var VRM_BONE_MAP=[
  ["hips","hips"],
  ["torso","spine",0.35],["torso","chest",0.65],   /* 軀幹扭轉分攤，不折在單一關節 */
  ["head","neck",0.3],["head","head",0.7],          /* 頸部參與轉頭，肩頸不僵 */
  ["armL","rightShoulder",0.18],["armR","leftShoulder",0.18],
  ["armL","rightUpperArm"],["foreL","rightLowerArm"],
  ["armR","leftUpperArm"],["foreR","leftLowerArm"],
  ["legL","rightUpperLeg"],["shinL","rightLowerLeg"],
  ["legR","leftUpperLeg"],["shinR","leftLowerLeg"]];
function createVrmRetarget(model,proxy,heroGroup){
  var b=model.bones;
  /* A-pose 與握拳只套一次：模型有快取、切換角色會重掛同一
     model，每次 attach 都 += 上臂角度會逐次疊加，選角待機
     變雙臂舉起（2026-12-24 星曜截圖）；握拳同理會過捲。 */
  if(!model._posePrepared){
    model._posePrepared=true;
    model._fingerPoses=[];
    /* A-pose 參考：上臂由 T-pose 放下約 64°，前臂微彎 */
    if(b.leftUpperArm)b.leftUpperArm.rotation.z+=1.12;
    if(b.rightUpperArm)b.rightUpperArm.rotation.z-=1.12;
    if(b.leftLowerArm)b.leftLowerArm.rotation.z+=0.10;
    if(b.rightLowerArm)b.rightLowerArm.rotation.z-=0.10;
    /* 手指握拳包住握把：指骨局部 Y 軸捲曲（左手 +、右手 -，
       node 量測四位一致：指尖向掌心靠近）。角度加大到確實
       包住握把（截圖手指看起來張開），拇指壓在食指側。 */
    [["left",1],["right",-1]].forEach(function(sd){
      ["Index","Middle","Ring","Little"].forEach(function(f){
        [[f+"Proximal",1.18],[f+"Intermediate",1.28],[f+"Distal",0.85]]
        .forEach(function(seg){
          var bone=b[sd[0]+seg[0]];
          if(bone){
            var rest=bone.quaternion.clone();
            bone.quaternion.multiply(new THREE.Quaternion()
              .setFromEuler(new THREE.Euler(0,sd[1]*seg[1],0)));
            model._fingerPoses.push({bone:bone,rest:rest,
              fist:bone.quaternion.clone()});
          }
        });
      });
      [["ThumbProximal",0.62],["ThumbIntermediate",0.72],
       ["ThumbDistal",0.45]].forEach(function(seg){
        var bone=b[sd[0]+seg[0]];
        if(bone){
          var rest=bone.quaternion.clone();
          bone.quaternion.multiply(new THREE.Quaternion()
            .setFromEuler(new THREE.Euler(0,sd[1]*seg[1],0)));
          model._fingerPoses.push({bone:bone,rest:rest,
            fist:bone.quaternion.clone()});
        }
      });
    });
  }
  model.group.updateMatrixWorld(true);
  var invGroup=new THREE.Quaternion();
  function relQuat(obj){
    var q=new THREE.Quaternion();
    obj.getWorldQuaternion(q);
    return invGroup.clone().multiply(q);
  }
  heroGroup.getWorldQuaternion(invGroup);invGroup.invert();
  /* 參考姿勢必須 canonical：模型載入完成的時刻 proxy 可能在
     選角/待機/戰鬥任意姿勢，直接擷取會讓 delta 帶入當下角度，
     垂放變平舉甚至舉過頭。暫時把 proxy 樞紐設回 humanoid
     預設 rest（雙臂垂放、雙腿直立）擷取後還原。 */
  var saved=[];
  function setRest(obj,rx,ry,rz){
    if(!obj)return;
    saved.push([obj,obj.rotation.x,obj.rotation.y,obj.rotation.z]);
    obj.rotation.set(rx,ry,rz);
  }
  var savedHipsY=proxy.hips?proxy.hips.position.y:null;
  if(proxy.hips)proxy.hips.position.y=0.98;
  setRest(proxy.hips,0,0,0);setRest(proxy.torso,0,0,0);
  setRest(proxy.head,0,0,0);
  setRest(proxy.armR,0,0,0.13);setRest(proxy.armL,0,0,-0.13);
  setRest(proxy.foreR,0,0,0);setRest(proxy.foreL,0,0,0);
  setRest(proxy.legR,0,0,0);setRest(proxy.legL,0,0,0);
  setRest(proxy.shinR,0,0,0);setRest(proxy.shinL,0,0,0);
  heroGroup.updateMatrixWorld(true);
  var pairs=VRM_BONE_MAP.map(function(pair){
    return {proxy:proxy[pair[0]],bone:b[pair[1]],w:pair[2]==null?1:pair[2],
      refVrm:b[pair[1]]?relQuat(b[pair[1]]):null,
      refProxy:proxy[pair[0]]?relQuat(proxy[pair[0]]):null};
  }).filter(function(p){return p.proxy&&p.bone;});
  saved.forEach(function(s){s[0].rotation.set(s[1],s[2],s[3]);});
  if(proxy.hips&&savedHipsY!=null)proxy.hips.position.y=savedHipsY;
  heroGroup.updateMatrixWorld(true);
  var restHipsPos=model.restHips?model.restHips.clone():null;
  var blinkT=0;
  /* 每幀暫存物件：retarget 不再逐骨骼 new Quaternion/Vector3（GC 尖峰） */
  var _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),
      _q3=new THREE.Quaternion(),_q4=new THREE.Quaternion(),
      _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3(),
      _ident=new THREE.Quaternion();
  var hipsSm=null,prevYaw=null,lagTilt=0;
  function relQuatT(obj,out){
    obj.getWorldQuaternion(out);
    return out.premultiply(invGroup);
  }
  return {
    /* 選角無武器時手指自然微彎（rest->fist 15%），進世界恢復握拳 */
    setFist:function(on){
      (model._fingerPoses||[]).forEach(function(p){
        p.bone.quaternion.copy(p.rest).slerp(p.fist,on?1:0.15);
      });
    },
    /* attachments: [{obj,bone,proxy,offset(Vector3|null=貼骨),localQuat}] */
    update:function(dt,attachments){
      heroGroup.getWorldQuaternion(invGroup);invGroup.invert();
      heroGroup.getWorldScale(_v3);
      var groupScale=_v3.x||1;
      for(var pi=0;pi<pairs.length;pi++){
        var p=pairs[pi];
        relQuatT(p.proxy,_q1);                       /* qp */
        _q2.copy(p.refProxy).invert();
        _q1.multiply(_q2);                           /* delta（相對旋轉） */
        if(p.w<1){_q4.copy(_ident).slerp(_q1,p.w);_q1.copy(_q4);}
        _q1.multiply(p.refVrm);                      /* qd */
        if(p.bone.parent)relQuatT(p.bone.parent,_q3);else _q3.copy(_ident);
        p.bone.quaternion.copy(_q3.invert().multiply(_q1));
      }
      /* hips 位移：proxy hips 相對 (0,0.98,0) 的偏移 -> 模型局部
         （模型旋轉 PI：x/z 鏡像；除以模型縮放回到公尺）。
         低通平滑：裙髮無 spring bone，靠髖部柔順避免整身剛性彈跳。 */
      if(b.hips&&restHipsPos&&proxy.hips){
        var dx=proxy.hips.position.x,dy=proxy.hips.position.y-0.98,
            dz=proxy.hips.position.z;
        if(!isFinite(dx))dx=0;if(!isFinite(dy))dy=0;if(!isFinite(dz))dz=0;
        dx=Math.max(-0.6,Math.min(0.6,dx));
        dy=Math.max(-0.35,Math.min(0.35,dy)); /* 下壓上限防沉地 */
        dz=Math.max(-0.6,Math.min(0.6,dz));
        var ms=model.group.scale.x||1;
        _v1.set(restHipsPos.x-dx/ms,restHipsPos.y+dy/ms,restHipsPos.z-dz/ms);
        if(!hipsSm)hipsSm=_v1.clone();
        var hk=1-Math.exp(-Math.max(dt,0.001)*22);
        hipsSm.lerp(_v1,hk);
        b.hips.position.copy(hipsSm);
      }
      /* 轉向次級滯後：模型內層反向微傾，裙髮剛性感緩和 */
      var yaw=heroGroup.rotation.y;
      if(prevYaw!=null&&dt>0){
        var dyaw=((yaw-prevYaw+Math.PI*3)%(Math.PI*2))-Math.PI;
        var target=Math.max(-0.06,Math.min(0.06,-dyaw/Math.max(dt,0.001)*0.012));
        lagTilt+=(target-lagTilt)*(1-Math.exp(-dt*7));
        model.inner.rotation.z=isFinite(lagTilt)?lagTilt:0;
      }
      prevYaw=yaw;
      /* 眨眼 */
      blinkT+=dt;
      var cyc=blinkT%3.6;
      var closed=(cyc<0.13||(cyc>0.24&&cyc<0.34&&
        Math.floor(blinkT/3.6)%3===2))?1:0;
      model.blinkMeshes.forEach(function(m){
        if(m.morphTargetInfluences)m.morphTargetInfluences[0]=closed;});
      /* 附件（武器/飾品）世界變換同步（暫存物件，零配置） */
      if(attachments)attachments.forEach(function(at){
        if(!at.obj.parent)return;
        at.bone.getWorldPosition(_v1);               /* desiredPos 暫存 */
        if(at.offset){
          relQuatT(at.proxy,_q1);
          at.proxy.getWorldPosition(_v1);
          heroGroup.getWorldQuaternion(_q2);
          _v2.copy(at.offset).multiplyScalar(groupScale)
            .applyQuaternion(_q2.multiply(_q1));
          _v1.add(_v2);
        }
        heroGroup.getWorldQuaternion(_q2);
        relQuatT(at.proxy,_q1);
        _q2.multiply(_q1).multiply(at.localQuat);    /* desiredQ */
        var parent=at.obj.parent;
        parent.getWorldPosition(_v2);
        parent.getWorldQuaternion(_q3);
        parent.getWorldScale(_v3);
        var parentScale=_v3.x||1;
        at.obj.position.copy(_v1.sub(_v2)
          .applyQuaternion(_q4.copy(_q3).invert())
          .divideScalar(parentScale));
        at.obj.quaternion.copy(_q3.invert().multiply(_q2));
        at.obj.scale.setScalar(groupScale/parentScale);
      });
    }
  };
}
