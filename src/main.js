import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.164/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.164/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js";

// Initialize Three.js renderer and scene setup
const canvas = document.getElementById("gameCanvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(-50, 30, -70);
camera.lookAt(0, 0, 0);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Setup lighting for the 3D scene
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1a1a2e, 0.9);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
dirLight.position.set(-10, 25, -10);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
scene.add(dirLight);

// Initialize Cannon.js physics world
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = true;

const defaultMaterial = new CANNON.Material("default");
const groundMaterial = new CANNON.Material("ground");
const contact = new CANNON.ContactMaterial(groundMaterial, defaultMaterial, {
  friction: 0.5,
  restitution: 0.05,
});
world.addContactMaterial(contact);

// Create track ground surface
const trackWidth = 50;
const trackLength = 100;
const trackThickness = 2;

const groundGeo = new THREE.BoxGeometry(trackWidth, trackThickness, trackLength);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x2d3436,
  metalness: 0.2,
  roughness: 0.7,
});

const groundMesh = new THREE.Mesh(groundGeo, groundMat);
groundMesh.receiveShadow = true;
groundMesh.position.y = -trackThickness / 2;
scene.add(groundMesh);

const groundBody = new CANNON.Body({
  type: CANNON.Body.STATIC,
  shape: new CANNON.Box(new CANNON.Vec3(trackWidth / 2, trackThickness / 2, trackLength / 2)),
  material: groundMaterial,
});
groundBody.position.copy(groundMesh.position);
world.addBody(groundBody);

// Create track boundary walls
const wallHeight = 2;
const wallThickness = 0.5;
const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
const wallBodies = [];

function createWall(width, height, depth, position) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.position.copy(position);
  scene.add(mesh);

  const body = new CANNON.Body({
    type: CANNON.Body.STATIC,
    position: new CANNON.Vec3(position.x, position.y, position.z),
    shape: new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2)),
  });
  world.addBody(body);
  wallBodies.push(body);
  return mesh;
}

createWall(trackWidth, wallHeight, wallThickness, new THREE.Vector3(0, wallHeight / 2, trackLength / 2));
createWall(trackWidth, wallHeight, wallThickness, new THREE.Vector3(0, wallHeight / 2, -trackLength / 2));
createWall(wallThickness, wallHeight, trackLength, new THREE.Vector3(trackWidth / 2, wallHeight / 2, 0));
createWall(wallThickness, wallHeight, trackLength, new THREE.Vector3(-trackWidth / 2, wallHeight / 2, 0));
createWall(wallThickness, wallHeight, trackLength * 0.7, new THREE.Vector3(0, wallHeight / 2, 0));

// Create start/finish line checkpoint
const checkpointColor = 0x00ff88;
const checkpointGeom = new THREE.BoxGeometry(20, 0.1, 0.5);
const checkpointMat = new THREE.MeshStandardMaterial({ color: checkpointColor });

const startLineZ = -trackLength / 2 + 15;
const startLineX = -13;

function createLine(zPos, xPos) {
  const mesh = new THREE.Mesh(checkpointGeom, checkpointMat);
  mesh.position.set(xPos, 0.01, zPos);
  scene.add(mesh);
  return mesh;
}

createLine(startLineZ, startLineX);

// Create car physics body and vehicle system
const carDimensions = { width: 2, height: 1, length: 4 };

const chassisShape = new CANNON.Box(
  new CANNON.Vec3(carDimensions.width / 2, carDimensions.height / 2, carDimensions.length / 2)
);

const chassisBody = new CANNON.Body({
  mass: 150,
  material: defaultMaterial,
  shape: chassisShape,
  position: new CANNON.Vec3(startLineX, 3, startLineZ - 10),
  angularDamping: 0.4,
});
world.addBody(chassisBody);

const vehicle = new CANNON.RaycastVehicle({
  chassisBody,
  indexRightAxis: 0,
  indexUpAxis: 1,
  indexForwardAxis: 2,
});

