const monsterEspBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.7, 1.1), new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, depthTest: false, transparent: true, opacity: 0.9 }));
monsterEspBox.position.y = 1.35; monsterEspBox.renderOrder = 999; monsterEspBox.visible = false; monsterGroup.add(monsterEspBox);

function toggleEsp(state) {
  monsterEspBox.visible = state;
  keyMeshes.forEach((mesh, i) => {
    if (state && mesh.children.length === 0) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), new THREE.MeshBasicMaterial({ color: 0xffff00, wireframe: true, depthTest: false, transparent: true, opacity: 0.9 }));
      box.renderOrder = 999; mesh.add(box);
    } else if (!state && mesh.children.length > 0 && !keysData[i].isGift) {
      while (mesh.children.length > 0) mesh.remove(mesh.children[0]);
    }
  });
}

const cheatBox = document.createElement('div');
cheatBox.style.cssText = 'position:fixed; top:85px; left:20px; background:rgba(15,15,15,0.92); border:1px solid #ff3333; padding:10px 14px; border-radius:6px; color:#888; font-size:13px; z-index:50; display:none; line-height:1.9; box-shadow:0 0 15px rgba(255,0,0,0.3);';
document.body.appendChild(cheatBox);

function updateCheatUI() {
  const on = 'color:#66ff66; font-weight:bold; text-shadow:0 0 6px rgba(102,255,102,0.5);', off = 'color:#888888;';
  cheatBox.innerHTML = `<div style="color:#ff4d4d; font-weight:bold; margin-bottom:4px; border-bottom:1px solid #333; padding-bottom:3px;">👑 房主外掛 (F8 隱藏)</div><div style="${cheats.god ? on : off}">[1] 永久無敵 ${cheats.god ? '●' : ''}</div><div style="${cheats.noclip ? on : off}">[2] 穿牆模式 ${cheats.noclip ? '●' : ''}</div><div style="${cheats.speed ? on : off}">[3] 超級加速 ${cheats.speed ? '●' : ''}</div><div style="${cheats.fullbright ? on : off}">[4] 夜視全亮 ${cheats.fullbright ? '●' : ''}</div><div style="${cheats.keysFlash ? on : off}">[5] 集齊目標 ${cheats.keysFlash ? '●' : ''}</div><div style="${cheats.esp ? on : off}">[6] 全場透視 ${cheats.esp ? '●' : ''}</div>`;
}

window.addEventListener('keydown', e => {
  input[e.key.toLowerCase()] = true;
  if (!isHost) return;
  if (e.key === 'F8') { e.preventDefault(); cheatBox.style.display = cheatBox.style.display === 'none' ? 'block' : 'none'; updateCheatUI(); return; }
  if (cheatBox.style.display === 'none') return;
  if (e.key === '1') { cheats.god = !cheats.god; if (cheats.god && !me.alive && gameRunning) { me.alive = true; document.getElementById('jumpscare').style.display = 'none'; lockTip.style.display = 'block'; updateHUD(); } updateCheatUI(); }
  if (e.key === '2') { cheats.noclip = !cheats.noclip; updateCheatUI(); }
  if (e.key === '3') { cheats.speed = !cheats.speed; updateCheatUI(); }
  if (e.key === '4') { cheats.fullbright = !cheats.fullbright; scene.fog.density = cheats.fullbright ? 0.002 : LEVELS[currentLevelIdx].fogDensity; flashlight.intensity = cheats.fullbright ? 80 : 40; bodyGlow.intensity = cheats.fullbright ? 25 : 5; updateCheatUI(); }
  if (e.key === '5' && gameRunning) { keysData.forEach(item => item.collected = true); playSound('key'); updateHUD(); cheats.keysFlash = true; updateCheatUI(); setTimeout(() => { cheats.keysFlash = false; updateCheatUI(); }, 1000); }
  if (e.key === '6') { cheats.esp = !cheats.esp; toggleEsp(cheats.esp); updateCheatUI(); }
});
window.addEventListener('keyup', e => input[e.key.toLowerCase()] = false);
window.addEventListener('mousemove', e => { if (document.pointerLockElement === document.body && me.alive && !levelTransitioning) { yaw -= e.movementX * 0.0025; pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, pitch - e.movementY * 0.0025)); } });
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

