import { User } from '../models';
import { AvatarProviderService } from './avatar-provider.service';
import { TestBed } from '@angular/core/testing';

describe('AvatarProviderService', () => {
  let service: AvatarProviderService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AvatarProviderService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('getAvatarImageUrl', () => {
    it('should return undefined when user is falsy', async () => {
      const result = await service.getAvatarImageUrl(null as unknown as User);
      expect(result).toBeUndefined();
    });

    it('should return undefined when userId is missing', async () => {
      const result = await service.getAvatarImageUrl(
        {} as User,
        'https://avatar.url/${userId}',
      );
      expect(result).toBeUndefined();
    });

    it('should return undefined when avatarImageUrl is not provided', async () => {
      const result = await service.getAvatarImageUrl({ userId: 'u1' } as User);
      expect(result).toBeUndefined();
    });

    it('should return resolved url when image loads', async () => {
      const image = { src: '', onload: vi.fn(), onerror: vi.fn() };
      vi.stubGlobal('Image', function () {
        return image;
      });

      const promise = service.getAvatarImageUrl(
        { userId: 'u1' } as User,
        'https://avatar.url/${userId}',
      );
      image.onload();
      const result = await promise;
      expect(result).toBe('https://avatar.url/u1');
    });

    it('should return undefined when image fails to load', async () => {
      const image = { src: '', onload: vi.fn(), onerror: vi.fn() };
      vi.stubGlobal('Image', function () {
        return image;
      });

      const promise = service.getAvatarImageUrl(
        { userId: 'u1' } as User,
        'https://avatar.url/${userId}',
      );
      image.onerror();
      const result = await promise;
      expect(result).toBeUndefined();
    });
  });
});
