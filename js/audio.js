/* 《蒼嵐物語》js/audio.js — 音效＋程序化 BGM/環境音層（WebAudio 合成，無外部音檔）。
   依賴：無（區域/晝夜/仇恨狀態在 updateAudio 時才讀全域，載入期不碰）。
   對外：SFX、audio()、AUDIO_CFG、setAudioSettings、refreshAudioUI、updateAudio。
   classic script，依 index.html 載入順序共享全域；勿改順序。
   啟動政策：AudioContext 與 BGM 排程只在首次使用者互動（pointerdown/keydown，
   capture 階段先於遊戲按鈕處理）後建立/啟動，符合瀏覽器 autoplay 政策；
   互動前呼叫 tone/SFX 只會靜默略過，不偷跑。 */
/* ================= 音量設定（存檔欄位 audio，見 save.js v2） ================= */
var AUDIO_CFG={music:0.65,sfx:0.9,muted:false};
function clampVol(v,d){v=(typeof v==="number"&&isFinite(v))?v:d;
  return Math.max(0,Math.min(1,v));}
function setAudioSettings(cfg){
  if(cfg&&typeof cfg==="object"){
    AUDIO_CFG.music=clampVol(cfg.music,AUDIO_CFG.music);
    AUDIO_CFG.sfx=clampVol(cfg.sfx,AUDIO_CFG.sfx);
    if(typeof cfg.muted==="boolean")AUDIO_CFG.muted=cfg.muted;
  }
  applyAudioGains();
  refreshAudioUI();
  return AUDIO_CFG;
}
function refreshAudioUI(){
  if(typeof document==="undefined")return;
  var m=document.getElementById("musicVol"),s=document.getElementById("sfxVol"),
      b=document.getElementById("muteBar");
  if(m)m.value=Math.round(AUDIO_CFG.music*100);
  if(s)s.value=Math.round(AUDIO_CFG.sfx*100);
  var mv=document.getElementById("musicVolVal"),sv=document.getElementById("sfxVolVal");
  if(mv)mv.textContent=Math.round(AUDIO_CFG.music*100)+"%";
  if(sv)sv.textContent=Math.round(AUDIO_CFG.sfx*100)+"%";
  if(b)Array.prototype.forEach.call(b.children,function(btn){
    btn.classList.toggle("on",(btn.getAttribute("data-mute")==="1")===AUDIO_CFG.muted);
  });
}
/* ================= 音訊圖：master ← music / sfx / ambience ================= */
var AC=null,audioUnlocked=false;
var masterGain=null,musicGain=null,sfxGain=null,ambGain=null,musicFilter=null;
function audio(){
  if(!audioUnlocked)return null;   /* 首次互動前不建立 context */
  if(!AC){
    try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return null;}
    masterGain=AC.createGain();masterGain.connect(AC.destination);
    musicFilter=AC.createBiquadFilter();
    musicFilter.type="lowpass";musicFilter.frequency.value=5200;musicFilter.Q.value=0.4;
    musicGain=AC.createGain();
    musicFilter.connect(musicGain);musicGain.connect(masterGain);
    sfxGain=AC.createGain();sfxGain.connect(masterGain);
    ambGain=AC.createGain();ambGain.connect(masterGain);
    applyAudioGains();
    startAmbience();
    startMusicScheduler();
  }
  if(AC.state==="suspended"){var rp=AC.resume();if(rp&&rp.catch)rp.catch(function(){});}
  return AC;
}
function applyAudioGains(){
  if(!AC||!masterGain)return;
  var t=AC.currentTime;
  masterGain.gain.setTargetAtTime(AUDIO_CFG.muted?0:1,t,0.05);
  musicGain.gain.setTargetAtTime(AUDIO_CFG.music*0.5,t,0.08);
  sfxGain.gain.setTargetAtTime(AUDIO_CFG.sfx,t,0.05);
  ambGain.gain.setTargetAtTime(AUDIO_CFG.music*0.55,t,0.12);
}
if(typeof document!=="undefined"){
  var unlockAudio=function(){
    if(audioUnlocked)return;
    audioUnlocked=true;
    audio();   /* 在手勢處理中建立並 resume，BGM/環境音隨即啟動 */
  };
  document.addEventListener("pointerdown",unlockAudio,true);
  document.addEventListener("keydown",unlockAudio,true);
  document.addEventListener("touchstart",unlockAudio,true);
}
function tone(f0,f1,dur,type,vol,delay){
  var ac=audio();if(!ac)return;
  var t=ac.currentTime+(delay||0);
  var o=ac.createOscillator(),g=ac.createGain();
  o.type=type||"sine";
  o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  g.gain.setValueAtTime(vol||0.12,t);
  g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g);g.connect(sfxGain);o.start(t);o.stop(t+dur+0.02);
}
function noiseBurst(dur,vol,freq){
  var ac=audio();if(!ac)return;
  var n=Math.floor(ac.sampleRate*dur),buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);
  for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  var src=ac.createBufferSource();src.buffer=buf;
  var f=ac.createBiquadFilter();f.type="bandpass";f.frequency.value=freq||900;f.Q.value=0.7;
  var g=ac.createGain();g.gain.value=vol||0.15;
  src.connect(f);f.connect(g);g.connect(sfxGain);src.start();
}
var SFX={
  swing:function(n){noiseBurst(0.14,0.10,1400+n*500)},
  fireSwing:function(n){noiseBurst(0.2,0.13,650+n*250);noiseBurst(0.16,0.08,2100);tone(196+n*98,98,0.18,"sawtooth",0.045)},
  windSwing:function(n){noiseBurst(0.22,0.13,1900+n*350);tone(1318+n*220,659,0.2,"sine",0.05)},
  heavyBoom:function(){tone(110,30,0.8,"sine",0.32);noiseBurst(0.8,0.22,300);noiseBurst(0.55,0.16,2000);tone(1568,2349,0.4,"sine",0.07,0.04);tone(784,392,0.5,"triangle",0.1,0.02)},
  hit:function(){tone(220,70,0.12,"square",0.10);noiseBurst(0.08,0.08,700)},
  crit:function(){tone(880,1320,0.16,"triangle",0.14);tone(1760,1760,0.1,"sine",0.07,0.03)},
  hurt:function(){tone(320,140,0.18,"sawtooth",0.10)},
  skill:function(){noiseBurst(0.4,0.16,600);tone(500,1500,0.35,"sine",0.08)},
  windCharge:function(){noiseBurst(0.5,0.13,500);tone(660,1320,0.42,"sine",0.07);tone(990,1980,0.38,"triangle",0.05,0.08)},
  windSlash:function(){noiseBurst(0.3,0.2,1900);noiseBurst(0.45,0.13,750);tone(1568,784,0.3,"sine",0.06)},
  windBoom:function(){tone(160,42,0.7,"sine",0.3);noiseBurst(0.75,0.22,380);noiseBurst(0.4,0.14,2200);tone(2093,2637,0.35,"sine",0.07,0.05)},
  ult:function(){tone(392,392,0.5,"triangle",0.13);tone(587,587,0.5,"triangle",0.12,0.1);tone(784,1175,0.65,"triangle",0.13,0.2);noiseBurst(0.8,0.12,500)},
  fireCharge:function(){noiseBurst(0.65,0.14,420);tone(196,392,0.6,"sawtooth",0.05);tone(587,880,0.5,"triangle",0.09,0.18)},
  fireBoom:function(){tone(120,32,0.85,"sine",0.34);tone(65,28,1.0,"triangle",0.3,0.04);noiseBurst(0.9,0.24,260);noiseBurst(0.5,0.16,1400)},
  crackle:function(){noiseBurst(0.16,0.07,2400);noiseBurst(0.12,0.05,3100)},
  jump:function(){tone(420,760,0.16,"sine",0.06)},
  pickup:function(){tone(990,990,0.09,"sine",0.09);tone(1480,1480,0.14,"sine",0.09,0.07)},
  chest:function(){[523,659,784,1047].forEach(function(f,i){tone(f,f,0.22,"triangle",0.11,i*0.09)})},
  levelup:function(){[440,554,659,880].forEach(function(f,i){tone(f,f,0.3,"triangle",0.12,i*0.11)})},
  die:function(){tone(300,50,0.4,"square",0.09)},
  shoot:function(){tone(1200,300,0.22,"sawtooth",0.05)},
  slam:function(){tone(90,35,0.45,"sine",0.28);noiseBurst(0.35,0.2,180)},
  iceSwing:function(n){noiseBurst(0.18,0.09,3200+n*400);tone(1568+n*220,2093,0.16,"sine",0.05);tone(2637,3136,0.12,"sine",0.035,0.03)},
  thunderSwing:function(n){noiseBurst(0.12,0.13,2600);tone(220+n*110,55,0.16,"sawtooth",0.06);tone(1760,880,0.1,"square",0.035)},
  lightSwing:function(n){tone(1047+n*180,1568,0.22,"sine",0.06);tone(1568+n*180,2093,0.2,"triangle",0.045,0.04)},
  iceBoom:function(){tone(2093,1047,0.5,"sine",0.1);noiseBurst(0.5,0.16,3400);tone(3136,4186,0.3,"sine",0.05,0.05);tone(180,60,0.6,"sine",0.22)},
  thunderBoom:function(){tone(90,32,0.8,"sine",0.34);noiseBurst(0.35,0.24,2800);noiseBurst(0.7,0.2,320);tone(2349,1175,0.25,"square",0.05)},
  zap:function(){noiseBurst(0.1,0.11,3600);tone(2093,1047,0.1,"square",0.04)},
  lightBoom:function(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,f,0.55,"triangle",0.1,i*0.07)});noiseBurst(0.6,0.08,2400)},
  freeze:function(){tone(2637,2093,0.28,"sine",0.07);noiseBurst(0.22,0.07,3800)},
  buy:function(){tone(1047,1047,0.1,"triangle",0.11);tone(1568,1568,0.16,"triangle",0.11,0.08);tone(2093,2093,0.2,"sine",0.07,0.16)},
  equip:function(){noiseBurst(0.14,0.08,1800);tone(784,1175,0.16,"triangle",0.09,0.03)},
  potion:function(){tone(587,880,0.18,"sine",0.09);tone(880,1175,0.22,"sine",0.08,0.1);noiseBurst(0.2,0.05,1200)},
  deny:function(){tone(220,165,0.18,"square",0.07)},
  waterSwing:function(n){tone(880+n*220,1320+n*220,0.16,"sine",0.07);noiseBurst(0.14,0.05,900)},
  grassSwing:function(n){noiseBurst(0.1,0.09,2400);tone(392+n*98,784,0.14,"triangle",0.07)},
  rockSwing:function(n){noiseBurst(0.24,0.14,420+n*120);tone(130+n*40,55,0.22,"sawtooth",0.05)},
  waterBoom:function(){tone(660,220,0.6,"sine",0.16);noiseBurst(0.6,0.16,700);tone(1320,1760,0.35,"sine",0.06,0.05)},
  grassBoom:function(){noiseBurst(0.5,0.15,1600);tone(523,784,0.4,"triangle",0.1);tone(784,1047,0.4,"triangle",0.08,0.08)},
  rockBoom:function(){tone(75,28,0.9,"sine",0.36);noiseBurst(0.7,0.24,200);noiseBurst(0.4,0.14,900)},
  splash:function(){noiseBurst(0.35,0.14,750);noiseBurst(0.22,0.08,1600);tone(520,240,0.25,"sine",0.05)},
  deathSting:function(){tone(392,392,0.5,"triangle",0.1);tone(311,311,0.6,"triangle",0.1,0.28);tone(262,196,1.1,"sine",0.11,0.6);noiseBurst(0.9,0.05,420)},
  reviveChime:function(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,f,0.55,"sine",0.09,i*0.1)})},
  questDone:function(){[659,784,988].forEach(function(f,i){tone(f,f,0.3,"triangle",0.1,i*0.09)})},
  achieve:function(){[784,988,1175,1568].forEach(function(f,i){tone(f,f,0.4,"triangle",0.09,i*0.1)})},
  levelBanner:function(){[440,554,659,880,1109].forEach(function(f,i){tone(f,f,0.5,"triangle",0.1,i*0.12)});noiseBurst(0.7,0.06,2400)}
};

