import { StudioEngine } from './dagboek.js';

const verzoekId = process.argv[2];
if (!verzoekId) {
  console.error('Gebruik: npm run goedkeuren -- <verzoek-id>');
  const engine = new StudioEngine();
  const open = engine.leesWachtrij().filter((x) => x.status === 'wacht');
  if (open.length) {
    console.error('\nOpenstaande verzoeken:');
    for (const item of open) {
      console.error(`  ${item.id}  ${item.avatar} (${item.rol}) -> iridium.${item.transitie}()  [${item.aangemaaktOp}]`);
    }
  } else {
    console.error('Er staan op dit moment geen verzoeken open.');
  }
  process.exit(1);
}

try {
  const engine = new StudioEngine();
  const { goedkeuringBlad, uitvoeringBlad } = engine.keurGoed(verzoekId);
  console.log(`Verzoek ${verzoekId} goedgekeurd en uitgevoerd (modus: ${uitvoeringBlad.modus}).`);
  console.log(`  Blad #${goedkeuringBlad.volgnummer} [goedgekeurd] ${goedkeuringBlad.hash.slice(0, 12)}`);
  console.log(`  Blad #${uitvoeringBlad.volgnummer} [uitgevoerd]  ${uitvoeringBlad.hash.slice(0, 12)}`);
} catch (err) {
  console.error('Fout bij goedkeuren:', err.message);
  process.exit(1);
}
