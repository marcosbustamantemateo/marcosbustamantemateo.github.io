import path from "node:path";
import { createServer, defineConfig, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";

const root = import.meta.dirname;
const alias = { "@": path.resolve(root, "src") };

/**
 * El panel sí necesita estilos en línea (Radix) y Firebase Auth,
 * por eso tiene una política distinta a la de la web pública (src/site/head.tsx).
 */
const ADMIN_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: https:",
  "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
  "form-action 'self'",
  "base-uri 'none'",
].join("; ");

/** Genera el HTML de las páginas públicas con React, tanto en desarrollo como en el build. */
function prerender(): Plugin {
  let server: ViteDevServer | undefined;
  let dev = false;

  return {
    name: "prerender",
    configureServer(devServer) {
      server = devServer;
      dev = true;
      devServer.watcher.on("change", (file) => {
        if (/src\/(site|data)\/.*\.(tsx?|json)$/.test(file)) devServer.ws.send({ type: "full-reload" });
      });
    },
    async buildStart() {
      if (server) return;
      server = await createServer({
        configFile: false,
        root,
        resolve: { alias },
        appType: "custom",
        server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        logLevel: "error",
      });
    },
    transformIndexHtml: {
      order: "pre",
      async handler(html) {
        if (html.includes("<!--admin-csp-->")) {
          return html.replace(
            "<!--admin-csp-->",
            dev ? "" : `<meta http-equiv="Content-Security-Policy" content="${ADMIN_CSP}" />`,
          );
        }
        const id = html.match(/<!--body:([\w:]+)-->/)?.[1];
        if (!id || !server) return html;
        const { render } = await server.ssrLoadModule("/src/site/render.tsx");
        const page = render(id, dev);
        return html.replace(`<!--head:${id}-->`, () => page.head).replace(`<!--body:${id}-->`, () => page.body);
      },
    },
    async closeBundle() {
      if (!dev) await server?.close();
    },
  };
}

export default defineConfig({
  plugins: [react(), prerender()],
  resolve: { alias },
  server: { port: 8080 },
  build: {
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: ["index.html", "en/index.html", "privacidad/index.html", "en/privacy/index.html", "404.html", "admin/index.html"],
    },
  },
});
