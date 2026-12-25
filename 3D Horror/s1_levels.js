const statusEl = document.getElementById('status');
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx;
function initAudio() { if (!audioCtx) audioCtx = new AudioCtx(); }

function playSound(type) {
  initAudio();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.connect(gain); gain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;
  if (type === 'key') {
    osc.type = 'sine'; osc.frequency.setValueAtTime(440, now); osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);
    gain.gain.setValueAtTime(0.3, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now); osc.stop(now + 0.3);
  } else if (type === 'scream') {
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(100, now); osc.frequency.linearRampToValueAtTime(980, now + 0.15); osc.frequency.linearRampToValueAtTime(250, now + 0.9);
    gain.gain.setValueAtTime(0.8, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.95);
    osc.start(now); osc.stop(now + 0.95);
  } else if (type === 'win') {
    osc.type = 'triangle'; osc.frequency.setValueAtTime(523.25, now); osc.frequency.setValueAtTime(659.25, now + 0.2); osc.frequency.setValueAtTime(783.99, now + 0.4);
    gain.gain.setValueAtTime(0.4, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
    osc.start(now); osc.stop(now + 0.8);
  }
}

const TILE = 4;
const M1 = ["11111111111111111111","10000010000001000001","10111010111101011101","10100000100000010001","10101111101111110101","10001000000000000101","11101011111011110101","10000010000010000001","10111110111110111101","10000000100000100021","11111111111111111111"];
const M2 = ["11111111111111111111","10001000001000001001","10101011101011101011","10100010000010000001","10111110111110111101","10000000100000100001","11111011101111101111","10000010001000000001","10111110101011111101","10000000100000000021","11111111111111111111"];
const M3 = ["11111111111111111111","10000000010000000001","10111111010111111101","10100000000000000101","10101111101111110101","10001000000000010001","10101011111111010101","10100000010000000101","10111111010111111101","10000000000000000021","11111111111111111111"];
const M4 = ["11111111111111111111","10000100000001000001","10110101111101011101","10010001000100010001","11011101010101110111","10000000010000000001","10111111010111111101","10100000000000000101","10101111111111110101","10000000000000000021","11111111111111111111"];

function createBossMap55() {
  const size = 55, grid = [];
  for (let r = 0; r < size; r++) {
    let row = "";
    for (let c = 0; c < size; c++) {
      if (r === 0 || r === size - 1 || c === 0 || c === size - 1) row += "1";
      else if (r === size - 2 && c === size - 2) row += "2";
      else if (r <= 4 && c <= 4) row += "0";
      else if (r >= 25 && r <= 29 && c >= 25 && c <= 29) row += "0";
      else if (r % 4 === 0 && c % 4 === 0) row += "1";
      else if ((r % 6 === 0 && c % 3 !== 0) || (c % 6 === 0 && r % 3 !== 0)) row += "1";
      else row += "0";
    }
    grid.push(row);
  }
  return grid;
}

