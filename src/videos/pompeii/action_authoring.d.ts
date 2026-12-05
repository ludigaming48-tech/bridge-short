// action_authoring.d.ts — type declarations for the action authoring kit
// (action_authoring.js; L 14:38). The .js is the implementation.
export declare function defineAction(name: string, spec: any, meta?: any): any;
export declare function registerAction(name: string, fn: any, meta?: any): any;
export declare function registerVfx(kind: string, preset: any): any;
export declare function listActions(): any[];
export declare function validateAction(
  name: string,
  opt?: any,
  cfg?: any,
): { ok: boolean; errors: string[]; warnings: string[]; stats: any };
export declare function simulate(name: string, opt?: any, fps?: number): any;
export declare const LIMITS: Record<string, [number, number]>;
export declare const META: Record<string, any>;
