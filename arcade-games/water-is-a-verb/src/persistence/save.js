(function attachSave(root) {
  const WIAV = root.WIAV ||= {};
  const SAVE_KEY = 'water-is-a-verb-save-v1';
  function createDefaultSave() {
    return { version: WIAV.GAME_VERSION || 1, highestUnlockedChapter: 0, bestScores: {}, bestGrades: {}, completed: false, endlessUnlocked: false,
      settings: { quality:'auto', reducedMotion:false, masterVolume:.78, musicVolume:.72, effectsVolume:.82 } };
  }
  function migrate(value) {
    if (!value || typeof value!=='object') return value;
    const source={...value,settings:{...(value.settings||{})}};
    if ((Number(source.version)||0)<1) {
      if (source.highestUnlockedChapter==null && source.chapter!=null) source.highestUnlockedChapter=source.chapter;
      if (source.bestScores==null && source.scores&&typeof source.scores==='object') source.bestScores=source.scores;
      if (source.bestGrades==null && source.grades&&typeof source.grades==='object') source.bestGrades=source.grades;
      if (source.completed==null && source.complete!=null) source.completed=source.complete;
      if (source.settings.masterVolume==null && source.settings.volume!=null) source.settings.masterVolume=source.settings.volume;
    }
    return source;
  }
  function sanitize(value) {
    const base=createDefaultSave();
    value=migrate(value);
    if (!value || typeof value!=='object') return base;
    const incomingSettings=value.settings&&typeof value.settings==='object'?value.settings:{};
    const out={
      version:base.version,
      highestUnlockedChapter:value.highestUnlockedChapter,
      bestScores:value.bestScores,
      bestGrades:value.bestGrades,
      completed:value.completed,
      endlessUnlocked:value.endlessUnlocked,
      settings:{
        quality:incomingSettings.quality,
        reducedMotion:incomingSettings.reducedMotion,
        masterVolume:incomingSettings.masterVolume,
        musicVolume:incomingSettings.musicVolume,
        effectsVolume:incomingSettings.effectsVolume,
      },
    };
    out.highestUnlockedChapter=Math.max(0,Math.min(5,Number(out.highestUnlockedChapter)||0));
    out.bestScores=out.bestScores&&typeof out.bestScores==='object'?{...out.bestScores}:{};
    out.bestGrades=out.bestGrades&&typeof out.bestGrades==='object'?{...out.bestGrades}:{};
    out.completed=Boolean(out.completed); out.endlessUnlocked=Boolean(out.endlessUnlocked||out.completed);
    if (!['auto','high','low'].includes(out.settings.quality)) out.settings.quality='auto';
    for (const key of ['masterVolume','musicVolume','effectsVolume']) { const n=Number(out.settings[key]); out.settings[key]=Number.isFinite(n)?Math.max(0,Math.min(1,n)):base.settings[key]; }
    out.settings.reducedMotion=Boolean(out.settings.reducedMotion);
    return out;
  }
  function defaultStorage() {
    try { return root.localStorage; } catch { return null; }
  }
  function loadSave(storage) {
    if (arguments.length === 0) storage = defaultStorage();
    if (!storage?.getItem) return createDefaultSave();
    try { const raw=storage.getItem(SAVE_KEY); return raw ? sanitize(JSON.parse(raw)) : createDefaultSave(); }
    catch { return createDefaultSave(); }
  }
  function storeSave(save, storage) {
    if (arguments.length < 2) storage = defaultStorage();
    const clean=sanitize(save);
    try { if (storage?.setItem) storage.setItem(SAVE_KEY,JSON.stringify(clean)); } catch {}
    return clean;
  }
  WIAV.SAVE_KEY=SAVE_KEY; WIAV.createDefaultSave=createDefaultSave; WIAV.loadSave=loadSave; WIAV.storeSave=storeSave;
})(globalThis);