// Configure vehicle wheels with physics properties
const wheelOptions = {
  radius: 0.45,
  directionLocal: new CANNON.Vec3(0, -1, 0),
  suspensionRestLength: 0.4,
  suspensionStiffness: 40,
  dampingCompression: 4.4,
  dampingRelaxation: 2.3,
  frictionSlip: 3,
  rollInfluence: 0.1,
  axleLocal: new CANNON.Vec3(-1, 0, 0),
  maxSuspensionTravel: 0.3,
  customSlidingRotationalSpeed: -30,
  useCustomSlidingRotationalSpeed: true,
};

const wheelPositions = [
  new CANNON.Vec3(-1, -0.3, -1.6),
  new CANNON.Vec3(1, -0.3, -1.6),
  new CANNON.Vec3(-1, -0.3, 1.6),
  new CANNON.Vec3(1, -0.3, 1.6),
];

wheelPositions.forEach((p) => {
  wheelOptions.chassisConnectionPointLocal = p;
  vehicle.addWheel({ ...wheelOptions });
});

vehicle.addToWorld(world);

// Create visual car mesh components
const carMesh = new THREE.Group();
const chassisMesh = new THREE.Mesh(
  new THREE.BoxGeometry(carDimensions.width, carDimensions.height, carDimensions.length),
  new THREE.MeshStandardMaterial({ color: 0x3498db })
);
chassisMesh.castShadow = true;
carMesh.add(chassisMesh);

const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 0.6, 1.8),
  new THREE.MeshStandardMaterial({ color: 0xecf0f1 })
);
cabin.position.set(0, 0.5, -0.2);
carMesh.add(cabin);

const wheelMeshes = [];
vehicle.wheelInfos.forEach((wheel) => {
  const geo = new THREE.CylinderGeometry(wheel.radius, wheel.radius, 0.3, 16);
  geo.rotateZ(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x2c3e50 }));
  mesh.castShadow = true;
  wheelMeshes.push(mesh);
  scene.add(mesh);
});

scene.add(carMesh);

// Game state and control variables
let engineForce = 0;
let steeringValue = 0;

const speedValue = document.getElementById("speedValue");
const lapValue = document.getElementById("lapValue");
const timerValue = document.getElementById("timerValue");
const statusMessage = document.getElementById("statusMessage");

let raceStarted = false;
let passedStartLine = false;
let finished = false;
let lapCount = 1;
let raceStartTime = 0;
const targetLaps = 3;

const welcomeScreen = document.getElementById("welcomeScreen");
const resultScreen = document.getElementById("result");
let gameVisible = false;

const keyState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  brake: false,
};

// Race management functions
function startRace() {
  raceStarted = true;
  finished = false;
  lapCount = 1;
  lapValue.textContent = lapCount;
  raceStartTime = performance.now() / 1000;
}

function resetRace() {
  raceStarted = false;
  finished = false;
  lapCount = 1;
  lapValue.textContent = lapCount;
  timerValue.textContent = "0.0";
  passedStartLine = false;
  chassisBody.position.set(startLineX, 3, startLineZ - 5);
  chassisBody.velocity.set(0, 0, 0);
  chassisBody.angularVelocity.set(0, 0, 0);
  chassisBody.quaternion.setFromEuler(0, Math.PI, 0);
  carMesh.position.copy(chassisBody.position);
  carMesh.quaternion.copy(chassisBody.quaternion);
  statusMessage.textContent = "Press Space to Start";
}

function finishRace() {
  raceStarted = false;
  finished = true;
  const elapsed = performance.now() / 1000 - raceStartTime;
  document.getElementById("finalTime").textContent = elapsed.toFixed(1);
  resultScreen.style.display = "flex";
  gameVisible = false;
}

// Lap counting and checkpoint detection
function countLap() {
  const carZ = chassisBody.position.z;
  const crossingForward = carZ > startLineZ;

  if (crossingForward && !passedStartLine) {
    passedStartLine = true;
    if (!raceStarted || finished) return;

    lapCount++;
    lapValue.textContent = lapCount;

    if (lapCount >= targetLaps) {
      const elapsed = performance.now() / 1000 - raceStartTime;
      timerValue.textContent = elapsed.toFixed(1);
      finishRace();
      return;
    }
  }

  if (!crossingForward) {
    passedStartLine = false;
  }
}

