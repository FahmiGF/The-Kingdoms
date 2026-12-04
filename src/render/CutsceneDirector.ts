import {cinematicCallouts, crownActs} from '../data/aethelgard.ts';
import {bosses} from '../data/bosses.ts';
import {champions} from '../data/heroes.ts';
import {cinematicVoice, resetVoice} from '../audio/VoiceOverManager.ts';

const T = window.THREE;
const mythics = new Set(champions.map(hero => hero.name));
const seenKey = 'kingdoms.cutscenes.seen';
const smooth = (x: number) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};

function subjectProfile(s, unit) {
  if(unit.bossId && bosses[unit.bossId]){
    const b=bosses[unit.bossId];
    return {title:b.name,epithet:b.faction+' · '+b.role+' · '+b.trait,color:b.color,fog:b.color,seconds:15,clip:({aurelia:'Staff_Ascension',morvath:'Staff_Ascension',borin:'Hammer_Slam',korvin:'Hammer_Slam'}[unit.bossId]||'Boss_Roar'),key:unit.bossId,voice:unit.bossId,lines:[b.motto]};
  }
  if (unit.crownAct) {
    const act = crownActs[unit.crownAct - 1];
    return {...act, title: act.boss, key: 'crown-' + unit.crownAct, voice: 'crown-' + unit.crownAct};
  }
  if (unit.boss) return {
    title: unit.title ?? unit.name, epithet: s.wave ? 'Wave ' + s.wave.number + ' · Milestone Boss' : 'Enemy Champion',
    color: 0xf3a180, fog: 0x78546c, seconds: 5.2, clip: 'Boss_Roar',
    key: 'boss-' + unit.name, voice: 'boss-entry',
    lines: cinematicCallouts['boss-entry'],
  };
  if (unit.owner === s.faction && mythics.has(unit.name) && unit.hero) return {
    title: unit.name, epithet: 'Mythic Champion', color: unit.name === 'Thor' ? 0x9eb7ff : 0xebc88c,
    fog: unit.name === 'Thor' ? 0x435680 : 0x847d68, seconds: 4.9,
    clip: unit.name === 'Thor' ? 'Hammer_Slam' : 'Cast', key: 'mythic-' + unit.name, voice: 'hero-entry',
    lines: cinematicCallouts['hero-entry'],
  };
}

export class CutsceneDirector {
  overlay;
  title;
  epithet;
  caption;
  skipButton;
  prefs;
  audio;
  state;
  active;
  focused;
  seen = new Set<string>();
  handled = new Set<number>();

