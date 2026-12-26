const shortId = 'scare3d-' + Math.floor(1000 + Math.random() * 9000);
const peer = new Peer(shortId);
const input = {};
const cheats = { god: false, noclip: false, speed: false, fullbright: false, esp: false, keysFlash: false };
let lastFireballTime = 0;

// 多人連線儲存結構：支援多位玩家同時在線
const hostConns = []; // 房主儲存所有訪客連線
let playersMap = {};  // 儲存所有玩家狀態 { id: { x, z, yaw, alive, respawns } }

if (localStorage.getItem('scare3d_unlocked_lv4') === 'true') {
  const mapBox = document.getElementById('map-select-box');
  if (mapBox) mapBox.style.display = 'block';
}

peer.on('open', id => {
  me.id = id;
  document.getElementById('my-id-display').innerText = id;
  statusEl.innerText = '多人連線已就緒！可同時邀請多位朋友輸入上方代碼';
  statusEl.style.color = '#66ff66';
  document.getElementById('btn-join').disabled = false;
});

// 房主接收多位朋友連線（不限人數，隨時可加入）
peer.on('connection', connection => {
  isHost = true;
  hostConns.push(connection);
  setupClientConnection(connection);
  if (!gameRunning) startGameAsHost();
});

document.getElementById('btn-join').addEventListener('click', () => {
  const targetId = document.getElementById('join-id').value.trim();
  if (!targetId) return alert('請輸入房主代碼！');
  conn = peer.connect(targetId);
  isHost = false;
  setupGuestConnection(conn);
});

const lockTip = document.getElementById('lock-tip');
lockTip.addEventListener('click', () => { if (me.alive && !levelTransitioning) document.body.requestPointerLock(); });

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === document.body;
  lockTip.style.display = (gameRunning && me.alive && !locked && !levelTransitioning) ? 'block' : 'none';
  document.getElementById('crosshair').style.display = (locked && me.alive) ? 'block' : 'none';
});

function broadcastToGuests(payload) {
  hostConns.forEach(c => { if (c && c.open) c.send(payload); });
}

function startGameAsHost() {
  initAudio();
  document.getElementById('lobby').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  const sel = document.getElementById('level-select');
  const startIdx = sel ? (parseInt(sel.value, 10) || 0) : 0;
  loadLevel(startIdx);
    const nameInput = document.getElementById('player-name');
  me.name = (nameInput && nameInput.value.trim()) ? nameInput.value.trim() : '👑 房主';
  me.alive = true; me.respawns = 1;
  playersMap[me.id] = me;
  lockTip.style.display = 'block'; updateHUD();
  gameRunning = true; requestAnimationFrame(gameLoop);
}

// 房主端處理每位加入的訪客訊息
function setupClientConnection(c) {
  c.on('data', data => {
    if (data.type === 'guestSync') {
      playersMap[c.peer] = data.player;
    } else if (data.type === 'collectKey') {
      if (keysData[data.index] && !keysData[data.index].collected) {
        keysData[data.index].collected = true; playSound('key'); updateHUD();
      }
    }
  });
  c.on('close', () => {
    delete playersMap[c.peer];
    if (partnerMeshes[c.peer]) partnerMeshes[c.peer].group.visible = false;
  });
}

// 訪客端連線到房主
function setupGuestConnection(c) {
  c.on('open', () => {
    initAudio();
    document.getElementById('lobby').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    loadLevel(0);
        const nameInput = document.getElementById('player-name');
    me.name = (nameInput && nameInput.value.trim()) ? nameInput.value.trim() : ('隊友-' + shortId.slice(-4));
    me.alive = true; me.respawns = 1;
    lockTip.style.display = 'block'; updateHUD();
    gameRunning = true; requestAnimationFrame(gameLoop);
  });

  c.on('data', data => {
    if (data.type === 'worldSync') {
      if (typeof data.levelIdx === 'number' && data.levelIdx !== currentLevelIdx && !levelTransitioning) {
        loadLevel(data.levelIdx);
      }
      playersMap = data.players;
      monster = data.monster;
      if (data.fireball) fireball = data.fireball;
      if (keysData.length === data.keys.length) keysData = data.keys;
      updateHUD();
    } else if (data.type === 'youCaught') {
      if (me.alive) handleMyDeath();
    } else if (data.type === 'allDead') {
      triggerAllDead();
    } else if (data.type === 'nextLevel') {
      goToNextLevel(data.nextIdx);
    } else if (data.type === 'win') {
      triggerWin(data.solo);
    }
  });
}

function canMove(nx, nz, r = 0.6) {
  const pts = [[nx - r, nz - r], [nx + r, nz - r], [nx - r, nz + r], [nx + r, nz + r]];
  for (let [px, pz] of pts) {
    const col = Math.floor(px / TILE), row = Math.floor(pz / TILE);
    if (row < 0 || row >= MAP.length || col < 0 || col >= MAP[0].length) return false;
    if (MAP[row][col] === '1') return false;
  }
  return true;
}

function getNextWaypoint(mx, mz, tx, tz) {
  const startCol = Math.floor(mx / TILE), startRow = Math.floor(mz / TILE);
  const goalCol = Math.floor(tx / TILE), goalRow = Math.floor(tz / TILE);
  if (startCol === goalCol && startRow === goalRow) return { x: tx, z: tz };
  const rows = MAP.length, cols = MAP[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue = [{ r: startRow, c: startCol, firstStep: null }];
  visited[startRow][startCol] = true;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr.r === goalRow && curr.c === goalCol && curr.firstStep) return { x: curr.firstStep.c * TILE + TILE / 2, z: curr.firstStep.r * TILE + TILE / 2 };
    for (let [dr, dc] of dirs) {
      const nr = curr.r + dr, nc = curr.c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited[nr][nc] && MAP[nr][nc] !== '1') {
        visited[nr][nc] = true; queue.push({ r: nr, c: nc, firstStep: curr.firstStep || { r: nr, c: nc } });
      }
    }
  }
  return { x: tx, z: tz };
}

