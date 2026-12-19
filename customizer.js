import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BREAST_CONTROLS, createBreastDeltas, targetWeight } from './breast-shapes.mjs?v=1';

const BODY_CONTROLS = ['Waist width', 'Hip width', 'Shoulder width', 'Thigh width', 'Calf width']
  .map(name => ({ name, min: -0.75, max: 0.75 }));
const SPECS = [...BODY_CONTROLS, ...BREAST_CONTROLS];
const NEUTRAL = Object.freeze(Object.fromEntries(SPECS.map(control => [control.name, 0])));
const STORAGE_KEY = 'fixi-shape-customizer-v2';
let defaults = { ...NEUTRAL }, values = { ...NEUTRAL }, model;
const meshes = [], inputs = new Map();
const view = document.querySelector('#view'), status = document.querySelector('#status');

function parsePreset(incoming) {
  if (!incoming || Array.isArray(incoming) || typeof incoming !== 'object') throw new Error('Invalid preset.');
  const supplied = SPECS.filter(spec => Object.hasOwn(incoming, spec.name));
  if (!supplied.length || supplied.some(spec => typeof incoming[spec.name] !== 'number' || !Number.isFinite(incoming[spec.name]))) throw new Error('Invalid preset.');
  const next = { ...NEUTRAL };
  for (const spec of supplied) next[spec.name] = Math.max(spec.min, Math.min(spec.max, incoming[spec.name]));
  return next;
}

function remember() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ baseline: defaults, current: values })); }
  catch { /* Downloads and controls still work when browser storage is unavailable. */ }
}

function loadStartingShape() {
  let restored = false;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored) {
      defaults = parsePreset(stored.baseline);
      values = parsePreset(stored.current);
      restored = true;
    }
  } catch { /* Ignore incomplete or old browser storage. */ }
  // URL fragments stay client-side. No personal preset is committed or fetched.
  const fragment = new URLSearchParams(location.hash.slice(1));
  if (fragment.has('preset')) {
    try {
      defaults = parsePreset(JSON.parse(fragment.get('preset')));
      values = { ...defaults };
      restored = true;
      remember();
      fragment.delete('preset');
      history.replaceState(null, '', location.pathname + location.search + (fragment.size ? '#' + fragment.toString() : ''));
    } catch { /* An invalid link leaves the usable starting shape in place. */ }
  }
  if (restored) document.querySelector('#starting-point').textContent = 'Your saved body shape is the starting point.';
}
loadStartingShape();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x292c32);
const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
view.prepend(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 2.4));
const light = new THREE.DirectionalLight(0xffffff, 2.5);
light.position.set(3, 4, 5);
scene.add(light);
function render() { renderer.render(scene, camera); }
orbit.addEventListener('change', render);
function resize() {
  renderer.setSize(view.clientWidth, view.clientHeight);
  camera.aspect = view.clientWidth / view.clientHeight;
  camera.updateProjectionMatrix();
  render();
}
new ResizeObserver(resize).observe(view);
resize();

function addBreastTargets(mesh) {
  const geometry = mesh.geometry;
  if (!geometry.morphTargetsRelative) throw new Error('Expected relative shape targets.');
  const base = geometry.attributes.position;
  const sourcePosition = new Float32Array(base.array);
  const sourceNormal = new Float32Array(geometry.attributes.normal.array);
  const targets = createBreastDeltas(base.array);
  const work = new THREE.BufferGeometry();
  if (geometry.index) work.setIndex(geometry.index.clone());
  work.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base.array), 3));
  work.computeVertexNormals();
  const referenceNormals = new Float32Array(work.attributes.normal.array);
  for (const target of targets) {
    const workPosition = work.attributes.position;
    for (let k = 0; k < base.array.length; k++) workPosition.array[k] = base.array[k] + target.delta[k];
    work.computeVertexNormals();
    const normalDelta = new Float32Array(referenceNormals.length);
    for (let k = 0; k < normalDelta.length; k++) normalDelta[k] = work.attributes.normal.array[k] - referenceNormals[k];
    target.normalDelta = normalDelta;
  }
  work.dispose();
  mesh.userData.breastTargets = targets;
  const components = [];
  for (let k = 0; k < sourcePosition.length; k++) {
    if (targets.some(target => target.delta[k] !== 0 || target.normalDelta[k] !== 0)) components.push(k);
  }
  mesh.userData.breastBuffers = { sourcePosition, sourceNormal, components };
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function apply() {
  for (const mesh of meshes) {
    mesh.morphTargetInfluences.fill(0);
    for (const control of BODY_CONTROLS) {
      const i = mesh.morphTargetDictionary[control.name];
      if (i !== undefined) mesh.morphTargetInfluences[i] = values[control.name];
    }
    const buffers = mesh.userData.breastBuffers;
    if (buffers) {
      const position = mesh.geometry.attributes.position;
      const normal = mesh.geometry.attributes.normal;
      // Apply the local sculpt to the base buffers, retaining the source body morphs.
      // Reset edited components first, so repeated adjustments cannot accumulate drift.
      for (const k of buffers.components) {
        position.array[k] = buffers.sourcePosition[k];
        normal.array[k] = buffers.sourceNormal[k];
      }
      for (const target of mesh.userData.breastTargets) {
        const weight = targetWeight(target, values);
        if (!weight) continue;
        for (const k of buffers.components) {
          position.array[k] += target.delta[k] * weight;
          normal.array[k] += target.normalDelta[k] * weight;
        }
      }
      position.needsUpdate = true;
      normal.needsUpdate = true;
    }
  }
  render();
}

