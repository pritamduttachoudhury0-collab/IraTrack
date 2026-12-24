/**
 * ELYSIUM — Lightweight Animated Prologue Director
 * Sequence:
 *   1. Wake Up in Bed: eyelids blink open -> hero lies flat in bed -> sits up -> rises -> exits house!
 *   2. Eerie Market: villagers wave stiffly at empty air & repeat identical unsettling phrases!
 *   3. Town Center Waterfall Blink-Horror Climax:
 *      Blink #1 (0.2s crimson flash!) -> look left/right -> look back at blazing torn sky ->
 *      Blink #2 -> FULL FALL OF HEAVEN (destroyed state!) -> Elder Lumina in the Grand Hall!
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

  async function runWakeUpCutscene(house) {
    running = true;
    aborted = false;
    const cancel = () => { aborted = true; };

    hud.setVisible(false);
    cutscene.showBars('Morning... something feels strangely quiet.', true, cancel);
    cutscene.setLids(1, 0);

    // Put hero tucked cleanly in bed (head on pillow, boots toward foot of bed!)
    setHeroPose(house.bedPos.x, house.bedPos.y, house.bedPos.z, -Math.PI / 2 + 0.12, 0);
    setCameraDirect(-0.55, 1.85, -1.65, -2.4, 0.96, -3.55);
    await cutscene.wait(450);

    // Double waking blink!
    if (!aborted) {
      cutscene.setLids(0.35, 380);
      await cutscene.wait(420);
      cutscene.setLids(0.95, 160);
      await cutscene.wait(190);
      cutscene.setLids(0, 420);
      audio.playTalk();
      await cutscene.wait(450);
    }

    // Sit up smoothly in bed
    if (!aborted) {
      cutscene.setCaption('The light through the window feels... frozen.');
      const steps = 16;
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
        await cutscene.wait(28);
      }
      await cutscene.wait(220);
    }

    // Stand facing straight toward the glowing sunlit cottage door (z = +6.28 -> yaw = Math.PI!)
    setHeroPose(house.standPos.x, 0, house.standPos.z, 0, Math.PI);
    cutscene.hideAll();
    hud.setVisible(true);
    unlockGameplay(house.standPos.x, house.standPos.z, Math.PI, Math.PI);
    setObjective('Leave the Cottage', 0, 1, 'leave_house');
    hud.showToast('Walk straight through the sunlit door to step outside.', 2800);
    running = false;
  }

  async function runFountainHorrorClimax(onDone) {
    if (running) return;
    running = true;
    aborted = false;

    hud.setVisible(false);
    cutscene.showBars('The waterfall sounds... wrong.', false, null);
    setCameraDirect(0, 2.3, 4.0, 0, 3.0, -10.0);
    await cutscene.wait(500);

    // BLINK #1 — split-second blood-crimson flash!
    cutscene.setLids(1, 130);
    await cutscene.wait(150);
    applyHeavenState('destroyed');
    cutscene.pulseFlash('rgba(235,28,18,0.6)', 240);
    audio.playFall();
    cutscene.setLids(0, 140);
    await cutscene.wait(210);

    // Snap back to "normal" — did you imagine it?
    applyHeavenState('beautiful');
    cutscene.setCaption('...Wait. Did everything just turn red?!');
    // Look Left
    setCameraDirect(0, 2.3, 4.0, -10.5, 2.6, -4.0);
    await cutscene.wait(480);
    // Look Right
    setCameraDirect(0, 2.3, 4.0, 10.5, 2.6, -4.0);
    await cutscene.wait(480);

    // Look back at fountain — SKY TEARS OPEN & FOUNTAIN BLAZES!
    cutscene.setCaption('LOOK AT THE SKY—!!');
    applyHeavenState('destroyed');
    setCameraDirect(0, 2.6, 4.5, 0, 4.6, -14.0);
    cutscene.pulseFlash('rgba(255,68,24,0.72)', 300);
    await cutscene.wait(520);

    // BLINK #2 — Everything is permanently Destroyed!
    await cutscene.blink(150, 110, 260);
    markFlag('heavenFallen', true);
    markFlag('fountainClimaxDone', true);
    cutscene.hideAll();
    hud.setVisible(true);
    unlockGameplay(0, 3.5, 0, 0);
    setObjective('Enter Grand Hall — Meet the Elder Woman', 0, 1, 'enter_hall');
    hud.showToast('⚠ The sky has shattered! Enter the Grand Hall to find the Elder Woman!', 4000);
    running = false;
    onDone?.();
  }

  return {
    runWakeUpCutscene,
    runFountainHorrorClimax,
    isRunning: () => running
  };
}
