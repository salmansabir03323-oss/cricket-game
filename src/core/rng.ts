export class RNG {
  private seed: number;
  constructor(seed: number) { this.seed = seed >>> 0; }
  next(): number {
    // LCG
    this.seed = (1664525 * this.seed + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }
  int(min: number, max: number): number { return Math.floor(this.next() * (max - min + 1)) + min; }
  pick<T>(arr: T[]): T { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p: number): boolean { return this.next() < p; }
}
export function createRng(seed?: number): RNG {
  return new RNG(seed ?? Math.floor(Math.random() * 2 ** 31));
}