function syncInputs() {
  for (const [name, { input, output }] of inputs) {
    input.value = values[name];
    output.textContent = Math.round(values[name] * 100);
  }
  apply();
}

function makeControls() {
  const panel = document.querySelector('#controls');
  for (const [title, controls] of [['Breast shape', BREAST_CONTROLS], ['Body proportions', BODY_CONTROLS]]) {
    const group = document.createElement('fieldset'), legend = document.createElement('legend');
    legend.textContent = title;
    group.append(legend);
    for (const spec of controls) {
      const label = document.createElement('label');
      label.className = 'control';
      const row = document.createElement('span');
      row.className = 'row';
      const name = document.createElement('span'), output = document.createElement('span');
      name.textContent = spec.name;
      output.className = 'amount';
      output.setAttribute('aria-hidden', 'true');
      row.append(name, output);
      const input = document.createElement('input');
      input.type = 'range';
      input.min = spec.min; input.max = spec.max; input.step = 0.01;
      input.setAttribute('aria-label', spec.name);
      input.dataset.control = spec.name;
      input.addEventListener('input', () => {
        values[spec.name] = Number(input.value);
        output.textContent = Math.round(values[spec.name] * 100);
        apply();
        remember();
      });
      label.append(row, input);
      if (spec.hint) {
        const hint = document.createElement('span');
        hint.className = 'hint'; hint.textContent = spec.hint;
        label.append(hint);
      }
      group.append(label);
      inputs.set(spec.name, { input, output });
    }
    panel.append(group);
  }
  syncInputs();
}

function setView(kind) {
  if (!model) return;
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const fit = Math.max(size.y, size.x / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.12;
  if (kind === 'body') {
    orbit.target.copy(center);
    camera.position.copy(center).add(new THREE.Vector3(0, 0, fit));
  } else {
    orbit.target.set(0, 1.16, 0.065);
    const distance = Math.max(0.57, 0.40 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
    // A slight front angle keeps the T-pose hands out of the chest profile.
    camera.position.copy(orbit.target).add(kind === 'side' ? new THREE.Vector3(distance, 0, distance * 0.25) : new THREE.Vector3(0, 0, distance));
  }
  orbit.update();
  render();
  for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', String(button.dataset.view === kind));
}

async function loadModel() {
  status.textContent = 'Loading model…';
  // Reuse the exact original embedded model, retained in the repository.
  const response = await fetch('./Fixi_OneFile_Customizer%20(1).html', { cache: 'force-cache' });
  if (!response.ok) throw new Error(`Model download failed (${response.status}).`);
  let source = await response.text();
  const marker = '<script id="embedded" type="application/octet-stream">';
  const begin = source.indexOf(marker), end = source.indexOf('</script>', begin + marker.length);
  if (begin < 0 || end < 0) throw new Error('The embedded model is missing.');
  let binary = atob(source.slice(begin + marker.length, end).trim());
  source = null;
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  binary = null;
  const gltf = await new GLTFLoader().parseAsync(bytes.buffer, '');
  model = gltf.scene;
  model.traverse(object => {
    if (!object.isMesh || !object.morphTargetDictionary) return;
    meshes.push(object);
    if (BODY_CONTROLS.every(control => control.name in object.morphTargetDictionary)) addBreastTargets(object);
  });
  if (!meshes.some(mesh => mesh.userData.breastTargets)) throw new Error('The body shape controls are missing.');
  scene.add(model);
  makeControls();
  for (const button of document.querySelectorAll('button')) button.disabled = false;
  setView('body');
  status.textContent = 'Ready · 9 shape controls';
}

document.querySelector('#reset').addEventListener('click', () => {
  values = { ...defaults };
  syncInputs();
  remember();
  status.textContent = 'Restored your starting shape';
});
document.querySelector('#save').addEventListener('click', () => {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([JSON.stringify(values, null, 2)], { type: 'application/json' }));
  link.href = url; link.download = 'Fixi-preset.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
document.querySelector('#load').addEventListener('click', () => document.querySelector('#preset-file').click());
document.querySelector('#preset-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const next = parsePreset(JSON.parse(await file.text()));
    defaults = { ...next };
    values = next;
    syncInputs();
    remember();
    document.querySelector('#starting-point').textContent = 'Your loaded preset is the starting point.';
    status.textContent = 'Preset loaded';
  } catch (error) {
    status.textContent = 'That preset could not be loaded. Choose a Fixi preset JSON file.';
  } finally { event.target.value = ''; }
});
for (const button of document.querySelectorAll('[data-view]')) button.addEventListener('click', () => setView(button.dataset.view));
loadModel().catch(error => { status.textContent = 'Unable to load the model. Reload to try again.'; console.error(error); });