const LEVELS = new Array();
LEVELS.push({ name: "第 1 關：深淵迴廊", fogColor: 0x000000, fogDensity: 0.045, wallColor: 0x55555e, baseMonsterSpeed: 0.060, monsterStart: { x: 70, z: 30 }, map: M1, keys: [{ x: 22, z: 6 }, { x: 42, z: 38 }, { x: 70, z: 6 }] });
LEVELS.push({ name: "第 2 關：血色迷宮", fogColor: 0x1a0000, fogDensity: 0.048, wallColor: 0x663333, baseMonsterSpeed: 0.060, monsterStart: { x: 70, z: 38 }, map: M2, keys: [{ x: 14, z: 22 }, { x: 46, z: 6 }, { x: 74, z: 6 }] });
LEVELS.push({ name: "第 3 關：幽暗地牢", fogColor: 0x0a001a, fogDensity: 0.052, wallColor: 0x3b3355, baseMonsterSpeed: 0.060, monsterStart: { x: 42, z: 22 }, map: M3, keys: [{ x: 74, z: 6 }, { x: 6, z: 38 }, { x: 42, z: 14 }, { x: 42, z: 30 }] });
LEVELS.push({ name: "第 4 關：聖誕煉獄", fogColor: 0x021208, fogDensity: 0.055, wallColor: 0x2d4a36, baseMonsterSpeed: 0.060, monsterStart: { x: 74, z: 22 }, map: M4, keys: [{ x: 74, z: 6 }, { x: 6, z: 38 }, { x: 42, z: 14 }, { x: 42, z: 22, isGift: true }] });
LEVELS.push({ name: "第 5 關：迷霧荒野", fogColor: 0x080808, fogDensity: 0.060, wallColor: 0x444444, baseMonsterSpeed: 0.090, monsterStart: { x: 70, z: 30 }, map: M1, keys: [{ x: 22, z: 6 }, { x: 42, z: 38 }, { x: 70, z: 6 }, { x: 6, z: 38 }] });
LEVELS.push({ name: "第 6 關：骸骨走廊", fogColor: 0x140800, fogDensity: 0.064, wallColor: 0x594233, baseMonsterSpeed: 0.090, monsterStart: { x: 70, z: 38 }, map: M2, keys: [{ x: 14, z: 22 }, { x: 46, z: 6 }, { x: 74, z: 6 }, { x: 46, z: 38 }] });
LEVELS.push({ name: "第 7 關：絕望深坑", fogColor: 0x000d1a, fogDensity: 0.068, wallColor: 0x2b3e50, baseMonsterSpeed: 0.090, monsterStart: { x: 42, z: 22 }, map: M3, keys: [{ x: 74, z: 6 }, { x: 6, z: 38 }, { x: 42, z: 14 }, { x: 42, z: 30 }, { x: 74, z: 30 }] });
LEVELS.push({ name: "第 8 關：暗影監獄", fogColor: 0x120012, fogDensity: 0.072, wallColor: 0x452745, baseMonsterSpeed: 0.090, monsterStart: { x: 74, z: 22 }, map: M4, keys: [{ x: 74, z: 6 }, { x: 6, z: 38 }, { x: 42, z: 14 }, { x: 42, z: 22 }, { x: 22, z: 38 }] });
LEVELS.push({ name: "第 9 關：煉獄邊境", fogColor: 0x1f0000, fogDensity: 0.076, wallColor: 0x5c1a1a, baseMonsterSpeed: 0.090, monsterStart: { x: 42, z: 22 }, map: M3, keys: [{ x: 74, z: 6 }, { x: 6, z: 38 }, { x: 42, z: 14 }, { x: 42, z: 30 }, { x: 74, z: 30 }] });
LEVELS.push({ name: "第 10 關：無盡夢魘", fogColor: 0x000000, fogDensity: 0.080, wallColor: 0x222226, baseMonsterSpeed: 0.090, monsterStart: { x: 74, z: 22 }, map: M4, keys: [{ x: 74, z: 6 }, { x: 6, z: 38 }, { x: 42, z: 14 }, { x: 42, z: 22 }, { x: 22, z: 38 }] });
LEVELS.push({ name: "👑 最終 Boss 關：55×55 深淵魔王殿", isBoss: true, fogColor: 0x1a0005, fogDensity: 0.045, wallColor: 0x4a1525, baseMonsterSpeed: 0.095, monsterStart: { x: 110, z: 110 }, map: createBossMap55(), keys: [{ x: 210, z: 10 }, { x: 10, z: 210 }, { x: 210, z: 110 }, { x: 110, z: 210 }, { x: 110, z: 106, isGift: true }] });

let currentLevelIdx = 0, MAP = LEVELS[0].map;
let isHost = false, conn = null, gameRunning = false, levelTransitioning = false;
let yaw = 0, pitch = 0;
let me = { x: 6, z: 6, yaw: 0, alive: true, respawns: 1 };
let partner = { x: 6, z: 10, yaw: 0, alive: true, respawns: 1 };
let monster = { x: 70, z: 30 };
let fireball = { active: false, x: 0, z: 0, vx: 0, vz: 0 };
let keysData = [];
