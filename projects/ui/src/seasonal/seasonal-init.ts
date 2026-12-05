/**
 * Script anti-flash das datas comemorativas: vai inline no <head> do index.html, para o acento
 * da data (`data-natal` etc., ver styles/tokens.css) já estar no <html> na primeira pintura, em
 * vez de esperar o Angular carregar o <vg-seasonal>.
 *
 * Repete o calendário de calendar.ts (no fuso de quem visita), porque roda antes de qualquer
 * bundle; um teste da biblioteca garante que os dois concordam dia a dia. Rotas sem decoração
 * (ex.: uma área admin) ficam de fora com `data-exclude` na tag, com prefixos separados por
 * vírgula: `<script data-exclude="/admin">`. O atributo fica fora do conteúdo, então não muda a
 * cópia.
 *
 * Os apps colam este conteúdo em um <script> e verificam com hasSeasonalInitScript() num teste
 * que a cópia continua igual à da biblioteca.
 */
export const SEASONAL_INIT_SCRIPT = `(function () {
  var script = document.currentScript;
  var exclude = script ? script.getAttribute('data-exclude') : null;
  var path = location.pathname;
  if (exclude) {
    var prefixes = exclude.split(',');
    for (var p = 0; p < prefixes.length; p++) {
      var prefix = prefixes[p].trim();
      if (prefix && (path === prefix || path.indexOf(prefix + '/') === 0)) {
        return;
      }
    }
  }
  var now = new Date();
  var y = now.getFullYear();
  var m = now.getMonth();
  var d = now.getDate();
  var a = y % 19;
  var b = Math.floor(y / 100);
  var c = y % 100;
  var e = b % 4;
  var f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3);
  var h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30;
  var l = (32 + 2 * e + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  var n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  var easter = new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
  var days = Math.round((new Date(y, m, d).getTime() - easter.getTime()) / 86400000);
  var occasion = null;
  if ((m === 11 && d >= 26) || (m === 0 && d === 1)) {
    occasion = 'ano-novo';
  } else if (days >= -50 && days <= -47) {
    occasion = 'carnaval';
  } else if (days >= -2 && days <= 0) {
    occasion = 'pascoa';
  } else if (m === 9 && d === 1) {
    occasion = 'aniversario';
  } else if (m === 9 && d === 31) {
    occasion = 'halloween';
  } else if (m === 11 && d <= 25) {
    occasion = 'natal';
  }
  if (occasion) {
    document.documentElement.setAttribute('data-' + occasion, '');
  }
})();`;

/** Remove espaços e quebras de linha, que o Prettier do app pode reformatar. */
function compact(code: string): string {
  return code.replace(/\s+/g, '');
}

/** Se o HTML contém o script anti-flash das datas desta versão da biblioteca. */
export function hasSeasonalInitScript(html: string): boolean {
  return compact(html).includes(compact(SEASONAL_INIT_SCRIPT));
}
