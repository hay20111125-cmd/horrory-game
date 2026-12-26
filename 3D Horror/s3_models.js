// 動態建立每位隊友的立體人形模型與手電筒（支援多人同時在場）
const partnerMeshes = {};
const partnerColors = [0x2b5b84, 0x2e7d32, 0x8e24aa, 0xd84315, 0x00838f, 0xc62828];

// 使用 2D Canvas 繪製高畫質 3D 懸浮名字牌
function createNameSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.fillRect(8, 8, 240, 48);
  ctx.strokeStyle = '#ffd700';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 48);

  ctx.font = 'bold 26px "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 0.4, 1);
  sprite.position.set(0, 2.15, 0);
  sprite.renderOrder = 998;
  return sprite;
}

function getOrCreatePartnerMesh(id, colorIdx = 0, name = '隊友') {
  if (partnerMeshes[id]) {
    if (name && partnerMeshes[id].currentName !== name) {
      partnerMeshes[id].group.remove(partnerMeshes[id].nameSprite);
      const newSprite = createNameSprite(name);
      partnerMeshes[id].group.add(newSprite);
      partnerMeshes[id].nameSprite = newSprite;
      partnerMeshes[id].currentName = name;
    }
    return partnerMeshes[id];
  }

  const group = new THREE.Group();
  const shirtColor = partnerColors[colorIdx % partnerColors.length];
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffccaa });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e242b });

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat); head.position.y = 1.58;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.65, 0.24), shirtMat); torso.position.y = 1.07;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), pantsMat); legL.position.set(-0.13, 0.36, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.2), pantsMat); legR.position.set(0.13, 0.36, 0);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.16), shirtMat); armL.position.set(-0.32, 1.08, 0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.55), shirtMat); armR.position.set(0.32, 1.25, -0.2);
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x111111 }));
  torch.rotation.x = Math.PI / 2; torch.position.set(0.32, 1.25, -0.5);

  const pLight = new THREE.SpotLight(0xddeeff, 12, 25, Math.PI / 4, 0.4, 0.5);
  pLight.position.set(0.32, 1.25, -0.55); pLight.target.position.set(0.32, 1.25, -5);

  const nameSprite = createNameSprite(name);
  group.add(head, torso, legL, legR, armL, armR, torch, pLight, pLight.target, nameSprite);
  scene.add(group);

  partnerMeshes[id] = { group, legL, legR, nameSprite, currentName: name };
  return partnerMeshes[id];
}


const monsterGroup = new THREE.Group();
const mSkinMat = new THREE.MeshStandardMaterial({ color: 0x8c8585, roughness: 0.9 });
const mRobeMat = new THREE.MeshStandardMaterial({ color: 0x0d0505, emissive: 0x1a0000, roughness: 1 });
const mClawMat = new THREE.MeshStandardMaterial({ color: 0x660000, emissive: 0x440000 });
const mTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 1.25, 8), mRobeMat); mTorso.position.set(0, 1.65, 0.08); mTorso.rotation.x = 0.22;
const mLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 1.15, 6), mRobeMat); mLegL.position.set(-0.14, 0.57, 0);
const mLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 1.15, 6), mRobeMat); mLegR.position.set(0.14, 0.57, 0);
monsterGroup.add(mTorso, mLegL, mLegR);

const mHeadGroup = new THREE.Group(); mHeadGroup.position.set(0, 2.42, 0.22);
const mSkull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.34), mSkinMat);
const socketMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const socketL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), socketMat); socketL.position.set(-0.08, 0.06, 0.16);
const socketR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.05), socketMat); socketR.position.set(0.08, 0.06, 0.16);
const pupilMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
const pupilL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), pupilMat); pupilL.position.set(-0.08, 0.06, 0.185);
const pupilR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), pupilMat); pupilR.position.set(0.08, 0.06, 0.185);
const mMouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.06), socketMat); mMouth.position.set(0, -0.1, 0.16);
const bossHornL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 6), mClawMat); bossHornL.position.set(-0.14, 0.38, 0); bossHornL.rotation.z = 0.35; bossHornL.visible = false;
const bossHornR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 6), mClawMat); bossHornR.position.set(0.14, 0.38, 0); bossHornR.rotation.z = -0.35; bossHornR.visible = false;
mHeadGroup.add(mSkull, socketL, socketR, pupilL, pupilR, mMouth, bossHornL, bossHornR);
monsterGroup.add(mHeadGroup);

