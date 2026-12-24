/* 《蒼嵐物語》js/fx/update.js — updateEffects/傷害數字/FX API（由 js/fx.js 純切分，載入順序見 index.html；classic script 共享全域） */
function updateEffects(dt){
  fxProcessQueue(dt);            /* 時間軸排程（吃慢動作縮放） */
  fxWindAngle+=dt*0.07;          /* 風向緩慢漂移 */
  updateFxLights(dt);
  sweepConstructs();   /* 構裝看門狗：到期未回收的一律淡出移除 */
  for(var i=effects.length-1;i>=0;i--){
    var e=effects[i];e.t+=dt;
    var f=e.t/e.life;
    if(f>=1){
      scene.remove(e.obj);
      if(e.kind==="points"){if(burstPool.length<72)burstPool.push(e.obj);else disposeObj(e.obj);}
      else if(e.kind==="ghost"){ghostAlive--;if(e.entry&&ghostPool.length<6)ghostPool.push(e.entry);}
      else if(e.kind==="streak"){if(e.entry&&streakPool.length<48)streakPool.push(e.entry);}
      else if(e.kind==="shard"){fxShardAlive--;if(e.entry&&shardPool.length<120)shardPool.push(e.entry);}
      else if(e.kind==="flash"){if(e.entry&&flashPool.length<24)flashPool.push(e.entry);}
      else if(e.kind==="shockring"){if(e.entry&&shockPool.length<24)shockPool.push(e.entry);}
      else if(e.kind==="slash2"){if(e.entry&&slashPool.length<28)slashPool.push(e.entry);}
      else if(e.kind==="ring"){if(e.entry&&ringPool.length<24)ringPool.push(e.entry);}
      else if(e.kind==="trail"){trailAlive--;if(e.entry&&trailPool.length<8)trailPool.push(e.entry);}
      else if(e.kind==="decal"){decalAlive--;if(e.entry&&decalPool.length<24)decalPool.push(e.entry);}
      else if(e.kind==="range"){if(e.entry&&ringPool.length<24)ringPool.push(e.entry);}
      else if(e.kind==="attach"){if(e.entry&&attachPool.length<16)attachPool.push(e.entry);}
      else if(e.kind==="erupt"){eruptAlive=Math.max(0,eruptAlive-1);disposeObj(e.obj);}
      else disposeObj(e.obj);
      effects.splice(i,1);continue;
    }
    if(e.kind==="points"){
      var p=e.obj.geometry.attributes.position;
      var phases=e.obj.userData.phase||[];
      for(var j=0;j<(e.count||e.vel.length);j++){
        var v=e.vel[j];v.y-=(e.grav==null?7:e.grav)*dt;
        v.x*=Math.pow(0.35,dt);v.z*=Math.pow(0.35,dt);
        /* 偽 curl 湍流：軌跡不再直線放射 */
        var ph=phases[j]||0,tt=e.t*6+ph;
        v.x+=Math.sin(tt+p.getY(j)*1.7)*dt*2.6;
        v.z+=Math.cos(tt*0.9+p.getX(j)*0.4)*dt*2.6;
        v.y+=Math.sin(tt*1.3)*dt*1.1;
        fxWindVec(_fxWind);v.x+=_fxWind.x*dt;v.z+=_fxWind.z*dt;
        var nx=p.getX(j)+v.x*dt,ny=p.getY(j)+v.y*dt,nz=p.getZ(j)+v.z*dt;
        var pgy=groundH(nx,nz)+0.07;
        if(ny<pgy){ /* 落地：彈跳＋貼地滑散，不穿地被切 */
          ny=pgy;
          if(v.y<0)v.y=-v.y*0.38;
          v.x*=0.72;v.z*=0.72;
        }
        p.setXYZ(j,nx,ny,nz);
      }
      p.needsUpdate=true;
      e.obj.material.opacity=0.95*fxEnvelope(f,0.08,0.5);
      if(e.baseSize==null)e.baseSize=e.obj.material.size;
      e.obj.material.size=e.baseSize*(0.55+0.75*fxEaseOutCubic(Math.min(1,f*2.4)))
        *(1-0.4*fxSmooth(0.6,1,f));
    }else if(e.kind==="ring"){
      e.entry.mat.uniforms.uTime.value=e.t;
      e.entry.mat.uniforms.uProgress.value=f;
      e.entry.mat.uniforms.uOpacity.value=0.9*fxEnvelope(f,0.06,0.62);
    }else if(e.kind==="slash"){
      e.obj.rotation.z+=e.spin*dt;
      e.obj.material.opacity=0.8*(1-f);
      var sc=(e.baseScale||1)*(1+f*0.45);
      e.obj.scale.set(sc*(e.baseSX||1),sc*(e.baseSY||1),sc);
    }else if(e.kind==="swordrain"){
      e.obj.position.y-=16*dt;
      e.obj.rotation.y+=9*dt;
    }else if(e.kind==="tornado"){
      e.obj.rotation.y+=11*dt;
      var grow=fxEaseOutBack(Math.min(1,f*4))*(1-0.5*fxSmooth(0.72,1,f));
      e.obj.scale.set(Math.max(0.01,grow*(1+0.08*Math.sin(e.t*13))),1,Math.max(0.01,grow*(1-0.08*Math.sin(e.t*13))));
      e.obj.rotation.z=Math.sin(e.t*5.1)*0.05*(1-f);e.obj.rotation.x=Math.cos(e.t*4.3)*0.05*(1-f);
    }else if(e.kind==="erupt"){
      updateErupt(e,dt,f);
    }else if(e.kind==="pillar"){
      /* 快速竄起 → 搖曳 → 收縮消散 */
      var up=fxEaseOutQuart(Math.min(1,f/0.16));
      var down=1-fxSmooth(0.55,1,f);
      var flick=1+Math.sin(e.t*34+e.spin*7)*0.08;
      e.obj.scale.set(flick*(0.55+0.45*up),Math.max(0.01,up*(0.35+0.65*down)),flick*(0.55+0.45*up));
      e.obj.rotation.y+=e.spin*(1-f*0.6)*dt;
      e.obj.rotation.z=Math.sin(e.t*9+e.spin)*0.045;e.obj.rotation.x=Math.cos(e.t*7.4+e.spin)*0.045;
      e.obj.children.forEach(function(c,ci){
        c.material.opacity=(ci===1?0.95:0.75)*fxEnvelope(f,0.1,0.55);});
    }else if(e.kind==="ghost"){
      e.mat.opacity=0.32*fxEnvelope(f,0.05,0.35);
      e.obj.position.y+=dt*0.25;
    }else if(e.kind==="meteor"){
      e.obj.position.addScaledVector(e.vel,dt);
      e.obj.rotation.x+=7*dt;e.obj.rotation.y+=5*dt;
      if(Math.random()<dt*16)
        elemBurst(e.obj.position.clone(),e.elem||"fire",2,0.5,0.42,0.4,0.6);
      if(e.obj.position.y<=groundH(e.obj.position.x,e.obj.position.z)+0.3&&!e.boom){
        e.boom=true;e.t=e.life; /* 下一幀移除 */
        var mp=e.obj.position.clone();mp.y=groundH(mp.x,mp.z)+0.4;
        elemBurst(mp,e.elem||"fire",22,3.4,0.75,0.46,5);
        ringFx(mp,(PILLAR_COLORS[e.elem]||PILLAR_COLORS.fire)[0],2.6,0.5,mp.y-0.15);
        if(Math.random()<0.5)elemPillar(mp.x,mp.z,rand(2.6,4),0.75,0.75,e.elem||"fire");
      }
    }else if(e.kind==="windblade"){
      e.vel.multiplyScalar(Math.pow(0.55,dt));
      e.obj.position.addScaledVector(e.vel,dt);
      e.obj.rotation.z+=e.spin*(1-f*0.55)*dt;
      if(e.mat){e.mat.uniforms.uProgress.value=fxEaseInOut(Math.min(1,f*1.15));
        e.mat.uniforms.uOpacity.value=0.95*fxEnvelope(f,0.08,0.6);
        e.mat.uniforms.uGroundY.value=groundH(e.obj.position.x,e.obj.position.z);}
      if(Math.random()<dt*18)elemBurst(e.obj.position.clone(),e.elem||"wind",2,0.5,0.4,0.34,0.4);
    }else if(e.kind==="windring"){
      e.obj.position.y+=e.rise*(1-f*0.7)*dt;
      e.obj.rotation.z+=6*(1-f*0.6)*dt;
      e.mat.uniforms.uProgress.value=f;
      e.mat.uniforms.uOpacity.value=0.9*fxEnvelope(f,0.08,0.6);
    }else if(e.kind==="scorch"){
      e.obj.material.uniforms.uOpacity.value=
        0.55*fxEnvelope(f,0.1,0.45)*(0.85+Math.sin(e.t*9)*0.15);
      if(Math.random()<dt*14){
        var sa=rand(0,TAU),sr=Math.sqrt(Math.random())*e.maxR;
        elemBurst(new THREE.Vector3(e.obj.position.x+Math.cos(sa)*sr,e.obj.position.y+0.25,e.obj.position.z+Math.sin(sa)*sr),e.elem||"fire",2,0.4,0.9,0.34,2.6);
      }
    }else if(e.kind==="groundsig"){
      var gs=0.2+0.8*fxEaseOutCubic(Math.min(1,f*2.6));
      e.obj.scale.set(gs,1,gs);
      e.obj.rotation.y+=(e.rot||0)*(1-f*0.65)*dt;
      var genv=fxEnvelope(f,0.16,0.52);
      if(e.ribbonMat)e.ribbonMat.uniforms.uTime.value=e.t;
      if(e.discMat)e.discMat.uniforms.uTime.value=e.t;
      if(e.ribbonMat)e.ribbonMat.uniforms.uOpacity.value=
        0.95*genv*(0.9+0.1*Math.sin(e.t*7.1));   /* 呼吸脈動 */
      if(e.discMat)e.discMat.uniforms.uOpacity.value=0.42*genv*(0.88+0.12*Math.sin(e.t*6.3));
    }else if(e.kind==="helix"){
      e.obj.rotation.y+=(e.rot||8)*dt;
      var hy=fxEaseOutQuart(Math.min(1,f/0.25));
      e.obj.scale.set(0.7+0.3*hy,Math.max(0.01,hy),0.7+0.3*hy);
      var ho=0.9*fxEnvelope(f,0.18,0.55);
      e.mats.forEach(function(m){m.opacity=ho;});
    }else if(e.kind==="streak"){
      e.vel.multiplyScalar(Math.pow(0.4,dt));
      /* 湍流微擾：軌跡不再筆直 */
      e.obj.position.x+=Math.sin(e.t*21+e.obj.position.z)*dt*0.7;
      e.obj.position.y+=Math.cos(e.t*17+e.obj.position.x)*dt*0.5;
      e.obj.position.addScaledVector(e.vel,dt);
      fxSetGroundY(e.mat,groundH(e.obj.position.x,e.obj.position.z));
      e.mat.opacity=0.92*fxEnvelope(f,0.06,0.45);
    }else if(e.kind==="halo"){
      if(!e.flat)e.obj.position.y+=dt*0.55*(1-f*0.6);
      e.mat.uniforms.uProgress.value=f;
      e.mat.uniforms.uOpacity.value=0.95*fxEnvelope(f,0.08,0.6)*(0.9+0.1*Math.sin(e.t*11));
    }else if(e.kind==="bloom"){
      var bf=fxEaseOutBack(Math.min(1,f*2.4));
      var open=0.16+0.62*bf;
      e.petals.forEach(function(p){
        p.position.set(Math.cos(p.userData.a)*open,0.1+0.22*bf,Math.sin(p.userData.a)*open);
        p.material.rotation=p.userData.a+ (1-bf)*0.9;
      });
      e.obj.scale.setScalar(Math.max(0.01,e.baseScale*(0.35+0.85*bf)*(1-0.25*fxSmooth(0.7,1,f))));
      e.obj.position.y=e.gy+0.55+Math.sin(e.t*3.2)*0.07;
      e.obj.rotation.y+=dt*0.9;
      var bo=0.95*fxEnvelope(f,0.12,0.6);
      e.mats.forEach(function(m){m.opacity=bo;});
    }else if(e.kind==="feather"){
      e.obj.position.y-=dt*0.85;
      var fgy2=groundH(e.obj.position.x,e.obj.position.z);
      if(e.obj.position.y<fgy2+0.4)e.obj.position.y=fgy2+0.4;
      e.obj.position.x+=Math.sin(e.t*3.1+e.phase)*dt*1.1+e.vx*dt;
      e.obj.position.z+=Math.cos(e.t*2.7+e.phase)*dt*1.1+e.vz*dt;
      if(e.mat)e.mat.rotation+=dt*1.6*(1-f*0.5);
      e.obj.material.opacity=0.95*fxEnvelope(f,0.12,0.65)*
        (0.25+0.75*fxGroundAlphaJS(e.obj.position.y,fgy2,0.4));
    }else if(e.kind==="orbit"){
      e.obj.rotation.y+=dt*7.5;
      e.obj.position.y+=dt*0.35;
      var oo=0.95*fxEnvelope(f,0.15,0.6)*(0.88+0.12*Math.sin(e.t*9));
      e.mats.forEach(function(m){m.opacity=oo;});
      e.obj.children.forEach(function(c){if(c.material)c.material.rotation+=dt*2.4;});
    }else if(e.kind==="snowflake"){
      e.obj.rotation.z+=dt*1.9;
      var ss=e.baseScale*(0.4+0.9*fxEaseOutBack(Math.min(1,f*2.2)))*(1-0.3*fxSmooth(0.65,1,f));
      e.obj.scale.setScalar(Math.max(0.01,ss));
      e.mat.opacity=0.95*fxEnvelope(f,0.14,0.55);
    }else if(e.kind==="flamewall"){
      e.vel.multiplyScalar(Math.pow(0.35,dt));
      e.obj.position.addScaledVector(e.vel,dt);
      /* 火牆推進時貼齊地形高度，底部不被斜坡硬切 */
      var fwgy=groundH(e.obj.position.x,e.obj.position.z);
      fxSetGroundY(e.mat,fwgy);
      e.obj.position.y=lerp(e.obj.position.y,fwgy+(e.baseH||2.3),1-Math.exp(-dt*7));
      e.obj.scale.y=0.7+0.65*fxEaseOutCubic(f);
      e.obj.scale.x=e.obj.scale.z=1+0.25*fxEaseOutCubic(f);
      e.mat.opacity=(e.mat.color.getHex()===0xffd166?0.7:0.85)*fxEnvelope(f,0.12,0.5);
    }else if(e.kind==="bolt"){
      e.obj.material.opacity=0.95*fxEnvelope(f,0.04,0.3)*(0.75+0.25*Math.sin(e.t*90));
    }else if(e.kind==="shard"){
      e.vel.y-=e.grav*dt;
      var drag=Math.pow(0.32,dt);
      e.vel.x*=drag;e.vel.z*=drag;
      /* 偽 curl 湍流（依時間+種子+位置），軌跡有機不僵硬 */
      var ct=e.t*5.2+e.phase;
      e.vel.x+=Math.sin(ct+e.obj.position.y*1.4)*dt*3.0;
      e.vel.z+=Math.cos(ct*0.87+e.obj.position.x*0.35)*dt*3.0;
      e.vel.y+=Math.sin(ct*1.31+e.phase)*dt*1.3;
      fxWindVec(_fxWind);e.vel.addScaledVector(_fxWind,dt*(e.entry.solid?0.25:1));
      /* 局部渦流：繞玩家切線擾動，碎片有被氣流捲動感 */
      if(typeof G!=="undefined"){
        var vdx=e.obj.position.x-G.px,vdz=e.obj.position.z-G.pz;
        var vd=Math.hypot(vdx,vdz);
        if(vd>0.4&&vd<7){e.vel.x+=(-vdz/vd)*dt*1.1;e.vel.z+=(vdx/vd)*dt*1.1;}
      }
      e.obj.position.addScaledVector(e.vel,dt);
      if(e.sway){
        e.obj.position.x+=Math.sin(e.t*7+e.phase)*dt*1.5*(1-f*0.5);
        e.obj.position.z+=Math.cos(e.t*6.2+e.phase)*dt*1.5*(1-f*0.5);
      }
      /* 落地處理：實體碎石彈跳滑散；軟粒子貼地溶散+上推，不被地板硬切 */
      var sgy2=groundH(e.obj.position.x,e.obj.position.z);
      var srad=Math.max(0.12,e.baseSY*fxScaleCurve(Math.max(0,f))*0.5);
      e.groundFade=1;
      if(e.obj.position.y<sgy2+srad){
        if(e.entry.solid){
          e.obj.position.y=sgy2+srad;
          if(e.vel.y<0)e.vel.y=-e.vel.y*0.42;
          e.vel.x*=0.7;e.vel.z*=0.7;
        }else{
          e.obj.position.y=Math.max(e.obj.position.y,sgy2+srad*0.55);
          if(e.vel.y<0)e.vel.y*=0.25;
          e.groundFade=0.2+0.8*fxGroundAlphaJS(e.obj.position.y,sgy2,srad);
        }
      }
      var spinDecay=1-f*0.75;
      if(e.entry.solid){
        e.obj.rotation.x+=e.spinX*spinDecay*dt;
        e.obj.rotation.y+=e.spinY*spinDecay*dt;
      }else e.entry.mat.rotation+=e.spinX*0.45*spinDecay*dt;
      var sCurve=fxScaleCurve(f);
      var spdStretch=1+Math.min(0.55,e.vel.length()*0.045)*(1-f*0.6);
      e.obj.scale.set(e.baseSX*sCurve,e.baseSY*sCurve*spdStretch,(e.baseScale||1)*sCurve*spdStretch);
      if(e.colHot)fxColorRamp(e.entry.mat,e.colHot,e.colMain,f);
      e.entry.mat.opacity=0.95*fxEnvelope(f,0.1,0.52)*(e.groundFade==null?1:e.groundFade);
    }else if(e.kind==="flash"){
      /* scale overshoot 彈性爆發 */
      var fr=e.maxR*(0.2+1.2*fxEaseOutBack(Math.min(1,f*1.7)))*(1-0.25*fxSmooth(0.6,1,f));
      var fStretch=1+0.16*Math.sin(e.t*31);
      e.entry.core.scale.set(Math.max(0.01,fr*fStretch),Math.max(0.01,fr/fStretch),1);
      e.entry.halo.scale.set(Math.max(0.01,fr*2.6/fStretch),Math.max(0.01,fr*2.6*fStretch),1);
      var fenv=fxEnvelope(f,0.05,0.35);
      var fgy=groundH(e.obj.position.x,e.obj.position.z);
      var fgfade=0.25+0.75*fxGroundAlphaJS(e.obj.position.y,fgy,e.maxR*0.7);
      e.entry.coreMat.opacity=0.85*fenv*fgfade;
      e.entry.haloMat.opacity=0.24*fenv*fgfade*(0.88+0.12*Math.sin(e.t*47));
      if(e.entry.colMain)
        e.entry.coreMat.color.copy(e.entry.colMain)
          .lerp(new THREE.Color(0xffffff),0.65*(1-f));
    }else if(e.kind==="shockring"){
      e.entry.mat.uniforms.uTime.value=e.t;
      e.entry.mat.uniforms.uProgress.value=f;
      e.entry.mat.uniforms.uOpacity.value=0.95*fxEnvelope(f,0.05,0.6);
    }else if(e.kind==="slash2"){
      e.obj.rotation.z+=e.spin*Math.pow(1-f,1.6)*dt;
      var sc2=(e.baseScale||1)*(0.82+0.5*fxEaseOutCubic(f));
      /* 沿掃掠方向拉伸、垂直壓縮（形變），軸微傾斜搖擺 */
      var stretch=1+0.22*Math.sin(Math.min(1,f*1.4)*Math.PI);
      e.obj.scale.set(sc2*(e.baseSX||1)*stretch,sc2*(e.baseSY||1)/Math.sqrt(stretch),sc2);
      e.obj.rotation.x=Math.sin(e.t*19)*0.06*(1-f);
      var sweep=fxEaseInOut(Math.min(1,f));   /* 先慢後快再緩 */
      e.entry.outerMat.uniforms.uTime.value=e.t;
      e.entry.innerMat.uniforms.uTime.value=e.t;
      e.entry.outerMat.uniforms.uProgress.value=sweep;
      e.entry.innerMat.uniforms.uProgress.value=Math.min(1,fxEaseInOut(Math.min(1,f*1.12)));
      var senv=fxEnvelope(f,0.05,0.7);
      e.entry.outerMat.uniforms.uOpacity.value=0.75*senv;
      e.entry.innerMat.uniforms.uOpacity.value=0.95*senv;
    }else if(e.kind==="trail"){
      updateTrail(e,dt,f);
    }else if(e.kind==="decal"){
      e.entry.mat.uniforms.uTime.value=e.t;
      /* linger：緩浮現、長時間停留、末段溶散（呼吸微顫） */
      e.entry.mat.uniforms.uOpacity.value=
        0.5*fxEnvelope(f,0.12,0.55)*(0.9+0.1*Math.sin(e.t*5.3));
    }else if(e.kind==="range"){
      e.entry.mat.uniforms.uTime.value=e.t;
      /* 範圍圈：邊界停在半徑附近脈動（progress 停在 0.82 附近呼吸） */
      e.entry.mat.uniforms.uProgress.value=0.82+0.05*Math.sin(e.t*10);
      e.entry.mat.uniforms.uOpacity.value=0.75*fxEnvelope(f,0.1,0.62)
        *(0.82+0.18*Math.sin(e.t*10));
      var rPulse=e.radius*(1+0.02*Math.sin(e.t*10));
      e.obj.scale.set(rPulse,rPulse,1);
    }else if(e.kind==="attach"){
      var en=e.enemy;
      if(!en||en.dead){e.t=e.life;}
      else{
        var aEnv=fxEnvelope(f,0.12,0.5);
        for(var ai=0;ai<3;ai++){
          var sp=e.obj.children[ai];
          var aa=e.phase+e.t*(3.2+ai*0.9)+ai*TAU/3;
          var rr=(en.def.radius||0.6)*(1.15+0.18*Math.sin(e.t*7+ai*2));
          sp.position.set(en.x+Math.cos(aa)*rr,
            en.y+(en.def.barY||1.2)*en.scale*(0.45+0.22*Math.sin(e.t*5+ai*2.1)),
            en.z+Math.sin(aa)*rr);
          var asc=(e.big?1.5:1.05)*(0.8+0.35*Math.sin(e.t*11+ai*2.4));
          sp.scale.set(asc,asc*1.25,1);
          e.entry.mats[ai].opacity=(ai===0?0.34:0.5)*aEnv;
        }
        if(Math.random()<dt*(e.big?10:6))
          spawnShards(new THREE.Vector3(en.x,en.y+0.9*en.scale,en.z),
            e.elem||"light",1,0.7,0.45,0.7,1.6,"radial");
      }
    }else if(e.kind==="fadeObj"){
      /* 構裝淡出：透明度歸零＋微微上升縮小，結束由上方統一移除 dispose */
      var fo=1-fxSmooth(0.05,1,f);
      e.mats.forEach(function(en){en.m.opacity=en.o*fo;});
      e.obj.position.y+=dt*0.9*(1-f*0.6);
      var fs=(e.baseScale||1)*(1-0.22*fxEaseOutCubic(f));
      e.obj.scale.set(fs,fs,fs);
    }
  }
}

