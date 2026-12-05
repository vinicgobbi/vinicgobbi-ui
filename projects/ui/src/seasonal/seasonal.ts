import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';
import { AnoNovo } from './ano-novo/ano-novo';
import { Aniversario } from './aniversario/aniversario';
import { SeasonalOccasion, seasonalOccasion } from './calendar';
import { Carnaval } from './carnaval/carnaval';
import { SeasonalGreeting, SeasonalGreetingMode } from './greeting';
import { Halloween } from './halloween/halloween';
import { Natal } from './natal/natal';
import { Pascoa } from './pascoa/pascoa';
import { SeasonalPlacement } from './placement';
import { SEASONAL_DATE } from './seasonal-date';

const OCCASIONS: readonly SeasonalOccasion[] = [
  'ano-novo',
  'carnaval',
  'pascoa',
  'aniversario',
  'halloween',
  'natal',
];

/**
 * Todas as datas comemorativas num elemento só: Ano Novo, Carnaval, Páscoa, aniversário,
 * Halloween e Natal. Cada decoração só aparece na sua data, e os períodos não se sobrepõem
 * (ver calendar.ts); fora delas, nada é renderizado.
 *
 * Não precisa de `@defer` no app: logo depois da primeira renderização (ou da hidratação), ele
 * decide a data, aplica o acento no <html> e anuncia a saudação no SeasonalGreeting. Só a
 * decoração do dia é baixada, à parte. Para o acento estar certo já na primeira pintura, use
 * também o SEASONAL_INIT_SCRIPT.
 */
@Component({
  selector: 'vg-seasonal',
  imports: [AnoNovo, Carnaval, Pascoa, Aniversario, Halloween, Natal],
  template: `
    @switch (occasion()) {
      @case ('ano-novo') {
        @defer (on immediate) {
          <vg-ano-novo [greeting]="greeting()" />
        }
      }
      @case ('carnaval') {
        @defer (on immediate) {
          <vg-carnaval [greeting]="greeting()" />
        }
      }
      @case ('pascoa') {
        @defer (on immediate) {
          <vg-pascoa [greeting]="greeting()" />
        }
      }
      @case ('aniversario') {
        @defer (on immediate) {
          <vg-aniversario [greeting]="greeting()" />
        }
      }
      @case ('halloween') {
        @defer (on immediate) {
          <vg-halloween [placement]="placement()" [greeting]="greeting()" />
        }
      }
      @case ('natal') {
        @defer (on immediate) {
          <vg-natal [placement]="placement()" [greeting]="greeting()" />
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
})
export class Seasonal {
  /** Onde Natal e Halloween penduram enfeites e aranha; ver SeasonalPlacement. */
  readonly placement = input<SeasonalPlacement>('margins');
  /**
   * `none` tira o balão da saudação; o app a mostra onde quiser com o SeasonalGreeting. Ver
   * SeasonalGreetingMode.
   */
  readonly greeting = input<SeasonalGreetingMode>('floating');

  /** A ocasião do dia; null num dia comum, no SSR e antes da primeira renderização. */
  protected readonly occasion = signal<SeasonalOccasion | null>(null);

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    const today = inject(SEASONAL_DATE);
    const greeting = inject(SeasonalGreeting);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const occasion = seasonalOccasion(today());
      // Acerta o acento que o SEASONAL_INIT_SCRIPT pôs, se a data virou desde então.
      for (const other of OCCASIONS) {
        if (other !== occasion) {
          root.removeAttribute(`data-${other}`);
        }
      }
      if (!occasion) {
        return;
      }
      root.setAttribute(`data-${occasion}`, '');
      destroyRef.onDestroy(greeting.announce(occasion));
      this.occasion.set(occasion);
    });
    // Ao sair da tela (ex.: uma área do app sem decoração), o acento volta ao normal, mesmo que
    // a decoração ainda não tenha carregado.
    destroyRef.onDestroy(() => {
      const occasion = this.occasion();
      if (occasion) {
        root.removeAttribute(`data-${occasion}`);
      }
    });
  }
}