const mArmL = new THREE.Group(); mArmL.position.set(-0.28, 2.15, 0.15);
const armMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 1.15, 6), mSkinMat); armMeshL.rotation.x = Math.PI / 2.3; armMeshL.position.set(0, -0.1, 0.5);
const clawL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), mClawMat); clawL.rotation.x = Math.PI / 2.3; clawL.position.set(0, -0.22, 1.1);
mArmL.add(armMeshL, clawL);

const mArmR = new THREE.Group(); mArmR.position.set(0.28, 2.15, 0.15);
const armMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 1.15, 6), mSkinMat); armMeshR.rotation.x = Math.PI / 2.3; armMeshR.position.set(0, -0.1, 0.5);
const clawR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 5), mClawMat); clawR.rotation.x = Math.PI / 2.3; clawR.position.set(0, -0.22, 1.1);
mArmR.add(armMeshR, clawR);

const mAura = new THREE.PointLight(0xaa0000, 3, 10); mAura.position.set(0, 1.8, 0.4);
monsterGroup.add(mArmL, mArmR, mAura);
scene.add(monsterGroup);

const fireballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), new THREE.MeshBasicMaterial({ color: 0xff3300 }));
fireballMesh.add(new THREE.PointLight(0xff4400, 4, 10)); fireballMesh.visible = false; scene.add(fireballMesh);

function loadLevel(idx) {
  currentLevelIdx = idx;
  const lv = LEVELS[idx];
  MAP = lv.map;
  scene.fog.color.setHex(lv.fogColor);
  if (typeof cheats === 'undefined' || !cheats.fullbright) scene.fog.density = lv.fogDensity;

  const isBoss = !!lv.isBoss;
  monsterGroup.scale.set(isBoss ? 1.55 : 1, isBoss ? 1.55 : 1, isBoss ? 1.55 : 1);
  bossHornL.visible = isBoss; bossHornR.visible = isBoss;
  mAura.color.setHex(isBoss ? 0xff0055 : 0xaa0000); mAura.intensity = isBoss ? 6 : 3;
  fireball.active = false; fireballMesh.visible = false;

  while (mapGroup.children.length > 0) mapGroup.remove(mapGroup.children[0]);
  keyMeshes.forEach(m => scene.remove(m)); keyMeshes.length = 0;

  const wallGeo = new THREE.BoxGeometry(TILE, 4, TILE);
  const wallMat = new THREE.MeshStandardMaterial({ color: lv.wallColor, roughness: 0.7 });
  const exitMat = new THREE.MeshStandardMaterial({ color: 0x118811, emissive: 0x0a440a });

  for (let r = 0; r < MAP.length; r++) {
    for (let c = 0; c < MAP[r].length; c++) {
      if (MAP[r][c] === '1') {
        const wall = new THREE.Mesh(wallGeo, wallMat);
        wall.position.set(c * TILE + TILE / 2, 2, r * TILE + TILE / 2);
        mapGroup.add(wall);
      } else if (MAP[r][c] === '2') {
        const exitFloor = new THREE.Mesh(new THREE.BoxGeometry(TILE, 0.2, TILE), exitMat);
        exitFloor.position.set(c * TILE + TILE / 2, 0.1, r * TILE + TILE / 2);
        mapGroup.add(exitFloor);
      }
    }
  }

  keysData = lv.keys.map(k => ({ x: k.x, z: k.z, collected: false, isGift: !!k.isGift }));
  keysData.forEach(k => {
    const mesh = k.isGift ? createChristmasGiftMesh() : new THREE.Mesh(keyGeo, keyMat);
    mesh.position.set(k.x, 1.15, k.z);
    if (typeof cheats !== 'undefined' && cheats.esp) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), new THREE.MeshBasicMaterial({ color: 0xffff00, wireframe: true, depthTest: false, transparent: true, opacity: 0.9 }));
      box.renderOrder = 999; mesh.add(box);
    }
    scene.add(mesh); keyMeshes.push(mesh);
  });

  me.x = 6; me.z = isHost ? 6 : 10; me.alive = true; yaw = 0; pitch = 0;
  monster.x = lv.monsterStart.x; monster.z = lv.monsterStart.z;
}
loadLevel(0);
