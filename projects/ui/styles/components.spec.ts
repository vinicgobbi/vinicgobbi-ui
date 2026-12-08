import components from './components.css' with { loader: 'text' };
import { parseBlocks } from './testing/parse-css';

const blocks = parseBlocks(components);

describe('components.css', () => {
  it('o card tem espaço interno, ajustável por --card-padding', () => {
    expect(blocks.get('.card')?.get('padding')).toBe('var(--card-padding, 1.25rem)');
  });
});
