// Deterministic screenshot states (?shot=cover|title|boss|victory).
// Each arranges a real mid-game moment through the game's own API so the
// cover shows the tactics at their richest: grid, overlays, preview, order.

export function setupShot(name, api) {
  if (name === 'title') {
    api.startCampaign();
    api.showTitle();
    return true;
  }
  if (name === 'cover') {
    // Chapter I, turn 3: the Company has crossed toward the bridge, the
    // Longbow stands on her hill with a shot lined up and previewed.
    api.startCampaign();
    api.beginChapter(0, { skipBriefing: true });
    api.place('warden', 6, 4);
    api.place('longbow', 4, 2);
    api.place('embermage', 5, 6);
    api.place('lancer', 6, 3);
    api.place('dawnmender', 4, 5);
    api.placeEnemy('husk', 7, 3);
    api.wound('warden', 7);
    api.wound('lancer', 5);
    api.setTurn(3);
    api.setScore(640);
    api.clearLog();
    api.log('➶ Longbow takes the hill — +1 range over the river.');
    api.log('♜ Warden guards the bridge approach.');
    api.log('⚔ Preview before you commit: 100% hit, no counter.');
    api.selectClass('longbow');
    api.previewAt(7, 3);
    api.hoverPath(5, 4);
    api.banner('▶ PLAYER PHASE — Turn 3');
    return true;
  }
  if (name === 'boss') {
    // Chapter III: Malachar's arena, threat zone lit, heroes spread wide.
    api.startCampaign();
    api.beginChapter(2, { skipBriefing: true });
    api.levelSquad(3);
    api.place('warden', 5, 6);
    api.place('longbow', 3, 6);
    api.place('embermage', 9, 6);
    api.place('lancer', 11, 8);
    api.place('dawnmender', 6, 7);
    api.placeEnemy('warlord', 6, 2);
    api.wound('warden', 9);
    api.woundEnemy('warlord', 14);
    api.setTurn(4);
    api.setScore(2180);
    api.clearLog();
    api.setThreat(true);
    api.log('♛ Malachar’s nova punishes clustered heroes — spread out!');
    api.log('☠ Threat zone shown: every tile the ash-born can strike.');
    api.selectClass('embermage');
    api.previewAt(10, 4);
    api.banner('▶ PLAYER PHASE — Turn 4');
    return true;
  }
  if (name === 'victory') {
    // Between chapters: the squad, its levels, and the upgrade choice.
    api.startCampaign();
    api.beginChapter(0, { skipBriefing: true });
    api.levelSquad(2);
    api.wound('lancer', 8);
    api.wound('embermage', 5);
    api.setScore(1240);
    api.showUpgrade('Chapter I won — Ember Ford is ours!');
    return true;
  }
  return false;
}
