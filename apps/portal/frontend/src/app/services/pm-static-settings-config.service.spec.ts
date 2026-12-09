import { PMStaticSettingsConfigService } from './pm-static-settings-config.service';
import { describe, expect, it } from 'vitest';

describe('PMStaticSettingsConfigService', () => {
  it('returns static settings with header and links', async () => {
    const service = new PMStaticSettingsConfigService();
    const config = await service.getStaticSettingsConfig();

    expect(config.header).toEqual({
      title: 'Platform Mesh Portal',
      logo: 'assets/logo.svg',
      favicon: 'assets/logo.svg',
    });
    expect(config.links).toEqual([
      { title: 'Platform Mesh', link: 'https://platform-mesh.io' },
      {
        title: 'Platform Mesh GitHub',
        link: 'https://github.com/platform-mesh',
      },
    ]);
  });
});
