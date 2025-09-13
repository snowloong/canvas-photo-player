// CanvasPhotoPlayer 主类骨架

export interface PlayerOptions {
  images: string | string[];
  width?: number;
  height?: number;
  initialIndex?: number;
  locale?: Partial<PlayerLocale>;
  animation?: 'fade' | 'slide' | 'none';
  /**
   * 自定义 loading DOM，可为字符串、Element、函数
   */
  loadingNode?: string | HTMLElement | (() => HTMLElement);
  /**
   * 自定义 error DOM，可为字符串、Element、函数
   */
  errorNode?: string | HTMLElement | (() => HTMLElement);
}

export interface PlayerLocale {
  loading: string;
  error: string;
}

export class CanvasPhotoPlayer {
  /**
   * 显示 loading，content 可为 string/HTMLElement，false 表示关闭 loading
   */
  setLoading(content: string | HTMLElement | false) {
    if (!this.loadingDiv) return;
    if (content === false) {
      this.hideLoading();
      return;
    }
    this.loadingDiv.innerHTML = '';
    if (typeof content === 'string') {
      this.loadingDiv.innerHTML = content;
    } else if (content instanceof HTMLElement) {
      this.loadingDiv.appendChild(content);
    }
    this.loadingDiv.style.display = 'flex';
  }

  /**
   * 显示 error，content 可为 string/HTMLElement，false 表示关闭 error
   */
  setError(content: string | HTMLElement | false) {
    if (!this.errorDiv) return;
    if (content === false) {
      this.hideError();
      return;
    }
    this.errorDiv.innerHTML = '';
    if (typeof content === 'string') {
      this.errorDiv.innerHTML = content;
    } else if (content instanceof HTMLElement) {
      this.errorDiv.appendChild(content);
    }
    this.errorDiv.style.display = 'flex';
  }
  private loadingDiv: HTMLElement | null = null;
  private errorDiv: HTMLElement | null = null;
  private container: HTMLElement;
  private options: PlayerOptions;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private images: string[];
  private imgElements: (HTMLImageElement | null)[] = [];
  private loading: boolean = false;
  private fadeAlpha: number = 1;
  private fadeTimer: number | null = null;
  private slideOffset: number = 0;
  private slideTimer: number | null = null;
  private animation: 'fade' | 'slide' | 'none' = 'fade';
  private currentIndex: number = 0;
  private width: number = 800;
  private height: number = 600;
  // 交互状态
  private scale: number = 1;
  private rotation: number = 0; // 角度
  private offsetX: number = 0;
  private offsetY: number = 0;
  private dragging: boolean = false;
  private lastX: number = 0;
  private lastY: number = 0;
  private isPointerDown: boolean = false;
  private isShift: boolean = false;
  private touchStartDist: number = 0;
  private touchStartAngle: number = 0;
  private lastScale: number = 1;
  private lastRotation: number = 0;

  private listeners: Record<string, Function[]> = {};
  private locale: PlayerLocale = {
    loading: '加载中...',
    error: '图片加载失败',
  };

  constructor(container: HTMLElement, options: PlayerOptions) {
    this.container = container;
    this.options = options;
    this.images = Array.isArray(options.images) ? options.images : [options.images];
    this.currentIndex = options.initialIndex || 0;
    this.width = options.width || 800;
    this.height = options.height || 600;
    if (options.locale) {
      this.locale = { ...this.locale, ...options.locale };
    }
    if (options.animation) {
      this.animation = options.animation;
    }

    // 创建 loading/error div
    this.loadingDiv = document.createElement('div');
    this.loadingDiv.className = 'cpp-loading';
    this.loadingDiv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;align-items:center;justify-content:center;background:rgba(255,255,255,0.7);z-index:10;text-align:center;';
    this.container.style.position = 'relative';
    this.container.appendChild(this.loadingDiv);
    this.errorDiv = document.createElement('div');
    this.errorDiv.className = 'cpp-error';
    this.errorDiv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:none;align-items:center;justify-content:center;background:rgba(255,255,255,0.7);z-index:10;text-align:center;';
    this.container.appendChild(this.errorDiv);

    // 创建 canvas
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
    this.container.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context init failed');
    this.ctx = ctx;

    // 初始化图片元素数组
    this.imgElements = this.images.map(() => null);

  // 加载首张图片
  this.loadImage(this.currentIndex);

  // 绑定交互事件
  this.bindEvents();
  }

