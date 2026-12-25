const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x000000, 0.045);
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 150);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x44444a));
const flashlight = new THREE.SpotLight(0xffffff, 40, 60, Math.PI / 3.5, 0.4, 0.3);
camera.add(flashlight); flashlight.target.position.set(0, 0, -5); camera.add(flashlight.target);
const bodyGlow = new THREE.PointLight(0xaabbcc, 5, 18);
camera.add(bodyGlow); scene.add(camera);

const floorGeo = new THREE.PlaneGeometry(500, 500);
const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.8 }));
floor.rotation.x = -Math.PI / 2; floor.position.set(110, 0, 110); scene.add(floor);
const ceil = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ color: 0x1a1a1a }));
ceil.rotation.x = Math.PI / 2; ceil.position.set(110, 4, 110); scene.add(ceil);

const mapGroup = new THREE.Group(); scene.add(mapGroup);
const keyMeshes = [];
const keyGeo = new THREE.SphereGeometry(0.4, 16, 16);
const keyMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xcc0000 });

function createChristmasGiftMesh() {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xd40000, emissive: 0x440000, roughness: 0.4 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0x664400, roughness: 0.3 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.68), boxMat));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.65, 0.14), ribMat));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.71), ribMat));
  const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16), ribMat); bowL.position.set(-0.11, 0.38, 0); bowL.rotation.y = Math.PI / 4;
  const bowR = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16), ribMat); bowR.position.set(0.11, 0.38, 0); bowR.rotation.y = -Math.PI / 4;
  const bowC = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), ribMat); bowC.position.set(0, 0.35, 0);
  const glow = new THREE.PointLight(0xffcc44, 2.5, 6); glow.position.set(0, 0.5, 0);
  g.add(bowL, bowR, bowC, glow);
  return g;
}
