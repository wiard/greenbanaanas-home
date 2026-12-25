export const PROEF_OMSCHRIJVINGEN = {
  samplesNormaliseren:
    'Proefuitvoering: klankbestanden zouden worden genormaliseerd naar een gelijk geluidsniveau (geen lokale bestanden gewijzigd).',
  sjabloonExporteren:
    'Proefuitvoering: een sjabloonstructuur zou vanaf de synthesizer worden uitgelezen (geen apparaat aangeraakt).',
  importmapMaken:
    'Proefuitvoering: een importmap met klanken zou worden klaargezet voor de Iridium (geen lokale mappen aangemaakt).',
  importeren:
    'Proefuitvoering: na menselijke goedkeuring zou de importmap op de synthesizer worden gezet vanaf het gekozen startnummer.',
  testen:
    'Proefuitvoering: de geïmporteerde klanken zouden op de synthesizer worden nagelopen en getest.'
};

export function sanitizeNotitie(text, maxLengte = 240) {
  if (!text) return '';
  const cleaned = String(text)
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLengte);
  // Voorkom dat per ongeluk een lokaal thuispad of e-mailadres in het openbare dagboek belandt.
  return cleaned
    .replace(/\/Users\/[^\s"']+/g, '[pad]')
    .replace(/\/home\/[^\s"']+/g, '[pad]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[adres]');
}

export function maakAanroep(namespace, avatar, worldId, transitieId) {
  return `${namespace}::${avatar}.${worldId}.${transitieId}()`;
}
