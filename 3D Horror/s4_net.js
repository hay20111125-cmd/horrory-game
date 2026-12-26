const shortId = 'scare3d-' + Math.floor(1000 + Math.random() * 9000);
const peer = new Peer(shortId);
const input = {};
const cheats = { god: false, noclip: false, speed: false, fullbright: false, esp: false, keysFlash: false };
let lastFireballTime = 0;

if (localStorage.getItem('scare3d_unlocked_lv4') === 'true') {
  const mapBox = document.getElementById('map-select-box');
  if (mapBox) mapBox.style.display = 'block';
}

peer.on('open', id => {
  document.getElementById('my-id-display').innerText = id;
  statusEl.innerText = '3D 連線已就緒！等待加入或輸入代碼';
  statusEl.style.color = '#66ff66';
  document.getElementById('btn-join').disabled = false;
});

peer.on('connection', connection => { conn = connection; isHost = true; setupConnection(); });

document.getElementById('btn-join').addEventListener('click', () => {
  const targetId = document.getElementById('join-id').value.trim();
  if (!targetId) return alert('請輸入房主代碼！');
  conn = peer.connect(targetId); isHost = false; setupConnection();
});

const lockTip = document.getElementById('lock-tip');
lockTip.addEventListener('click', () => { if (me.alive && !levelTransitioning) document.body.requestPointerLock(); });

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === document.body;
  lockTip.style.display = (gameRunning && me.alive && !locked && !levelTransitioning) ? 'block' : 'none';
  document.getElementById('crosshair').style.display = (locked && me.alive) ? 'block' : 'none';
});

function setupConnection() {
  conn.on('open', () => {
    initAudio();
    document.getElementById('lobby').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    let startIdx = 0;
    if (isHost) {
      const sel = document.getElementById('level-select');
      if (sel) startIdx = parseInt(sel.value, 10) || 0;
    }
    loadLevel(startIdx);
    me.alive = true; me.respawns = 1; partner.alive = true; partner.respawns = 1;
    lockTip.style.display = 'block'; updateHUD();
    gameRunning = true; requestAnimationFrame(gameLoop);
  });

  conn.on('data', data => {
    if (data.type === 'sync') {
      partner = data.player;
      if (!isHost) {
        if (typeof data.levelIdx === 'number' && data.levelIdx !== currentLevelIdx && !levelTransitioning) loadLevel(data.levelIdx);
        monster = data.monster;
        if (data.fireball) fireball = data.fireball;
        if (keysData.length === data.keys.length) keysData = data.keys;
        if (data.guestCaught && me.alive) handleMyDeath();
        updateHUD();
      }
    } else if (data.type === 'collectKey' && isHost) {
      if (keysData[data.index] && !keysData[data.index].collected) { keysData[data.index].collected = true; playSound('key'); updateHUD(); }
    } else if (data.type === 'youCaught') { if (me.alive) handleMyDeath(); }
    else if (data.type === 'allDead') { triggerAllDead(); }
    else if (data.type === 'nextLevel') { goToNextLevel(data.nextIdx); }
    else if (data.type === 'win') { triggerWin(data.solo); }
  });
}

function canMove(nx, nz, r = 0.3) {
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
  const rows = MAP.length, cols =MAP[0].length;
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
  const lifeText = me.alive ? `（重生：${me.respawns}）` : '（已倒地）';
  document.getElementById('hud-keys').innerText = `${lvName} | 目標：${count} / ${total} ${lifeText}`;
  const tipEl = document.getElementById('hud-tip');
  if (!me.alive) {
    tipEl.innerText = me.respawns > 0 ? '你已倒地，請點擊重生按鈕回到起點！' : '重生機會已用盡，正在等待隊友闖關...';
    tipEl.style.color = '#ff4d4d';
  } else if (!partner.alive && partner.respawns === 0) {
    tipEl.innerText = count === total ? '隊友已陣亡！目標已集齊，快獨自前往綠色出口！' : '⚠️ 隊友已陣亡！你必須獨自集齊剩餘目標並逃出！';
    tipEl.style.color = count === total ? '#66ff66' : '#ff9933';
  } else {
    tipEl.innerText = count === total ? '已集齊！快跟隊友一起前往右下角綠色出口！' : (LEVELS[currentLevelIdx].isBoss ? '🔥 警告：深淵魔王會發射追蹤火球，快躲開並集齊目標！' : '按 ESC 可解鎖滑鼠，小心黑暗中的怪物...');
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
    document.getElementById('scare-msg').innerText = '你已徹底陣亡！等待隊友獨自闖關...'; document.getElementById('scare-msg').style.color = '#ff3333';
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
  document.getElementById('scare-msg').innerText = isSolo ? '奇蹟生還！擊敗深淵魔王並通關全部挑戰！' : '雙人傳奇！攜手突破深淵魔王並通關全部挑戰！';
  document.getElementById('scare-msg').style.color = '#ffd700';
  const btn = scareEl.querySelector('button');
  if (btn) { btn.innerText = '返回大廳（可自由選擇 1~11 關）'; btn.onclick = () => location.reload(); btn.style.display = 'block'; }
  scareEl.style.display = 'flex';
}