/* ================= 程序化 BGM：區域和弦墊＋旋律＋戰鬥節奏層 =================
   每區一組根音/調式/和弦進行（半音偏移），排程器以 lookahead 逐小節排音，
   換區在下一小節自然轉調；夜晚降八度、旋律變疏、濾波變暗。
   戰鬥層：updateAudio 偵測仇恨中（chase/alert 且距離內）敵人，
   combatLevel 平滑升降，>0.25 時疊加鼓點/低音脈衝，不另開一首戰鬥曲。 */
var MUSIC_ZONES={
  plain:  {root:196.00,scale:[0,2,4,7,9], prog:[[0,4,7],[9,0,4],[5,9,0],[7,11,2]],bar:3.6,wave:"triangle"},
  forest: {root:174.61,scale:[0,2,3,7,9], prog:[[0,3,7],[8,0,3],[5,8,0],[10,2,5]],bar:4.0,wave:"sine"},
  lake:   {root:220.00,scale:[0,2,4,7,11],prog:[[0,4,7,11],[9,0,4],[5,9,0],[7,11,2]],bar:4.2,wave:"sine"},
  snow:   {root:261.63,scale:[0,2,4,6,9], prog:[[0,4,7],[9,0,4],[11,2,6],[7,11,2]],bar:4.4,wave:"sine"},
  volcano:{root:146.83,scale:[0,1,5,7,8], prog:[[0,3,7],[1,5,8],[8,0,3],[7,10,2]],bar:3.2,wave:"triangle"},
  ruins:  {root:164.81,scale:[0,2,3,5,8], prog:[[0,3,7],[5,8,0],[8,0,3],[3,7,10]],bar:4.0,wave:"triangle"}
};
var musicState={zone:"plain",night:0,combat:0,bar:0,nextT:0,timer:null,step:0};
function musicFreq(root,semi,oct){return root*Math.pow(2,(semi+(oct||0)*12)/12);}
function padNote(freq,t,dur,vol,wave){
  var o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain();
  o.type=wave||"triangle";o.frequency.value=freq;
  o2.type="sine";o2.frequency.value=freq*2.003;
  var g2=AC.createGain();g2.gain.value=0.22;
  g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(vol,t+dur*0.3);
  g.gain.setValueAtTime(vol,t+dur*0.62);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(musicFilter);
  o.start(t);o2.start(t);o.stop(t+dur+0.05);o2.stop(t+dur+0.05);
}
function pluckNote(freq,t,vol){
  var o=AC.createOscillator(),g=AC.createGain();
  o.type="sine";o.frequency.value=freq;
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.0001,t+1.15);
  o.connect(g);g.connect(musicFilter);o.start(t);o.stop(t+1.25);
}
function drumHit(t,kind,vol){
  if(kind==="kick"){
    var o=AC.createOscillator(),g=AC.createGain();
    o.type="sine";
    o.frequency.setValueAtTime(118,t);
    o.frequency.exponentialRampToValueAtTime(46,t+0.16);
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.2);
    o.connect(g);g.connect(musicGain);o.start(t);o.stop(t+0.24);
  }else{
    var n=Math.floor(AC.sampleRate*0.06),buf=AC.createBuffer(1,n,AC.sampleRate),
        d=buf.getChannelData(0);
    for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    var src=AC.createBufferSource();src.buffer=buf;
    var f=AC.createBiquadFilter();f.type="highpass";f.frequency.value=6200;
    var g2=AC.createGain();g2.gain.value=vol;
    src.connect(f);f.connect(g2);g2.connect(musicGain);src.start(t);
  }
}
function scheduleBar(t){
  var z=MUSIC_ZONES[musicState.zone]||MUSIC_ZONES.plain;
  var chord=z.prog[musicState.bar%z.prog.length];
  var night=musicState.night,barDur=z.bar;
  /* 和弦墊（夜晚降八度、音量略收） */
  chord.forEach(function(semi){
    padNote(musicFreq(z.root,semi,night>0.55?-1:0),t,barDur+0.35,
      0.052-0.016*night,z.wave);
  });
  padNote(musicFreq(z.root,chord[0],-1),t,barDur+0.3,0.045,"sine"); /* 低音根音 */
  /* 旋律：五聲音階隨機漫步，白天密、夜晚疏（確定性偽隨機依小節，避免洗版跳音） */
  var density=night>0.55?2:4;
  for(var i=0;i<density;i++){
    var seed=Math.sin((musicState.bar*7+i*13+chord[0])*12.9898)*43758.5453;
    var r=seed-Math.floor(seed);
    if(r<0.18)continue;                    /* 留白 */
    var idx=Math.floor(r*z.scale.length*1.6)%z.scale.length;
    var semi=z.scale[idx]+12;
    pluckNote(musicFreq(z.root,semi,night>0.55?0:0),
      t+barDur*(i+0.5)/density,0.045-0.014*night);
  }
  /* 戰鬥節奏層：仇恨時疊鼓點＋八分低音脈衝，強度隨 combatLevel */
  if(musicState.combat>0.22){
    var cv=musicState.combat,beats=8;
    for(var b=0;b<beats;b++){
      var bt=t+barDur*b/beats;
      if(b%2===0)drumHit(bt,"kick",0.16*cv);
      else drumHit(bt,"hat",0.05*cv);
      if(b%2===0)pluckNote(musicFreq(z.root,chord[0],-1),bt,0.05*cv);
    }
  }
  musicState.bar++;
  return barDur;
}
function startMusicScheduler(){
  if(musicState.timer||!AC)return;
  musicState.nextT=AC.currentTime+0.08;
  musicState.timer=setInterval(function(){
    if(!AC)return;
    if(AC.state==="suspended")return;
    if(musicState.nextT<AC.currentTime-0.5)
      musicState.nextT=AC.currentTime+0.08; /* 分頁切回：不補排過去的小節 */
    while(musicState.nextT<AC.currentTime+0.9){
      var dur=scheduleBar(Math.max(musicState.nextT,AC.currentTime+0.02));
      musicState.nextT+=dur;
    }
  },240);
}
/* ================= 環境音：風/水（循環噪聲＋LFO）＋鳥鳴/蟲鳴（排程短鳴） ================= */
var ambNodes=null;
function loopNoise(filterType,freq,q){
  var n=AC.sampleRate*2,buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0),
      last=0;
  for(var i=0;i<n;i++){           /* 粉紅化噪聲：比白噪聲柔和，適合風/水 */
    var w=Math.random()*2-1;
    last=(last+0.03*w)/1.03;
    d[i]=last*3.2;
  }
  var src=AC.createBufferSource();src.buffer=buf;src.loop=true;
  var f=AC.createBiquadFilter();f.type=filterType;f.frequency.value=freq;f.Q.value=q;
  var g=AC.createGain();g.gain.value=0;
  src.connect(f);f.connect(g);g.connect(ambGain);src.start();
  return {src:src,filter:f,gain:g};
}
function startAmbience(){
  if(ambNodes||!AC)return;
  var wind=loopNoise("bandpass",520,0.55);
  var water=loopNoise("lowpass",820,0.4);
  /* 風聲起伏 LFO */
  var lfo=AC.createOscillator(),lfoG=AC.createGain();
  lfo.frequency.value=0.09;lfoG.gain.value=190;
  lfo.connect(lfoG);lfoG.connect(wind.filter.frequency);lfo.start();
  var lfo2=AC.createOscillator(),lfo2G=AC.createGain();
  lfo2.frequency.value=0.23;lfo2G.gain.value=0.012;
  lfo2.connect(lfo2G);lfo2G.connect(water.gain.gain);lfo2.start();
  ambNodes={wind:wind,water:water,birdT:2.5};
}
function chirp(night){
  if(!AC)return;
  var t=AC.currentTime+0.02,base=night?4200:2900+Math.random()*900;
  var n=night?3:2+Math.floor(Math.random()*2);
  for(var i=0;i<n;i++){
    var o=AC.createOscillator(),g=AC.createGain(),st=t+i*(night?0.09:0.16);
    o.type="sine";
    o.frequency.setValueAtTime(base,st);
    o.frequency.exponentialRampToValueAtTime(base*(night?0.94:1.28),st+0.07);
    g.gain.setValueAtTime(0.0001,st);
    g.gain.exponentialRampToValueAtTime(night?0.012:0.02,st+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,st+0.1);
    o.connect(g);g.connect(ambGain);o.start(st);o.stop(st+0.13);
  }
}
/* 每幀（主迴圈節流呼叫）：同步區域/晝夜/仇恨，交叉淡化環境音。
   選單開啟時主迴圈也會呼叫（見 main/loop.js），BGM 不中斷。 */
