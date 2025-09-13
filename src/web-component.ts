// Web Component 封装
import { CanvasPhotoPlayer, PlayerOptions } from './player';

class CanvasPhotoPlayerElement extends HTMLElement {
  private player: CanvasPhotoPlayer | null = null;
    private container: HTMLDivElement;
    private styleEl: HTMLStyleElement;

  static get observedAttributes() {
    return ['images', 'width', 'height', 'initialindex'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
      this.container = document.createElement('div');
      this.styleEl = document.createElement('style');
      this.styleEl.textContent = `
        :host {
          display: block;
          --cpp-bg-color: #f3f3f3;
          --cpp-loading-color: #888;
          --cpp-error-color: #888;
        }
        .slot-layer {
          position: absolute;
          left: 0; top: 0; width: 100%; height: 100%;
          display: flex; align-items: center; justify-content: center;
          pointer-events: none;
        }
      `;
      this.shadowRoot!.appendChild(this.styleEl);
      // slot 层
      const slotLayer = document.createElement('div');
      slotLayer.className = 'slot-layer';
      slotLayer.innerHTML = `
        <slot name="loading"></slot>
        <slot name="error"></slot>
      `;
      this.shadowRoot!.appendChild(this.container);
      this.shadowRoot!.appendChild(slotLayer);
    this.shadowRoot!.appendChild(this.container);
  }

  connectedCallback() {
    this.initPlayer();
  }

  disconnectedCallback() {
    this.player?.destroy();
    this.player = null;
  }

  attributeChangedCallback() {
    this.initPlayer();
  }

  private getOptions(): PlayerOptions {
    let images: string | string[] = this.getAttribute('images') || '';
    try {
      images = JSON.parse(images);
    } catch {
      // 单图字符串
    }
    return {
      images,
      width: this.hasAttribute('width') ? Number(this.getAttribute('width')) : undefined,
      height: this.hasAttribute('height') ? Number(this.getAttribute('height')) : undefined,
      initialIndex: this.hasAttribute('initialindex') ? Number(this.getAttribute('initialindex')) : undefined,
    };
  }

  private initPlayer() {
    this.player?.destroy();
    this.container.innerHTML = '';
    const options = this.getOptions();
    this.player = new CanvasPhotoPlayer(this.container, options);
    // 事件转发
    if (this.player && typeof this.player.on === 'function') {
      this.player.on('change', (e: any) => this.dispatchEvent(new CustomEvent('change', { detail: e })));
      this.player.on('zoom', (e: any) => this.dispatchEvent(new CustomEvent('zoom', { detail: e })));
      this.player.on('rotate', (e: any) => this.dispatchEvent(new CustomEvent('rotate', { detail: e })));
      this.player.on('load', (e: any) => this.dispatchEvent(new CustomEvent('load', { detail: e })));
      this.player.on('error', (e: any) => this.dispatchEvent(new CustomEvent('error', { detail: e })));
    }
    // 支持宽高样式自定义
    this.container.style.width = options.width ? options.width + 'px' : '';
    this.container.style.height = options.height ? options.height + 'px' : '';
  }
}

customElements.define('canvas-photo-player', CanvasPhotoPlayerElement);

export { CanvasPhotoPlayerElement };
