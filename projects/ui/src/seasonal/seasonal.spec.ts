import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { SeasonalGreeting } from './greeting';
import { Seasonal } from './seasonal';
import { provideSeasonalDate } from './seasonal-date';

const ATTRIBUTES = [
  'data-ano-novo',
  'data-carnaval',
  'data-pascoa',
  'data-aniversario',
  'data-halloween',
  'data-natal',
];

describe('Seasonal', () => {
  const root = document.documentElement;

  afterEach(() => ATTRIBUTES.forEach((attribute) => root.removeAttribute(attribute)));

  async function renderOn(date: Date, placement?: 'margins' | 'edges', greeting?: 'none') {
    TestBed.configureTestingModule({ providers: [provideSeasonalDate(() => date)] });
    const fixture = TestBed.createComponent(Seasonal);
    if (placement) {
      fixture.componentRef.setInput('placement', placement);
    }
    if (greeting) {
      fixture.componentRef.setInput('greeting', greeting);
    }
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it.each([
    [new Date(2026, 11, 31), 'Feliz Ano Novo!', 'data-ano-novo'],
    [new Date(2026, 1, 16), 'Bom Carnaval!', 'data-carnaval'],
    [new Date(2026, 3, 3), 'Feliz Páscoa!', 'data-pascoa'],
    [new Date(2026, 9, 1), 'Hoje é meu aniversário!', 'data-aniversario'],
    [new Date(2026, 9, 31), 'Feliz Halloween!', 'data-halloween'],
    [new Date(2026, 11, 10), 'Feliz Natal!', 'data-natal'],
  ])('em %s mostra só a ocasião do dia', async (date, greeting, attribute) => {
    const element = await renderOn(date);
    const greetings = [...element.querySelectorAll('.greeting')].map((item) => item.textContent);

    expect(greetings).toHaveLength(1);
    expect(greetings[0]).toContain(greeting);
    expect(ATTRIBUTES.filter((name) => root.hasAttribute(name))).toEqual([attribute]);
  });

  it('num dia comum não mostra nada', async () => {
    const element = await renderOn(new Date(2026, 5, 15));

    expect(element.querySelector('.greeting')).toBeNull();
    expect(ATTRIBUTES.some((name) => root.hasAttribute(name))).toBe(false);
  });

  it.each([
    [new Date(2026, 11, 10), 'vg-natal'],
    [new Date(2026, 9, 31), 'vg-halloween'],
  ])('em %s repassa o placement para %s', async (date, selector) => {
    const element = await renderOn(date, 'edges');

    expect(element.querySelector(selector)?.getAttribute('data-placement')).toBe('edges');
  });

  it('cria só a decoração do dia', async () => {
    const element = await renderOn(new Date(2026, 11, 10));
    const decorations = [...element.children].map((child) => child.tagName.toLowerCase());

    expect(decorations).toEqual(['vg-natal']);
  });

  describe('antes de a decoração do dia carregar', () => {
    async function renderPending(date: Date) {
      TestBed.configureTestingModule({
        providers: [provideSeasonalDate(() => date)],
        deferBlockBehavior: DeferBlockBehavior.Manual,
      });
      const fixture = TestBed.createComponent(Seasonal);
      fixture.componentRef.setInput('greeting', 'none');
      await fixture.whenStable();
      return fixture;
    }

    it('já aplica o acento e anuncia a saudação', async () => {
      const fixture = await renderPending(new Date(2026, 11, 10));
      const greeting = TestBed.inject(SeasonalGreeting);

      expect(fixture.nativeElement.querySelector('vg-natal')).toBeNull();
      expect(root.hasAttribute('data-natal')).toBe(true);
      expect(greeting.occasion()).toBe('natal');
      expect(greeting.text()?.message).toBe('Feliz Natal!');
      expect(() => greeting.release()).not.toThrow();
    });

    it('ao sair da tela, desfaz o acento e o anúncio', async () => {
      const fixture = await renderPending(new Date(2026, 11, 10));
      const greeting = TestBed.inject(SeasonalGreeting);

      fixture.destroy();

      expect(root.hasAttribute('data-natal')).toBe(false);
      expect(greeting.occasion()).toBeNull();
    });
  });

  it('tira o acento que o script do <head> deixou se a data mudou', async () => {
    root.setAttribute('data-natal', '');

    await renderOn(new Date(2026, 11, 26));

    expect(ATTRIBUTES.filter((name) => root.hasAttribute(name))).toEqual(['data-ano-novo']);
  });

  it('num dia comum tira o acento que o script do <head> deixou', async () => {
    root.setAttribute('data-halloween', '');

    await renderOn(new Date(2026, 10, 1));

    expect(ATTRIBUTES.some((name) => root.hasAttribute(name))).toBe(false);
  });

  it.each([
    [new Date(2026, 11, 31), 'ano-novo', 'Feliz Ano Novo!', '.burst'],
    [new Date(2026, 1, 16), 'carnaval', 'Bom Carnaval!', '.burst'],
    [new Date(2026, 3, 3), 'pascoa', 'Feliz Páscoa!', '.burst'],
    [new Date(2026, 9, 1), 'aniversario', 'Hoje é meu aniversário!', '.burst'],
    [new Date(2026, 9, 31), 'halloween', 'Feliz Halloween!', '.bat--swarm'],
    [new Date(2026, 11, 10), 'natal', 'Feliz Natal!', '.burst'],
  ])(
    'com greeting="none", em %s tira o balão e expõe a saudação %s ao app',
    async (date, occasion, message, burst) => {
      const element = await renderOn(date, undefined, 'none');
      const greeting = TestBed.inject(SeasonalGreeting);

      expect(element.querySelector('.greeting')).toBeNull();
      expect(greeting.occasion()).toBe(occasion);
      expect(greeting.text()?.message).toBe(message);

      greeting.release({ x: 120, y: 80 });
      TestBed.tick();

      const item = element.querySelector<HTMLElement>(burst)!;
      expect(item.style.left).toBe('120px');
      expect(item.style.top).toBe('80px');
      expect(item.style.bottom).toBe('auto');
    },
  );

  it('num dia comum, o SeasonalGreeting fica vazio e soltar não faz nada', async () => {
    await renderOn(new Date(2026, 5, 15), undefined, 'none');
    const greeting = TestBed.inject(SeasonalGreeting);

    expect(greeting.occasion()).toBeNull();
    expect(greeting.text()).toBeNull();
    expect(() => greeting.release()).not.toThrow();
  });

  it('desfaz o registro da saudação quando as decorações saem da tela', async () => {
    TestBed.configureTestingModule({
      providers: [provideSeasonalDate(() => new Date(2026, 9, 31))],
    });
    const fixture = TestBed.createComponent(Seasonal);
    await fixture.whenStable();
    const greeting = TestBed.inject(SeasonalGreeting);
    expect(greeting.occasion()).toBe('halloween');

    fixture.destroy();

    expect(greeting.occasion()).toBeNull();
  });
});
