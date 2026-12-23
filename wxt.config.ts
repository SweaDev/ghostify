import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import sharp from 'sharp';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'wxt';

const newtab = process.env.GHOSTIFY_FLAVOR === 'newtab';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  modules: ['@wxt-dev/module-react', '@wxt-dev/auto-icons'],
  manifestVersion: 3,
  outDirTemplate: `{{browser}}-mv{{manifestVersion}}${newtab ? '-newtab' : ''}`,
  autoIcons: { baseIconPath: 'assets/icon.png' },
  vite: () => ({
    plugins: [tailwindcss()],
    // feedgrab without its AI SDK model runner: Ghostify passes feedgrab only proxy backends (the
    // background runs models through `feedgrab/llm`), so content scripts carry no AI SDK.
    resolve: { conditions: ['feedgrab-proxy-only', ...defaultClientConditions] },
    // The model worker imports ONNX Runtime's module glue at runtime.
    worker: { format: 'es' },
  }),
  manifest: ({ browser }) => ({
    name: newtab ? 'Ghostify (New Tab)' : 'Ghostify',
    // `offscreen` hosts the in-browser model worker on Chrome (Firefox uses an iframe instead).
    permissions: [
      'storage',
      // Chrome clears an extension's data when the disk is nearly full unless it has this.
      'unlimitedStorage',
      'alarms',
      'scripting',
      'activeTab',
      // The Copy link step writes the clipboard from the background.
      'clipboardWrite',
      ...(browser === 'firefox' ? [] : ['offscreen']),
    ],
    optional_host_permissions: ['*://*/*'],
    // The Grab panel docks in pages as an iframe of grab.html; Chrome gives it a per-session URL.
    web_accessible_resources: [
      {
        resources: ['grab.html'],
        matches: ['*://*/*'],
        ...(browser !== 'firefox' && { use_dynamic_url: true }),
      },
    ],
    action: { default_title: 'Ghostify' },
    // No remote code; wasm is allowed for the in-browser models (ONNX Runtime Web).
    content_security_policy: {
      // Ghostify's pages show content from sites, which must not post a form anywhere. No `base-uri`:
      // it would also block the <base> that `parseDocument` gives a fetched page's document.
      extension_pages:
        "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'; form-action 'none';",
    },
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: newtab ? 'ghostify-newtab@sweadev.github.io' : 'ghostify@sweadev.github.io',
          strict_min_version: '128.0',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
  zip: {
    name: newtab ? 'ghostify-newtab' : 'ghostify',
  },
  hooks: {
    // Runs after auto-icons: the toolbar sizes get their own art, tuned to read at 16 and 32 px.
    'build:done': async (wxt) => {
      for (const size of [16, 32]) {
        const icon = sharp(resolve(wxt.config.root, `assets/icon-${size}.png`));
        if (wxt.config.mode === 'development') icon.grayscale();
        await icon.toFile(resolve(wxt.config.outDir, `icons/${size}.png`));
      }
    },
    'entrypoints:resolved': (_wxt, entrypoints) => {
      if (newtab) return;
      const i = entrypoints.findIndex((e) => e.name === 'newtab');
      if (i !== -1) entrypoints.splice(i, 1);
    },
  },
});
