import { describe, it, expect } from 'vitest';
import SharedLink from './page';
import Home from '../../page';

const open = (share: string) => SharedLink({ params: Promise.resolve({ share }) });

describe('shared link route', () => {
  it('renders the practice page for a preset or a hand-made link', async () => {
    expect((await open('multi-100')).type).toBe(Home);
    expect((await open('add-sub-1-20-max20')).type).toBe(Home);
    expect((await open('Multi_100.')).type).toBe(Home);
  });

  it('answers with not-found for anything that is not a link', async () => {
    for (const share of ['multi-10', 'robots.txt', 'wp-login.php', 'settingz']) {
      await expect(open(share), share).rejects.toMatchObject({ digest: expect.stringContaining('404') });
    }
  });
});