// Vehicle control and physics update functions
function updateVehicleControls() {
  engineForce = 0;
  steeringValue = 0;

  if (keyState.forward) engineForce = -1500;
  if (keyState.backward) engineForce = 800;
  if (keyState.left) steeringValue = 0.5;
  if (keyState.right) steeringValue = -0.5;

  vehicle.applyEngineForce(engineForce, 2);
  vehicle.applyEngineForce(engineForce, 3);
  vehicle.setSteeringValue(steeringValue, 2);
  vehicle.setSteeringValue(steeringValue, 3);
}

function updatePhysics(delta) {
  updateVehicleControls();
  world.step(1 / 60, delta, 3);
}

// Synchronize visual meshes with physics bodies
function syncVisuals() {
  carMesh.position.copy(chassisBody.position);
  carMesh.quaternion.copy(chassisBody.quaternion);

  vehicle.wheelInfos.forEach((wheel, i) => {
    vehicle.updateWheelTransform(i);
    const t = wheel.worldTransform;
    wheelMeshes[i].position.copy(t.position);
    wheelMeshes[i].quaternion.copy(t.quaternion);
  });
}

lapValue.textContent = lapCount;
timerValue.textContent = "0.0";

// Keyboard input handlers
window.addEventListener("keydown", (event) => {
  switch (event.code) {
    case "KeyW":
    case "ArrowUp":
      keyState.forward = true;
      event.preventDefault();
      break;
    case "KeyS":
    case "ArrowDown":
      keyState.backward = true;
      event.preventDefault();
      break;
    case "KeyA":
    case "ArrowLeft":
      keyState.left = true;
      event.preventDefault();
      break;
    case "KeyD":
    case "ArrowRight":
      keyState.right = true;
      event.preventDefault();
      break;
    case "Space":
      event.preventDefault();
      event.stopPropagation();
      if (!gameVisible) {
        if (welcomeScreen) {
          welcomeScreen.style.display = "none";
        }
        startRace();
        gameVisible = true;
        if (statusMessage) {
          statusMessage.textContent = "Race Started!";
        }
        return;
      }
      if (finished) {
        resetRace();
        resultScreen.style.display = "none";
        welcomeScreen.style.display = "flex";
        gameVisible = false;
      }
      break;
    default:
      break;
  }
});

window.addEventListener("keyup", (event) => {
  switch (event.code) {
    case "KeyW":
    case "ArrowUp":
      keyState.forward = false;
      break;
    case "KeyS":
    case "ArrowDown":
      keyState.backward = false;
      break;
    case "KeyA":
    case "ArrowLeft":
      keyState.left = false;
      break;
    case "KeyD":
    case "ArrowRight":
      keyState.right = false;
      break;
    default:
      break;
  }
});

if (welcomeScreen) {
  welcomeScreen.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!gameVisible) {
      welcomeScreen.style.display = "none";
      startRace();
      gameVisible = true;
      if (statusMessage) {
        statusMessage.textContent = "Race Started!";
      }
    } else if (finished) {
      resetRace();
      resultScreen.style.display = "none";
      welcomeScreen.style.display = "flex";
      gameVisible = false;
    }
  });
  welcomeScreen.setAttribute("tabindex", "0");
  welcomeScreen.style.cursor = "pointer";
}

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !gameVisible) {
    event.preventDefault();
    event.stopPropagation();
    if (welcomeScreen) {
      welcomeScreen.style.display = "none";
    }
    startRace();
    gameVisible = true;
    if (statusMessage) {
      statusMessage.textContent = "Race Started!";
    }
  }
}, true);

// Main animation loop
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  updatePhysics(delta);
  syncVisuals();

  // Camera follow system with smooth interpolation
  const followOffset = new THREE.Vector3(10, 10, -38);
  const carPos = new THREE.Vector3().copy(chassisBody.position);
  const rotatedOffset = followOffset.clone().applyQuaternion(chassisBody.quaternion);
  const targetCamPos = carPos.clone().add(rotatedOffset);

  camera.position.lerp(targetCamPos, 0.08);
  camera.lookAt(chassisBody.position);

  countLap();

  if (raceStarted && !finished) {
    const elapsed = performance.now() / 1000 - raceStartTime;
    timerValue.textContent = elapsed.toFixed(1);
  }

  const speed = chassisBody.velocity.length();
  const speedKmh = (speed * 3.6).toFixed(0);
  speedValue.textContent = speedKmh;

  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