/* 傷害數字（HTML 投影） */
var dmgPool=[],dmgFree=[];
function dmgNum(worldPos,text,cls){
  var el=dmgFree.pop();
  if(!el){el=document.createElement("div");$("dmgLayer").appendChild(el);}
  el.className="dmg "+(cls||"");el.textContent=text;el.style.opacity="1";
  dmgPool.push({el:el,pos:worldPos.clone().add(new THREE.Vector3(rand(-0.4,0.4),rand(0,0.4),rand(-0.4,0.4))),t:0});
  if(dmgPool.length>42){var old=dmgPool.shift();old.el.style.opacity="0";dmgFree.push(old.el);}
}
var _v=new THREE.Vector3();
function updateDmg(dt){
  for(var i=dmgPool.length-1;i>=0;i--){
    var d=dmgPool[i];d.t+=dt;d.pos.y+=dt*1.7;
    if(d.t>0.95){d.el.style.opacity="0";dmgFree.push(d.el);dmgPool.splice(i,1);continue}
    _v.copy(d.pos).project(camera);
    if(_v.z>1){d.el.style.opacity="0";continue}
    d.el.style.left=((_v.x*0.5+0.5)*viewW)+"px";
    d.el.style.top=((-_v.y*0.5+0.5)*viewH)+"px";
    d.el.style.opacity=String(1-Math.max(0,d.t-0.55)/0.4);
    var s=d.t<0.14?0.6+d.t/0.14*0.55:1.15-Math.min(0.15,(d.t-0.14)*0.3);
    d.el.style.transform="translate(-50%,-50%) scale("+s+")";
  }
}

/* ===== FX 對外 API（其他系統只經此入口，不摸特效內部池/佇列） ===== */
var FX={
  hit:hitFx,swing:swingFx,cast:castFx,finale:finaleFx,
  gather:chargeGatherFx,decal:groundDecalFx,range:rangeRingFx,
  attach:attachFx,after:fxAfter,update:updateEffects
};