function updateHUD() {
  const count = keysData.filter(k => k.collected).length, total = keysData.length;
  const lvName = LEVELS[currentLevelIdx].name;
  const allP = Object.values(playersMap);
  const aliveCount = allP.filter(p => p && p.alive).length || (me.alive ? 1 : 0);
  const totalP = Math.max(allP.length, 1);
  const lifeText = me.alive ? `（存活：${aliveCount}/${totalP}人 | 重生：${me.respawns}）` : `（已倒地 | 存活：${aliveCount}/${totalP}人）`;
  document.getElementById('hud-keys').innerText = `${lvName} | 目標：${count} / ${total} ${lifeText}`;

  const tipEl = document.getElementById('hud-tip');
  if (!me.alive) {
    tipEl.innerText = me.respawns > 0 ? '你已倒地，請點擊重生按鈕回到起點！' : '重生機會已用盡，正在等待其他隊友闖關...';
    tipEl.style.color = '#ff4d4d';
  } else {
    tipEl.innerText = count === total ? '已集齊！所有存活玩家快一起前往右下角綠色出口！' : (LEVELS[currentLevelIdx].isBoss ? '🔥 警告：深淵魔王會發射追蹤火球，快躲開並集齊目標！' : '可隨時分享房間代碼讓更多朋友加入！');
    tipEl.style.color = count === total ? '#66ff66' : '#ff6666';
  }
}

function doRespawn() {
  if (me.respawns <= 0 || !gameRunning) return;
  me.respawns -= 1; me.alive = true; me.x = 6; me.z = isHost ? 6 : 10; yaw = 0; pitch = 0;
  document.getElementById('jumpscare').style.display = 'none'; lockTip.style.display = 'block'; updateHUD();
}

function handleMyDeath() {
  if (isHost && cheats.god) return;
  me.alive = false; document.exitPointerLock(); lockTip.style.display = 'none'; document.getElementById('crosshair').style.display = 'none'; playSound('scream');
  const scareEl = document.getElementById('jumpscare'), btn = scareEl.querySelector('button');
  document.getElementById('scare-face').innerText = '💀';
  if (me.respawns > 0) {
    document.getElementById('scare-msg').innerText = '你被擊倒了！（剩餘 1 次重生機會）'; document.getElementById('scare-msg').style.color = '#ff9933';
    if (btn) { btn.innerText = '立即重生（回到起點）'; btn.onclick = doRespawn; btn.style.display = 'block'; }
  } else {
    document.getElementById('scare-msg').innerText = '你已徹底陣亡！等待其他隊友闖關...'; document.getElementById('scare-msg').style.color = '#ff3333';
    if (btn) btn.style.display = 'none';
  }
  scareEl.style.display = 'flex'; updateHUD();
}

function triggerAllDead() {
  if (isHost && cheats.god) return;
  if (!gameRunning) return;
  gameRunning = false; me.alive = false; document.exitPointerLock(); playSound('scream');
  const scareEl = document.getElementById('jumpscare');
  document.getElementById('scare-face').innerText = '💀'; document.getElementById('scare-msg').innerText = '全員陣亡，無人生還'; document.getElementById('scare-msg').style.color = '#ff0000';
  const btn = scareEl.querySelector('button');
  if (btn) { btn.innerText = '重新開始'; btn.onclick = () => location.reload(); btn.style.display = 'block'; }
  scareEl.style.display = 'flex';
}

function goToNextLevel(nextIdx) {
  if (levelTransitioning) return;
  levelTransitioning = true; document.exitPointerLock(); lockTip.style.display = 'none'; playSound('win');
  let unlockNote = '';
  if (nextIdx >= 4 && localStorage.getItem('scare3d_unlocked_lv4') !== 'true') {
    localStorage.setItem('scare3d_unlocked_lv4', 'true'); unlockNote = '（已永久解鎖大廳自由選關！）';
  }
  const scareEl = document.getElementById('jumpscare'), btn = scareEl.querySelector('button');
  document.getElementById('scare-face').innerText = nextIdx === 10 ? '👑' : '🚪';
  document.getElementById('scare-msg').innerText = `通過關卡！即將進入 ${LEVELS[nextIdx].name}${unlockNote}`; document.getElementById('scare-msg').style.color = '#66ff66';
  if (btn) btn.style.display = 'none';
  scareEl.style.display = 'flex';
  setTimeout(() => { loadLevel(nextIdx); scareEl.style.display = 'none'; levelTransitioning = false; lockTip.style.display = 'block'; updateHUD(); }, 3000);
}

function triggerWin(isSolo) {
  if (!gameRunning) return;
  gameRunning = false; document.exitPointerLock(); playSound('win');
  localStorage.setItem('scare3d_unlocked_lv4', 'true');
  const scareEl = document.getElementById('jumpscare');
  document.getElementById('scare-face').innerText = '👑';
  document.getElementById('scare-msg').innerText = isSolo ? '奇蹟生還！擊敗深淵魔王並通關全部挑戰！' : '團隊傳奇！攜手突破深淵魔王並通關全部挑戰！';
  document.getElementById('scare-msg').style.color = '#ffd700';
  const btn = scareEl.querySelector('button');
  if (btn) { btn.innerText = '返回大廳（可自由選擇 1~11 關）'; btn.onclick = () => location.reload(); btn.style.display = 'block'; }
  scareEl.style.display = 'flex';
}
