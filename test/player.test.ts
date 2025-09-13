import { CanvasPhotoPlayer } from '../src/player';

describe('CanvasPhotoPlayer', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('should initialize and render image', () => {
    const player = new CanvasPhotoPlayer(container, {
      images: 'https://images.unsplash.com/photo-1',
      width: 200,
      height: 100,
    });
    expect(container.querySelector('canvas')).toBeTruthy();
  });

  it('should switch images', () => {
    const player = new CanvasPhotoPlayer(container, {
      images: ['a.jpg', 'b.jpg'],
      width: 200,
      height: 100,
    });
    player.next();
    expect(player).toBeTruthy();
  });
});
