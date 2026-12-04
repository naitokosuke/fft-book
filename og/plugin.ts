import { AsyncLocalStorage } from "node:async_hooks";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import type { Plugin } from "vite";
import { renderCard } from "./card.ts";

// Void's static build writes prerendered routes as HTML text, so the PNG is rendered here and
// emitted as a client asset: the deploy stays fully static, with no browser at runtime.
// void/image renders through a Browser Run binding; Miniflare provides it with local Chromium,
// the same browser Void uses in dev and prerendering.
const BROWSER_WORKER = `export default {
  async fetch(request, env) {
    const { action, options } = await request.json();
    return env.BROWSER.quickAction(action, options);
  },
};`;

async function render(): Promise<Uint8Array> {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: BROWSER_WORKER,
      compatibilityDate: "2026-03-24",
      browserRendering: { binding: "BROWSER" },
    }),
  );
  try {
    const BROWSER = {
      quickAction: (action: string, options: unknown) =>
        mf.dispatchFetch("http://og.localhost/", {
          method: "POST",
          body: JSON.stringify({ action, options }),
        }),
    };
    // void/image reads its bindings from Void's per-request env store, shared through this global key.
    const key = Symbol.for("void.envContext.v1");
    const store = ((globalThis as Record<symbol, unknown>)[key] ??=
      new AsyncLocalStorage()) as AsyncLocalStorage<object>;
    return await store.run({ BROWSER }, renderCard);
  } finally {
    await mf.dispose();
  }
}

/** Emits `og.png`, the 1200 × 630 social card, into the client build. */
export function ogImage(): Plugin {
  return {
    name: "fft-book:og-image",
    apply: "build",
    async generateBundle() {
      if (this.environment.name !== "client") return;
      this.emitFile({ type: "asset", fileName: "og.png", source: await render() });
    },
  };
}