function gameLoop() {
  if (!gameRunning) return;
  if (me.alive && !levelTransitioning) {
    const speed = (isHost && cheats.speed) ? 0.30 : 0.085;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let dx = 0, dz = 0;
    if (input['w'] || input['arrowup']) { dx += fx * speed; dz += fz * speed; }
    if (input['s'] || input['arrowdown']) { dx -= fx * speed; dz -= fz * speed; }
    if (input['a'] || input['arrowleft']) { dx -= rx * speed; dz -= rz * speed; }
    if (input['d'] || input['arrowright']) { dx += rx * speed; dz += rz * speed; }
    if (isHost && cheats.noclip) {
      const nx = me.x + dx, nz = me.z + dz;
      if (nx > 1 && nx < MAP[0].length * TILE - 1) me.x = nx;
      if (nz > 1 && nz < MAP.length * TILE - 1) me.z = nz;
    } else {
      if (canMove(me.x + dx, me.z)) me.x += dx;
      if (canMove(me.x, me.z + dz)) me.z += dz;
    }
    me.yaw = yaw; camera.position.set(me.x, 1.7, me.z); camera.rotation.order = 'YXZ'; camera.rotation.y = yaw; camera.rotation.x = pitch;
    keysData.forEach((k, idx) => {
      if (!k.collected && Math.hypot(me.x - k.x, me.z - k.z) < 1.5) {
        k.collected = true; playSound('key'); updateHUD();
        if (!isHost && conn && conn.open) conn.send({ type: 'collectKey', index: idx });
      }
    });
  }

  keysData.forEach((k, idx) => { if (keyMeshes[idx]) { keyMeshes[idx].visible = !k.collected; keyMeshes[idx].rotation.y += 0.03; } });

  if (isHost) {
    playersMap[me.id] = Object.assign({}, me, { god: cheats.god });

    if (!levelTransitioning) {
      let target = null, minDist = Infinity;
      Object.values(playersMap).forEach(p => {
        if (p && p.alive) {
          const d = Math.hypot(p.x - monster.x, p.z - monster.z);
          if (d < minDist) { minDist = d; target = p; }
        }
      });

      if (target) {
        const wp = getNextWaypoint(monster.x, monster.z, target.x, target.z);
        const mAngle = Math.atan2(wp.x - monster.x, wp.z - monster.z);
        const curSpeed = LEVELS[currentLevelIdx].baseMonsterSpeed;
        const sx = Math.sin(mAngle) * curSpeed, sz = Math.cos(mAngle) * curSpeed;
        if (canMove(monster.x + sx, monster.z, 0.35)) monster.x += sx;
        if (canMove(monster.x, monster.z + sz, 0.35)) monster.z += sz;
        monsterGroup.rotation.y = mAngle;

        if (LEVELS[currentLevelIdx].isBoss && !fireball.active && Date.now() - lastFireballTime > 3500) {
          lastFireballTime = Date.now(); fireball.active = true; fireball.x = monster.x; fireball.z = monster.z;
          const fAngle = Math.atan2(target.x - monster.x, target.z - monster.z);
          fireball.vx = Math.sin(fAngle) * 0.16; fireball.vz = Math.cos(fAngle) * 0.16;
        }
      }

      if (fireball.active) {
        fireball.x += fireball.vx; fireball.z += fireball.vz;
        if (!canMove(fireball.x, fireball.z, 0.2)) fireball.active = false;
        else {
          if (me.alive && !cheats.god && Math.hypot(me.x - fireball.x, me.z - fireball.z) < 1.1) { fireball.active = false; handleMyDeath(); }
          hostConns.forEach(c => {
            const p = playersMap[c.peer];
            if (p && p.alive && Math.hypot(p.x - fireball.x, p.z - fireball.z) < 1.1) { fireball.active = false; p.alive = false; if (c.open) c.send({ type: 'youCaught' }); }
          });
        }
      }

      const hitR = LEVELS[currentLevelIdx].isBoss ? 1.6 : 1.2;
      if (me.alive && !cheats.god && Math.hypot(me.x - monster.x, me.z - monster.z) < hitR) handleMyDeath();
      hostConns.forEach(c => {
        const p = playersMap[c.peer];
        if (p && p.alive && Math.hypot(p.x - monster.x, p.z - monster.z) < hitR) { p.alive = false; if (c.open) c.send({ type: 'youCaught' }); }
      });

      const allList = Object.values(playersMap);
      if (allList.length > 0 && !allList.some(p => p && (p.alive || p.respawns > 0 || p.god))) {
        broadcastToGuests({ type: 'allDead' }); triggerAllDead();
      }

      if (keysData.every(k => k.collected)) {
        const alivePlayers = allList.filter(p => p && p.alive);
        if (alivePlayers.length > 0 && alivePlayers.every(p => MAP[Math.floor(p.z / TILE)][Math.floor(p.x / TILE)] === '2')) {
          const isSolo = alivePlayers.length === 1;
          if (currentLevelIdx < LEVELS.length - 1) { const nextIdx = currentLevelIdx + 1; broadcastToGuests({ type: 'nextLevel', nextIdx }); goToNextLevel(nextIdx); }
          else { broadcastToGuests({ type: 'win', solo: isSolo }); triggerWin(isSolo); }
        }
      }
      updateHUD();
    }
    broadcastToGuests({ type: 'worldSync', levelIdx: currentLevelIdx, players: playersMap, monster, fireball, keys: keysData });
  } else if (conn && conn.open) {
    conn.send({ type: 'guestSync', player: me });
  }

  Object.keys(playersMap).forEach((pid, idx) => {
    if (pid === me.id) return;
    const p = playersMap[pid];
    const obj = getOrCreatePartnerMesh(pid, idx, p ? p.name : '隊友');
    obj.group.visible = !!(p && p.alive);
    if (p && p.alive) {
      obj.group.position.set(p.x, 0, p.z); obj.group.rotation.y = p.yaw;
      const sw = Math.sin(Date.now() * 0.008) * 0.25; obj.legL.rotation.x = sw; obj.legR.rotation.x = -sw;
    }
  });

  fireballMesh.visible = !!fireball.active;
  if (fireball.active) fireballMesh.position.set(fireball.x, 1.5, fireball.z);
  monsterGroup.position.set(monster.x, 0, monster.z);
  if (!isHost) monsterGroup.rotation.y = Math.atan2(me.x - monster.x, me.z - monster.z);

  const t = Date.now(); mHeadGroup.rotation.z = Math.sin(t * 0.025) * 0.28; mArmL.rotation.x = Math.sin(t * 0.015) * 0.15; mArmR.rotation.x = -Math.sin(t * 0.015) * 0.15; mLegL.rotation.x = Math.sin(t * 0.012) * 0.35; mLegR.rotation.x = -Math.sin(t * 0.012) * 0.35;
  renderer.render(scene, camera);
  requestAnimationFrame(gameLoop);
}
