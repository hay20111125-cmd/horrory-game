const STORY_LINES = [
  "【序章・第 1 關】平安夜的警報響起，你們被困在廢棄的地下實驗迴廊。集齊 3 顆能量核心，啟動逃生閘門！",
  "【第 2 關・血色迷宮】電梯沒有往上升，反而把你們帶往更深的地下二層……牆壁滲出暗紅色的霧氣，牠還在追！",
  "【第 3 關・幽暗地牢】無線電傳來微弱雜訊：『別被黑暗吞噬……第四層藏著這座設施失控的真相……』",
  "【第 4 關・聖誕煉獄】空氣中竟飄著詭異的松木味，迷宮中央放著一個『金色聖誕禮物盒』——拿到它就能解開封印！",
  "【第 5 關・迷霧荒野】帶著聖誕禮物通過封印後，你們正式踏入深淵禁區（已解鎖大廳自由選關）！",
  "【第 6 關・骸骨走廊】周圍的濃霧越來越厚，手電筒的光線幾乎被吞沒，千萬別和隊友走散！",
  "【第 7 關・絕望深坑】你們聽見地底深處傳來沉重的鎖鏈聲，某個更龐大的存在似乎被驚醒了……",
  "【第 8 關・暗影監獄】這裡關押著所有失敗的實驗體，收集散落的 5 顆核心，這是通往最底層的唯一鑰匙。",
  "【第 9 關・煉獄邊境】溫度急劇升高，距離設施最核心的『深淵魔王殿』只剩最後一道防線！",
  "【第 10 關・無盡夢魘】伸手不見五指的最終考驗！撐過這層走廊，就能直面一切詛咒的源頭。",
  "【最終章・深淵魔王殿】『歡迎來到我的神殿……』巨型深淵魔王現身！躲開追蹤火球，奪回最後的聖誕聖物並逃出去！"
];

// 建立畫面中央偏下的黑底金紅框劇情字幕條
const storyBox = document.createElement('div');
storyBox.style.cssText = 'position:fixed; bottom:60px; left:50%; transform:translateX(-50%); width:85%; max-width:680px; background:rgba(10,0,0,0.88); border:1px solid #ff4d4d; border-radius:8px; padding:14px 20px; color:#f5e6e6; font-size:15px; line-height:1.6; text-align:center; z-index:45; display:none; box-shadow:0 0 20px rgba(255,0,0,0.4); pointer-events:none; transition:opacity 0.6s;';
document.body.appendChild(storyBox);

let storyTimer = null;
function showStory(text, duration = 6500) {
  storyBox.innerText = text;
  storyBox.style.display = 'block';
  storyBox.style.opacity = '1';
  if (storyTimer) clearTimeout(storyTimer);
  storyTimer = setTimeout(() => {
    storyBox.style.opacity = '0';
    setTimeout(() => { storyBox.style.display = 'none'; }, 600);
  }, duration);
}

// 自動掛載在 loadLevel 上：每次進入新關卡自動播放該關劇情
const _origLoadLevel = loadLevel;
loadLevel = function(idx) {
  _origLoadLevel(idx);
  if (STORY_LINES[idx]) {
    showStory(STORY_LINES[idx], 7000);
  }
};

// 監聽撿到「聖誕禮物」時的專屬特殊劇情觸發
let giftStoryShown = false;
setInterval(() => {
  if (!gameRunning || giftStoryShown) return;
  const gift = keysData.find(k => k.isGift && k.collected);
  if (gift) {
    giftStoryShown = true;
    showStory("🎁 【觸發隱藏劇情】你打開了聖誕禮物盒！裡面竟是一封染血的實驗日誌：『只有集齊所有核心逃出魔王殿，平安夜的詛咒才會解除！』", 7500);
  }
}, 500);
