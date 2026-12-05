import { SeasonalOccasion, seasonalOccasion } from './calendar';
import { SEASONAL_INIT_SCRIPT, hasSeasonalInitScript } from './seasonal-init';

const OCCASIONS: readonly SeasonalOccasion[] = [
  'ano-novo',
  'carnaval',
  'pascoa',
  'aniversario',
  'halloween',
  'natal',
];

const root = document.documentElement;

/** A ocasião que o <html> exibe depois do script, ou null se nenhuma. */
function marked(): SeasonalOccasion | null {
  const found = OCCASIONS.filter((occasion) => root.hasAttribute(`data-${occasion}`));
  expect(found.length).toBeLessThanOrEqual(1);
  return found[0] ?? null;
}

function clear(): void {
  OCCASIONS.forEach((occasion) => root.removeAttribute(`data-${occasion}`));
}

/** Roda o script como o navegador rodaria, no dia, no caminho e com o data-exclude informados. */
function runScript(date: Date, pathname = '/', exclude?: string): SeasonalOccasion | null {
  clear();
  vi.setSystemTime(date);
  const script = document.createElement('script');
  if (exclude !== undefined) {
    script.setAttribute('data-exclude', exclude);
  }
  const fakeDocument = { currentScript: script, documentElement: root };
  new Function('document', 'location', SEASONAL_INIT_SCRIPT)(fakeDocument, { pathname });
  return marked();
}

describe('SEASONAL_INIT_SCRIPT', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));

  afterEach(() => {
    vi.useRealTimers();
    clear();
  });

  it('concorda com seasonalOccasion() em todos os dias de vários anos', () => {
    const divergences: string[] = [];

    for (let day = new Date(2024, 0, 1); day.getFullYear() < 2036;) {
      // Meio-dia e quase meia-noite: a hora não pode mudar o dia considerado.
      for (const hour of [12, 23]) {
        const date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 59);
        const expected = seasonalOccasion(date);
        const actual = runScript(date);
        if (actual !== expected) {
          divergences.push(`${date.toISOString()}: ${actual} ≠ ${expected}`);
        }
      }
      day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    }

    expect(divergences).toEqual([]);
  });

  it('marca o <html> com o atributo da ocasião', () => {
    expect(runScript(new Date(2026, 11, 10))).toBe('natal');
    expect(runScript(new Date(2026, 3, 5))).toBe('pascoa');
  });

  it('num dia comum não marca nada', () => {
    expect(runScript(new Date(2026, 5, 15))).toBeNull();
  });

  it('pula os caminhos de data-exclude e o que vem abaixo deles', () => {
    const natal = new Date(2026, 11, 10);

    expect(runScript(natal, '/admin', '/admin')).toBeNull();
    expect(runScript(natal, '/admin/posts', '/admin')).toBeNull();
    expect(runScript(natal, '/rascunhos/1', '/admin, /rascunhos')).toBeNull();
  });

  it('não confunde um caminho excluído com outro que começa igual', () => {
    const natal = new Date(2026, 11, 10);

    expect(runScript(natal, '/administracao', '/admin')).toBe('natal');
    expect(runScript(natal, '/', '/admin')).toBe('natal');
    expect(runScript(natal, '/posts', '')).toBe('natal');
  });

  it('funciona sem document.currentScript', () => {
    vi.setSystemTime(new Date(2026, 9, 31));
    clear();
    const fakeDocument = { currentScript: null, documentElement: root };

    new Function('document', 'location', SEASONAL_INIT_SCRIPT)(fakeDocument, { pathname: '/' });

    expect(marked()).toBe('halloween');
  });
});

describe('hasSeasonalInitScript', () => {
  it('aceita o script reformatado pelo Prettier do app', () => {
    const reformatted = `<head><script data-exclude="/admin">\n      ${SEASONAL_INIT_SCRIPT.replace(/\n/g, '\n      ')}\n    </script></head>`;

    expect(hasSeasonalInitScript(reformatted)).toBe(true);
  });

  it('acusa uma cópia desatualizada', () => {
    const outdated = SEASONAL_INIT_SCRIPT.replace('d <= 25', 'd <= 24');

    expect(hasSeasonalInitScript(`<script>${outdated}</script>`)).toBe(false);
  });
});
