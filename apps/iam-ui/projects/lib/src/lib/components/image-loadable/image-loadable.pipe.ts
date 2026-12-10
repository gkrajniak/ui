import { imageLoadable } from '../../utils';
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'imageLoadable',
  standalone: true,
  pure: true,
})
export class ImageLoadablePipe implements PipeTransform {
  async transform(url?: string): Promise<boolean> {
    return imageLoadable(url);
  }
}
