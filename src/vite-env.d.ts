/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module 'page-flip' {
  export interface PageFlipSettings {
    width: number;
    height: number;
    size?: 'fixed' | 'stretch';
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    drawShadow?: boolean;
    flippingTime?: number;
    usePortrait?: boolean;
    startZIndex?: number;
    autoSize?: boolean;
    maxShadowOpacity?: number;
    showCover?: boolean;
    mobileScrollSupport?: boolean;
    startPage?: number;
  }

  export class PageFlip {
    constructor(htmlElement: HTMLElement, setting: Partial<PageFlipSettings>);
    loadFromHTML(items: NodeListOf<HTMLElement> | HTMLElement[]): void;
    flipNext(corner?: 'top' | 'bottom'): void;
    flipPrev(corner?: 'top' | 'bottom'): void;
    turnToPage(pageNum: number): void;
    on(eventName: 'flip' | 'changeOrientation' | 'changeState' | 'init', callback: (e: { data: number }) => void): void;
    destroy(): void;
  }
}
