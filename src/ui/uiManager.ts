export type ScreenName = 'menu'|'setup'|'toss'|'match'|'result'|'tournament'|'practice'|'settings'|'howto';

export class UIManager {
  root: HTMLElement;
  screens: Map<ScreenName, HTMLElement> = new Map();
  current: ScreenName = 'menu';

  constructor(root: HTMLElement) {
    this.root = root;
  }

  register(name: ScreenName, el: HTMLElement) {
    el.classList.add('screen');
    el.id = `screen-${name}`;
    this.screens.set(name, el);
    this.root.appendChild(el);
  }

  show(name: ScreenName) {
    this.screens.forEach((el, k) => el.classList.toggle('active', k === name));
    this.current = name;
  }

  get(name: ScreenName) { return this.screens.get(name)!; }
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
export function button(text: string, cls = '', onClick?: () => void): HTMLButtonElement {
  const b = el('button', cls, text);
  if (onClick) b.addEventListener('click', onClick);
  return b;
}