  private loadImage(index: number, withAnim = false, direction: 1 | -1 = 1) {
    // 懒加载：只保留当前和相邻图片，释放远端图片
    this.imgElements.forEach((img, i) => {
      if (img && Math.abs(i - index) > 1) {
        this.imgElements[i] = null;
      }
    });
    if (this.imgElements[index]) {
      if (withAnim) {
        if (this.animation === 'fade') {
          this.startFade();
        } else if (this.animation === 'slide') {
          this.startSlide(direction);
        } else {
          this.render();
        }
      } else {
        this.render();
      }
      return;
    }
    this.loading = true;
    this.render();
    const url = this.images[index];
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.imgElements[index] = img;
      this.loading = false;
      this.emit('load', { index, url, success: true });
      if (withAnim) {
        if (this.animation === 'fade') {
          this.startFade();
        } else if (this.animation === 'slide') {
          this.startSlide(direction);
        } else {
          this.render();
        }
      } else {
        this.render();
      }
    };
    img.onerror = (err) => {
      this.imgElements[index] = null;
      this.loading = false;
      this.emit('error', { index, url, error: err });
      this.render();
    };
    img.src = url;
  }

  private render() {
    // 动画
    if (this.animation === 'slide' && this.slideOffset !== 0) {
      // 渲染上一张或下一张
      const prevIdx = (this.currentIndex - 1 + this.images.length) % this.images.length;
      const nextIdx = (this.currentIndex + 1) % this.images.length;
      const prevImg = this.imgElements[prevIdx];
      const nextImg = this.imgElements[nextIdx];
      // 当前图
      this.ctx.save();
      this.ctx.translate(this.slideOffset, 0);
      this.drawImageWithTransform(this.imgElements[this.currentIndex]!);
      this.ctx.restore();
      // 左侧
      if (this.slideOffset > 0 && prevImg) {
        this.ctx.save();
        this.ctx.translate(this.slideOffset - this.width, 0);
        this.drawImageWithTransform(prevImg);
        this.ctx.restore();
      }
      // 右侧
      if (this.slideOffset < 0 && nextImg) {
        this.ctx.save();
        this.ctx.translate(this.slideOffset + this.width, 0);
        this.drawImageWithTransform(nextImg);
        this.ctx.restore();
      }
      return;
    }
    // fade 或无动画
    this.ctx.save();
    this.ctx.globalAlpha = this.fadeAlpha;
    this.drawImageWithTransform(this.imgElements[this.currentIndex]!);
    this.ctx.restore();
    this.clear();
    // DOM loading/error 处理
    if (this.loading) {
      this.showLoading();
      this.hideError();
      return;
    }
    const img = this.imgElements[this.currentIndex];
    if (!img) {
      this.hideLoading();
      this.showError();
      return;
    }
    this.hideLoading();
    this.hideError();
    // 动画
    if (this.animation === 'slide' && this.slideOffset !== 0) {
      // 渲染上一张或下一张
      const prevIdx = (this.currentIndex - 1 + this.images.length) % this.images.length;
      const nextIdx = (this.currentIndex + 1) % this.images.length;
      const prevImg = this.imgElements[prevIdx];
      const nextImg = this.imgElements[nextIdx];
      // 当前图
      this.ctx.save();
      this.ctx.translate(this.slideOffset, 0);
      this.drawImageWithTransform(img);
      this.ctx.restore();
      // 左侧
      if (this.slideOffset > 0 && prevImg) {
        this.ctx.save();
        this.ctx.translate(this.slideOffset - this.width, 0);
        this.drawImageWithTransform(prevImg);
        this.ctx.restore();
      }
      // 右侧
      if (this.slideOffset < 0 && nextImg) {
        this.ctx.save();
        this.ctx.translate(this.slideOffset + this.width, 0);
        this.drawImageWithTransform(nextImg);
        this.ctx.restore();
      }
      return;
    }
    // fade 或无动画
    this.ctx.save();
    this.ctx.globalAlpha = this.fadeAlpha;
    this.drawImageWithTransform(img);
    this.ctx.restore();
  }


  private showLoading() {
    if (!this.loadingDiv) return;
    let node = this.options.loadingNode;
    this.loadingDiv.innerHTML = '';
    if (typeof node === 'function') {
      const el = node();
      if (el instanceof HTMLElement) this.loadingDiv.appendChild(el);
    } else if (node instanceof HTMLElement) {
      this.loadingDiv.appendChild(node);
    } else if (typeof node === 'string') {
      this.loadingDiv.innerHTML = node;
    } else {
      // 默认美观 loading
      this.loadingDiv.innerHTML = `<div style='color:#1976d2;font-size:22px;'><svg width='32' height='32' viewBox='0 0 50 50' style='vertical-align:middle;'><circle cx='25' cy='25' r='20' fill='none' stroke='#1976d2' stroke-width='4' stroke-dasharray='31.4 31.4' stroke-linecap='round'><animateTransform attributeName='transform' type='rotate' from='0 25 25' to='360 25 25' dur='1s' repeatCount='indefinite'/></circle></svg> ${this.locale.loading}</div>`;
    }
    this.loadingDiv.style.display = 'flex';
  }

  private hideLoading() {
    if (this.loadingDiv) this.loadingDiv.style.display = 'none';
  }

  private showError() {
    if (!this.errorDiv) return;
    let node = this.options.errorNode;
    this.errorDiv.innerHTML = '';
    if (typeof node === 'function') {
      const el = node();
      if (el instanceof HTMLElement) this.errorDiv.appendChild(el);
    } else if (node instanceof HTMLElement) {
      this.errorDiv.appendChild(node);
    } else if (typeof node === 'string') {
      this.errorDiv.innerHTML = node;
    } else {
      // 默认美观 error
      this.errorDiv.innerHTML = `<div style='color:#c00;font-size:22px;'><b>${this.locale.error}</b> <span style='font-size:16px;'>😢</span></div>`;
    }
    this.errorDiv.style.display = 'flex';
  }

  private hideError() {
    if (this.errorDiv) this.errorDiv.style.display = 'none';
  }

  private drawImageWithTransform(img: HTMLImageElement) {
    if (!img) return;
    // 计算缩放比例（基础缩放 * 交互缩放）
    const baseScale = Math.min(this.width / img.width, this.height / img.height);
    const scale = baseScale * this.scale;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    this.ctx.translate(this.width / 2 + this.offsetX, this.height / 2 + this.offsetY);
    this.ctx.rotate((this.rotation * Math.PI) / 180);
    this.ctx.drawImage(
      img,
      -drawW / 2,
      -drawH / 2,
      drawW,
      drawH
    );
  }

  private startSlide(direction: 1 | -1) {
    this.slideOffset = direction * this.width;
    if (this.slideTimer) window.clearInterval(this.slideTimer);
    this.slideTimer = window.setInterval(() => {
      this.slideOffset -= direction * this.width / 10;
      if ((direction === 1 && this.slideOffset <= 0) || (direction === -1 && this.slideOffset >= 0)) {
        this.slideOffset = 0;
        if (this.slideTimer) window.clearInterval(this.slideTimer);
        this.slideTimer = null;
      }
      this.render();
    }, 16);
  }

  private startFade() {
    this.fadeAlpha = 0;
    if (this.fadeTimer) {
      window.clearInterval(this.fadeTimer);
    }
    this.fadeTimer = window.setInterval(() => {
      this.fadeAlpha += 0.1;
      if (this.fadeAlpha >= 1) {
        this.fadeAlpha = 1;
        if (this.fadeTimer) window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
      this.render();
    }, 16);
  }

  private clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  next() {
    if (this.images.length <= 1) return;
    this.currentIndex = (this.currentIndex + 1) % this.images.length;
    this.resetTransform();
    this.loadImage(this.currentIndex, true, -1);
    this.emit('change', { index: this.currentIndex, url: this.images[this.currentIndex] });
  }
  prev() {
    if (this.images.length <= 1) return;
    this.currentIndex = (this.currentIndex - 1 + this.images.length) % this.images.length;
    this.resetTransform();
    this.loadImage(this.currentIndex, true, 1);
    this.emit('change', { index: this.currentIndex, url: this.images[this.currentIndex] });
  }

  private resetTransform() {
    this.scale = 1;
    this.rotation = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }
  zoom(factor: number) {
    this.scale *= factor;
    this.scale = Math.max(0.1, Math.min(this.scale, 10));
    this.render();
    this.emit('zoom', { zoom: this.scale });
  }
  rotate(deg: number) {
    this.rotation = (this.rotation + deg) % 360;
    this.render();
    this.emit('rotate', { deg: this.rotation });
  }
  // 事件注册与触发
  on(event: string, cb: Function) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
  }
  off(event: string, cb: Function) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter(fn => fn !== cb);
  }
  private emit(event: string, payload: any) {
    (this.listeners[event] || []).forEach(fn => fn(payload));
  }

  /**
   * 动态调整 canvas 尺寸并自动重绘
   * @param width 新宽度
   * @param height 新高度
   */
  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
    this.render();
  }

  /**
   * 动态设置图片列表并重置到首张
   * @param images 新图片列表（string 或 string[]）
   */
  setImages(images: string | string[]) {
    this.images = Array.isArray(images) ? images : [images];
    this.imgElements = this.images.map(() => null);
    this.currentIndex = 0;
    this.resetTransform();
    this.loadImage(0);
    this.emit('change', { index: 0, url: this.images[0] });
  }

  destroy() {
  this.container.removeChild(this.canvas);
  if (this.loadingDiv) this.container.removeChild(this.loadingDiv);
  if (this.errorDiv) this.container.removeChild(this.errorDiv);
  this.unbindEvents();
  // 彻底释放图片资源
  this.imgElements = [];
  }

  // 事件绑定
  private bindEvents() {
    // 鼠标事件
    this.canvas.addEventListener('mousedown', this.onPointerDown);
    window.addEventListener('mousemove', this.onPointerMove);
    window.addEventListener('mouseup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    // 触摸事件
    this.canvas.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.onTouchEnd);
  }
  private unbindEvents() {
    this.canvas.removeEventListener('mousedown', this.onPointerDown);
    window.removeEventListener('mousemove', this.onPointerMove);
    window.removeEventListener('mouseup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('touchstart', this.onTouchStart);
    this.canvas.removeEventListener('touchmove', this.onTouchMove);
    this.canvas.removeEventListener('touchend', this.onTouchEnd);
  }

  // 鼠标事件
  private onPointerDown = (e: MouseEvent) => {
    e.preventDefault();
    this.isPointerDown = true;
    this.dragging = true;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.isShift = e.shiftKey;
  };
  private onPointerMove = (e: MouseEvent) => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (this.isShift) {
      // 旋转
      this.rotation += dx * 0.5;
    } else {
      // 拖拽
      this.offsetX += dx;
      this.offsetY += dy;
    }
    this.render();
  };
  private onPointerUp = (_e: MouseEvent) => {
    this.dragging = false;
    this.isPointerDown = false;
  };
  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 1.1 : 0.9;
    this.zoom(delta);
  };
  private onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Shift') this.isShift = true;
  };
  private onKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Shift') this.isShift = false;
  };

  // 触摸事件
  private onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1) {
      this.dragging = true;
      this.lastX = e.touches[0].clientX;
      this.lastY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      this.dragging = false;
      const [t1, t2] = e.touches;
      this.touchStartDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      this.touchStartAngle = Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX);
      this.lastScale = this.scale;
      this.lastRotation = this.rotation;
    }
  };
  private onTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 1 && this.dragging) {
      const dx = e.touches[0].clientX - this.lastX;
      const dy = e.touches[0].clientY - this.lastY;
      this.lastX = e.touches[0].clientX;
      this.lastY = e.touches[0].clientY;
      this.offsetX += dx;
      this.offsetY += dy;
      this.render();
    } else if (e.touches.length === 2) {
      const [t1, t2] = e.touches;
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const angle = Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX);
      // 缩放
      this.scale = this.lastScale * (dist / this.touchStartDist);
      this.scale = Math.max(0.1, Math.min(this.scale, 10));
      // 旋转
      const deltaAngle = angle - this.touchStartAngle;
      this.rotation = this.lastRotation + (deltaAngle * 180) / Math.PI;
      this.render();
    }
    e.preventDefault();
  };
  private onTouchEnd = (_e: TouchEvent) => {
    this.dragging = false;
  };
}
