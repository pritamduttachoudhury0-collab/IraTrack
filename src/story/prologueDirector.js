/**
 * ELYSIUM — Cinematic Story Director (Deliberate Pacing + Illusion Shatter SFX + Voiced Fairy Cutscene)
 * 1. Wake-Up in Bed: calm double eyelid blink -> sit up -> face literal carved wooden cottage door.
 * 2. Fountain Illusion-Break: slow dread -> blink -> LOUD GLASS SHATTER SFX -> smooth left/right pan
 *    (no jerky fast snapping!) -> burning shattered sky reveal -> Grand Hall.
 * 3. Elder Lumina Voiced Cutscene: plays 4 generated MP3 voice clips synced to crisp video captions
 *    while sweeping smoothly around Elder Lumina and the 7 Circular Portal Rings behind her!
 */
export function createPrologueDirector({
  cutscene,
  audio,
  hud,
  dialogue,
  applyHeavenState,
  enterZone,
  setHeroPose,
  setCameraDirect,
  unlockGameplay,
  setObjective,
  markFlag
}) {
  let running = false;
  let aborted = false;

  async function lerpCamera(from, to, durationMs) {
    const steps = Math.max(8, Math.round(durationMs / 28));
    for (let i = 1; i <= steps && !aborted; i++) {
      const t = i / steps;
      const e = t * t * (3 - 2 * t);
      setCameraDirect(
        from.px + (to.px - from.px) * e,
        from.py + (to.py - from.py) * e,
        from.pz + (to.pz - from.pz) * e,
        from.tx + (to.tx - from.tx) * e,
        from.ty + (to.ty - from.ty) * e,
        from.tz + (to.tz - from.tz) * e
      );
      await cutscene.wait(28);
    }
  }

  async function runWakeUpCutscene(house) {
    running = true;
    aborted = false;
    const cancel = () => { aborted = true; };

    hud.setVisible(false);
    cutscene.showBars('Morning... something feels strangely quiet.', true, cancel);
    cutscene.setLids(1, 0);

    setHeroPose(house.bedPos.x, house.bedPos.y, house.bedPos.z, -Math.PI / 2 + 0.12, 0);
    setCameraDirect(-0.55, 1.85, -1.65, -2.4, 0.96, -3.55);
    await cutscene.wait(1100);

    if (!aborted) {
      cutscene.setLids(0.4, 650);
      await cutscene.wait(780);
      cutscene.setLids(0.96, 320);
      await cutscene.wait(420);
      cutscene.setLids(0, 850);
      audio.playTalk();
      await cutscene.wait(900);
    }

    if (!aborted) {
      cutscene.setCaption('The light through the window feels... frozen.');
      const steps = 32;
      for (let i = 1; i <= steps && !aborted; i++) {
        const t = i / steps;
        const ease = t * t * (3 - 2 * t);
        setHeroPose(
          house.bedPos.x,
          house.bedPos.y + ease * 0.12,
          house.bedPos.z + ease * 0.22,
          (-Math.PI / 2 + 0.12) * (1 - ease),
          0
        );
        setCameraDirect(-0.55 + ease * 0.85, 1.85 + ease * 0.1, -1.65 + ease * 1.4, -2.4 + ease * 0.8, 1.0, -3.55 + ease * 0.6);
        await cutscene.wait(42);
      }
      await cutscene.wait(700);
    }

    cutscene.hideAll();
    hud.setVisible(true);
    setHeroPose(house.standPos.x, 0, house.standPos.z, 0, Math.PI);
    unlockGameplay(house.standPos.x, house.standPos.z, Math.PI, Math.PI);
    setObjective('Leave the Cottage', 0, 1, 'leave_house');
    if (!aborted) hud.showToast('Walk to the oak front door to step outside.', 2800);
    running = false;
  }

  /**
   * Slow, deliberate, spine-chilling Fountain Illusion-Break with GLASS SHATTER sound!
   */
  async function runFountainHorrorClimax(onDone) {
    if (running) return;
    running = true;
    aborted = false;

    hud.setVisible(false);
    cutscene.showBars('The waterfall... it stopped moving.', false, null);
    setCameraDirect(0, 2.35, 5.2, 0, 2.8, -8.5);
    await cutscene.wait(1900);

    // Slow suspenseful blink -> CRISP GLASS SHATTER -> blood-red ruined truth!
    cutscene.setLids(1, 340);
    await cutscene.wait(520);
    applyHeavenState('destroyed');
    cutscene.pulseFlash('rgba(235,28,22,0.58)', 480);
    audio.playIllusionShatter();
    cutscene.setLids(0, 420);
    await cutscene.wait(1450);

    // Smooth eerie slow pan LEFT (gives glass shards room to echo!)
    cutscene.setCaption('...Wait. Did the sky just shatter like glass?');
    await lerpCamera(
      { px: 0, py: 2.35, pz: 5.2, tx: 0, ty: 2.8, tz: -8.5 },
      { px: 0, py: 2.35, pz: 5.2, tx: -7.5, ty: 2.8, tz: -5.5 },
      1850
    );
    await cutscene.wait(750);

    // Smooth eerie slow pan RIGHT across the crumbling plaza
    await lerpCamera(
      { px: 0, py: 2.35, pz: 5.2, tx: -7.5, ty: 2.8, tz: -5.5 },
      { px: 0, py: 2.35, pz: 5.2, tx: 7.5, ty: 2.8, tz: -5.5 },
      2100
    );
    await cutscene.wait(750);

    // Slow dramatic sweep upward to the blazing torn sky & fountain
    cutscene.setCaption('The illusion is gone. This is what Heaven really looks like.');
    audio.playFall();
    cutscene.pulseFlash('rgba(255,62,28,0.6)', 580);
    await lerpCamera(
      { px: 0, py: 2.35, pz: 5.2, tx: 7.5, ty: 2.8, tz: -5.5 },
      { px: 0, py: 2.8, pz: 5.8, tx: 0, ty: 4.8, tz: -13.5 },
      2200
    );
    await cutscene.wait(1500);

    // Calm final blink
    await cutscene.blink(360, 260, 520);
    markFlag('heavenFallen', true);
    markFlag('fountainClimaxDone', true);
    cutscene.hideAll();
    hud.setVisible(true);
    unlockGameplay(0, 4.2, 0, 0);
    setObjective('Enter Grand Hall — Meet Elder Lumina', 0, 1, 'enter_hall');
    hud.showToast('⚠ Heaven’s illusion shattered! Enter the Grand Hall.', 4200);
    running = false;
    onDone?.();
  }

  /**
   * Full Voiced Elder Lumina Story Cutscene with video-style captions & sweeping camera framing
   * her graceful sculpted fairy figure AND the 7 Circular Portal Rings behind her!
   */
  async function runLuminaStoryCutscene(onDone) {
    if (running) return;
    running = true;
    aborted = false;
    const cancel = () => { aborted = true; audio.stopVoice(); };

    const beats = [
      {
        audioUrl: './audio/lumina_01.mp3',
        text: 'Elder Lumina: “Come closer, child. What you witnessed at the fountain was no dream… the illusion has finally shattered.”',
        from: { px: 0, py: 2.5, pz: -3.2, tx: 0, ty: 2.5, tz: -11.8 },
        to: { px: -1.6, py: 2.75, pz: -5.2, tx: 0, ty: 2.75, tz: -11.8 },
        fallbackMs: 17500 // actual clip = 13.75s
      },
      {
        audioUrl: './audio/lumina_02.mp3',
        text: 'Elder Lumina: “Long ago, a shadow broke the Great Seal and Heaven fell into ruin. We wove a morning spell to keep our people calm… until today.”',
        from: { px: -1.6, py: 2.75, pz: -5.2, tx: 0, ty: 2.75, tz: -11.8 },
        to: { px: 2.2, py: 2.9, pz: -5.0, tx: 0, ty: 2.7, tz: -11.8 },
        fallbackMs: 19000 // actual clip = 15.00s
      },
      {
        audioUrl: './audio/lumina_03.mp3',
        text: 'Elder Lumina: “Behind me stand the Seven Rings of Eternity. Each circular gate opens directly to a corrupted realm.”',
        from: { px: 2.2, py: 2.9, pz: -5.0, tx: 0, ty: 2.7, tz: -11.8 },
        to: { px: 0, py: 4.1, pz: -0.5, tx: 0, ty: 2.8, tz: -15.5 },
        fallbackMs: 16500 // actual clip = 12.79s
      },
      {
        audioUrl: './audio/lumina_04.mp3',
        text: 'Elder Lumina: “Step through any ring when you are ready, brave one. Wield your sword, free the kings, and restore the dawn.”',
        from: { px: 0, py: 4.1, pz: -0.5, tx: 0, ty: 2.8, tz: -15.5 },
        to: { px: 0, py: 2.85, pz: -4.8, tx: 0, ty: 2.55, tz: -11.8 },
        fallbackMs: 15000 // actual clip = 11.04s
      }
    ];

    hud.setVisible(false);
    cutscene.showBars('', true, cancel);

    for (const b of beats) {
      if (aborted) break;
      cutscene.setCaption(b.text);
      let clipDone = false;
      const a = audio.playVoiceClip(b.audioUrl, () => { clipDone = true; });
      const camPromise = lerpCamera(b.from, b.to, 6800);
      const start = Date.now();
      while (!aborted && !clipDone && Date.now() - start < b.fallbackMs) {
        await cutscene.wait(120);
      }
      await camPromise;
      if (a && !aborted) await cutscene.wait(450);
    }

    audio.stopVoice();
    markFlag('luminaIntroDone', true);
    cutscene.hideAll();
    hud.setVisible(true);
    unlockGameplay(0, -5.5, 0, 0);
    setObjective('Walk Through Any of the 7 Portal Rings', 0, 7, 'reclaim_realms');
    hud.showToast('Walk straight through any glowing Ring behind Lumina to enter a realm!', 4200);
    running = false;
    onDone?.();
  }

  return {
    runWakeUpCutscene,
    runFountainHorrorClimax,
    runLuminaStoryCutscene,
    isRunning: () => running
  };
}
