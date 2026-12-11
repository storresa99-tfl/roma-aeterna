// Concordancia de número para los nombres de pueblos que hacen de sujeto («Etruscos piden la paz», «Cartago pide la paz»).
// Cubre los nombres de data/factions.ts y de text-politics.ts (dipText.actor).
const plural = new Set([
  'Etruscos', 'Latinos', 'Sabinos', 'Volscos', 'Samnitas', 'Galos', 'Griegos del sur', 'Íberos', 'Iberos', 'Lusitanos', 'Ilirios',
  'Germanos', 'Britanos', 'Dacios', 'Godos', 'Alamanes', 'Francos', 'Vándalos', 'Hunos', 'Piratas',
])
export const isPluralName = (name: string) => plural.has(name)
/** Elige la forma verbal según el número del sujeto: `agree(n, 'pide', 'piden')`. */
export const agree = (name: string, singular: string, pluralForm: string) => isPluralName(name) ? pluralForm : singular