  constructor(container, prefs, audio) {
    this.prefs = prefs;
    this.audio = audio;
    try {
      const seen = JSON.parse(localStorage.getItem(seenKey) || '[]');
      if (Array.isArray(seen)) this.seen = new Set(seen.filter(item => typeof item === 'string'));
    } catch {}
    this.overlay = document.createElement('section');
    this.overlay.className = 'battle-cutscene';
    this.overlay.hidden = true;
    this.overlay.setAttribute('aria-label', 'Battlefield cutscene');
    this.overlay.innerHTML = '<div class="cutscene-title"><img class="trait-badge" hidden><strong></strong><span></span></div><p class="cutscene-caption" role="status"></p><button type="button" class="cutscene-skip">[Space / Esc] Skip Cutscene</button>';
    this.title = this.overlay.querySelector('strong');
    this.epithet = this.overlay.querySelector('span');
    this.caption = this.overlay.querySelector('p');
    this.skipButton = this.overlay.querySelector('button');
    this.skipButton.addEventListener('click', () => this.skip());
    container.append(this.overlay);
    window.addEventListener('keydown', event => {
      if (!this.active) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat && (event.key === 'Escape' || event.code === 'Space')) this.skip();
    }, true);
  }

  skip(){if(this.active&&(!this.active.unit.bossId||this.active.elapsed>=1.5))this.finish();}

  reset(state = null) {
    this.finish(false);
    this.state = state;
    this.handled.clear();
  }

  observe(s, canStart) {
    if (this.state !== s) this.reset(s);
    if (this.active || !canStart || s.defeated || s.victory) return;
    const units = [...s.units, ...(s.fleet || [])];
    const candidates = [...units.filter(u => u.boss), ...s.units.filter(u => !u.boss && u.hero)];
    for (const unit of candidates) {
      if (unit.hp <= 0 || this.handled.has(unit.id)) continue;
      const profile = subjectProfile(s, unit);
      if (!profile) continue;
      this.handled.add(unit.id);
      if (this.prefs.skipSeenCutscenes && this.seen.has(profile.key)) continue;
      const positions = new Float32Array(54 * 3);
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
      const material = new T.PointsMaterial({color: profile.color, size: .075, transparent: true, depthWrite: false});
      const motes = new T.Points(geometry, material);
      motes.frustumCulled = false;
      this.active = {unit, profile, elapsed: 0, line: -1, motes, controller: new AbortController()};
      this.title.parentElement.hidden=!!unit.bossId;this.skipButton.disabled=!!unit.bossId;
      this.overlay.classList.toggle('faction-entrance',!!unit.bossId);
      const badge=this.overlay.querySelector('.trait-badge');badge.hidden=!unit.bossId;
      if(unit.bossId){badge.src='/public/assets/icons/bosses/'+unit.bossId+'.png';badge.alt=bosses[unit.bossId].trait;}
      this.title.textContent = profile.title;
      this.epithet.textContent = profile.epithet;
      this.caption.textContent = '';
      this.focused = document.activeElement;
      this.overlay.hidden = false;
      this.overlay.style.setProperty('--cutscene-fade', '0');
      this.skipButton.focus({preventScroll: true});
      resetVoice();
      if(!unit.bossId)this.audio.cue('boss-stinger');
      break;
    }
  }

  advance(dt) {
    const shot = this.active;
    if (!shot) return;
    shot.elapsed += dt;
    if (shot.elapsed >= shot.profile.seconds) {
      this.finish();
      return;
    }
    const fade = smooth(shot.elapsed / (shot.unit.bossId?3:.65)) * smooth((shot.profile.seconds - shot.elapsed) / (shot.unit.bossId?2:.65));
    this.overlay.style.setProperty('--cutscene-fade', String(fade));
    if(shot.unit.bossId){
      this.skipButton.disabled=shot.elapsed<1.5;
      this.title.parentElement.hidden=shot.elapsed<8||shot.elapsed>=13;
      if(shot.elapsed>=3&&!shot.entrance){shot.entrance=true;this.audio.cue('boss-stinger');}
      if(shot.elapsed>=8&&shot.line<0){shot.line=0;this.caption.textContent=shot.profile.lines[0];cinematicVoice(shot.profile.voice,shot.profile.lines[0],this.prefs,this.audio,shot.controller.signal);}
      if(shot.elapsed>=13)this.caption.textContent='';
      return;
    }
    const cue = shot.elapsed >= shot.profile.seconds * .53 ? 1 : shot.elapsed >= .35 ? 0 : -1;
    if (cue >= 0 && cue !== shot.line) {
      shot.line = cue;
      const line = shot.profile.lines[cue];
      this.caption.textContent = 'Commander · ' + line;
      cinematicVoice(shot.profile.voice + '-' + cue, line, this.prefs, this.audio, shot.controller.signal);
    }
  }

  finish(remember = true) {
    const shot = this.active;
    if (!shot) return;
    this.active = null;
    shot.controller.abort();
    shot.motes.parent?.remove(shot.motes);
    shot.motes.geometry.dispose();
    shot.motes.material.dispose();
    if (remember) {
      this.seen.add(shot.profile.key);
      try { localStorage.setItem(seenKey, JSON.stringify([...this.seen])); } catch {}
    }
    this.overlay.hidden = true;
    if (this.focused instanceof HTMLElement && this.focused.isConnected) this.focused.focus({preventScroll: true});
  }

  render(view, draw) {
    const shot = this.active;
    if (!shot) return draw(view.cam);
    const p = shot.elapsed / shot.profile.seconds;
    const subject = shot.unit;
    const center = new T.Vector3(subject.x, subject.y || 0, subject.z);
    const point = (x, y, z) => center.clone().add(new T.Vector3(x, y, z));
    const camera = shot.camera ??= view.cam.clone();
    camera.copy(view.cam);
    const viewRay = view.cam.getWorldDirection(new T.Vector3());
    const normalFocus = view.cam.position.clone().addScaledVector(viewRay, 35);
    const path = shot.path ??= new T.CatmullRomCurve3([
      view.cam.position.clone(), point(-6, 9, 9), point(-3.1, 2.1, 4.8),
      point(2.5, 1.65, 4.9), point(6, 5.5, 8), view.cam.position.clone(),
    ]);
    camera.position.copy(path.getPoint(p));
    const blend = smooth(p / .23) * smooth((1 - p) / .22);
    const shake = Math.max(0, 1 - Math.abs(p - .38) / .095) * .045;
    camera.position.x += Math.sin(p * 215) * shake;
    camera.lookAt(normalFocus.lerp(point(0, .93, 0), blend));
    camera.zoom = T.MathUtils.lerp(view.cam.zoom, 6.3, blend);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.userData.cinematicFocus = .5 + .5 * point(0, .76, 0).project(camera).z;
    camera.userData.cinematicBlur = blend;

    const {scene, sun, fogTiles} = view;
    const color = sun.color.clone(), light = sun.intensity;
    const fog = scene.fog.color.clone(), density = scene.fog.density;
    const sky = scene.background.clone();
    const oldFogTiles = fogTiles?.visible;
    const weather = view.weatherView?.group;
    const oldWeather = weather?.visible;
    sun.color.lerp(new T.Color(shot.profile.color), .88 * blend);
    sun.intensity += .34 * blend;
    scene.fog.color.lerp(new T.Color(shot.profile.fog), blend);
    scene.fog.density += .036 * blend;
    scene.background.lerp(new T.Color(shot.profile.fog), blend);
    if (fogTiles) fogTiles.visible = false;
    if (weather) weather.visible = false;
    if (this.prefs.effects !== 'Low') {
      const attribute = shot.motes.geometry.attributes.position;
      for (let i = 0; i < attribute.count; i++) {
        const angle = i * 2.399 + p * 2.5, radius = 2 + (i % 11) * .49;
        attribute.setXYZ(i, subject.x + Math.cos(angle) * radius, .15 + ((i * .59 + p * 3) % 3.5), subject.z + Math.sin(angle) * radius);
      }
      attribute.needsUpdate = true;
      shot.motes.material.opacity = .7 * blend;
      scene.add(shot.motes);
    }
    try { draw(camera); }
    finally {
      sun.color.copy(color);
      sun.intensity = light;
      scene.fog.color.copy(fog);
      scene.fog.density = density;
      scene.background.copy(sky);
      if (fogTiles) fogTiles.visible = oldFogTiles;
      if (weather) weather.visible = oldWeather;
      scene.remove(shot.motes);
    }
  }
}
