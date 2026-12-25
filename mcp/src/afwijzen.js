import { StudioEngine } from './dagboek.js';

const verzoekId = process.argv[2];
const reden = process.argv.slice(3).join(' ').trim();

if (!verzoekId) {
  console.error('Gebruik: npm run afwijzen -- <verzoek-id> [reden]');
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
  const { blad } = engine.wijsAf(verzoekId, reden);
  console.log(`Verzoek ${verzoekId} afgewezen.`);
  console.log(`  Blad #${blad.volgnummer} [afgewezen] ${blad.hash.slice(0, 12)}`);
} catch (err) {
  console.error('Fout bij afwijzen:', err.message);
  process.exit(1);
}
