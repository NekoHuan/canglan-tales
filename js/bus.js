/* 《蒼嵐物語》js/bus.js — 事件匯流排（設定層之後、core 之前）
   職責：跨系統通知的唯一通道，減少系統間直接摸全域變數。
   依賴：無。對外：Bus.on/off/emit。
   事件清單（新增事件請登記於此；發出者 → 訂閱者）：
     "enemy:hit"     {enemy,elem,big,crit} 敵人受擊
                     enemies.damageEnemy → fx/composite 附著特效
     "combat:cast"   {elem,big}            戰技/蓄力起手
                     fx/composite.castFx → audio 元素音色層、
                     progression COMBAT_STATS 統計
     "combat:finale" {elem,big}            滿蓄收尾
                     fx/composite.finaleFx → audio 落點音、
                     progression 統計、main/loop 鏡頭微推
     "player:hurt"   {dmg}                 玩家受擊
                     enemies.hurtPlayer →（目前無訂閱者，保留擴充）
     "enemy:kill"    {enemy}               敵人被擊敗（第二批）
                     enemies.killEnemy → progression 統計
     "player:levelup"{level}               玩家升級（第二批）
                     enemies.killEnemy → progression 統計
     "player:death"  {}                    玩家倒下（第二批）
                     main/start.gameOver →（目前無訂閱者，演出在原處）
     "player:revive" {}                    神像復活（第二批）
                     main/start.reviveAtStatue →（目前無訂閱者）
   委託板事件（kill/chest/star/swim/zoneEnter/pray）走 progression
   的 boardEvent 直呼，不經 Bus——屬成長層內部掛點，登記於此備查。
   全域狀態 G 所有權：state.js 建立、main/start 存讀套用；其他系統
   只讀寫欄位，不可整包替換 G。系統對外 API 見 FX / COMBAT / UI_API。 */
var Bus=(function(){
  var map={};
  return {
    on:function(ev,fn){(map[ev]=map[ev]||[]).push(fn);return fn;},
    off:function(ev,fn){var a=map[ev];if(a){var i=a.indexOf(fn);if(i>=0)a.splice(i,1);}},
    emit:function(ev,data){
      var a=map[ev];if(!a)return;
      for(var i=0;i<a.length;i++){try{a[i](data);}catch(err){if(window.console)console.warn("Bus",ev,err);}}
    }
  };
})();