var _audioUpdT=0;
function updateAudio(dt){
  if(!AC||!ambNodes)return;
  _audioUpdT-=dt;
  if(_audioUpdT>0)return;
  _audioUpdT=0.25;
  var zone=(typeof G!=="undefined"&&G&&G.zoneId)||"plain";
  if(MUSIC_ZONES[zone])musicState.zone=zone;
  musicState.night=(typeof nightFactor!=="undefined")?nightFactor:0;
  /* 戰鬥偵測：仇恨中（alert/chase）且在感知距離內的敵人 */
  var combat=0;
  if(typeof G!=="undefined"&&G&&G.playing&&!G.over&&
     typeof enemies!=="undefined"&&enemies){
    for(var i=0;i<enemies.length;i++){
      var e=enemies[i];
      if(e.dead||(e.state!=="chase"&&e.state!=="alert"))continue;
      var d=Math.hypot(e.x-G.px,e.z-G.pz);
      if(d<(e.boss?52:38)){combat=e.boss?1:0.75;break;}
    }
  }
  musicState.combat+=(combat-musicState.combat)*0.35;
  if(musicFilter)
    musicFilter.frequency.setTargetAtTime(
      5200-2600*musicState.night+900*musicState.combat,AC.currentTime,0.6);
  /* 環境音依區域：湖畔水聲、原野/雪原風聲、森林鳥鳴、火山低風 */
  var windVol={plain:0.05,forest:0.028,lake:0.032,snow:0.07,volcano:0.045,ruins:0.04}[zone]||0.04;
  var waterVol=zone==="lake"?0.085:0.004;
  if(typeof G!=="undefined"&&G&&G.swimming)waterVol=0.11;
  var t=AC.currentTime;
  ambNodes.wind.gain.gain.setTargetAtTime(windVol,t,0.8);
  ambNodes.water.gain.gain.setTargetAtTime(waterVol,t,0.8);
  ambNodes.birdT-=0.25;
  if(ambNodes.birdT<=0){
    ambNodes.birdT=2.5+Math.random()*5;
    var birdZone=(zone==="plain"||zone==="forest"||zone==="lake");
    if(birdZone&&musicState.night<0.4)chirp(false);
    else if(musicState.night>0.65&&(zone==="plain"||zone==="forest"))chirp(true);
  }
}

/* ===== Bus 訂閱：戰技起手/收尾的音色層（第三批接上） =====
   castFx/finaleFx 發出 combat:cast / combat:finale；此處只疊一層
   很輕的元素音色（起手微光上揚、收尾低頻落點），不取代 combat
   既有的招式音效。audio 未解鎖時 tone/noiseBurst 自動靜默。 */
if(typeof Bus!=="undefined"){
  var CAST_PITCH={wind:1568,fire:784,ice:2093,thunder:1760,
                  water:1047,grass:988,rock:523,light:1319};
  Bus.on("combat:cast",function(d){
    var f=CAST_PITCH[d&&d.elem]||1047;
    tone(f,f*1.5,0.22,"sine",0.022);
    noiseBurst(0.16,0.018,f*1.4);
  });
  Bus.on("combat:finale",function(d){
    var f=CAST_PITCH[d&&d.elem]||1047;
    tone(f*0.5,f*0.25,0.4,"triangle",0.045);
    noiseBurst(0.3,0.03,420);
  });
}
