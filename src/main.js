import { World } from './world.js';
import { Renderer3D } from './renderer.js';
import { SoundFX, SandboxUI } from './ui.js';
import { scatterNature } from './nature.js';

import { startFoothills } from './campaign.js';

window.addEventListener('load', () => {
  const world = new World();
  if (new URLSearchParams(location.search).get('mode') === 'campaign') startFoothills(world);
  scatterNature(world, { density: 1 });
  const sfx = new SoundFX();
  const renderer = new Renderer3D(document.getElementById('canvas-container'), document.getElementById('overlay-canvas'), world, sfx);
  const ui = new SandboxUI(world, renderer, sfx);
  window.addEventListener('resize', () => renderer.resize());

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    world.step(dt);
    renderer.sync(dt);
    ui.update(dt);
  }
  requestAnimationFrame(loop);
});
