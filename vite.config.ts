import { defineConfig, loadEnv, ViteDevServer } from 'vite';
import vuePlugin from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const latteReloadPlugin = {
    name: 'latte-reload',
    configureServer(server: ViteDevServer) {
        server.watcher.add(fileURLToPath(new URL('./templates/**/*/*.latte', import.meta.url)));
        server.watcher.on('change', (path: string) => {
            if (path.endsWith('.latte')) {
                server.ws.send({
                    type: 'full-reload',
                });
            }
        });
    }
}

// Font Awesome Pro is an optional dependency (needs a licence token, see .npmrc).
// When it is installed its CSS is bundled, otherwise the alias points at an empty file.
const FONT_AWESOME_PRO_CSS = fileURLToPath(
    new URL('./node_modules/@fortawesome/fontawesome-pro/css/all.min.css', import.meta.url)
);
const FONT_AWESOME_FALLBACK_CSS = fileURLToPath(new URL('./assets/styles/fa.css', import.meta.url));
const PROJECT_ASSETS = {
    app: './assets/scripts/app.ts',
    admin: './assets/scripts/admin.ts',
    stylesheet: './assets/styles/app.css'
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const devPort: string = env.VITE_LOCAL_PORT || '3000';

    return {
        base: './',
        publicDir: false,
        resolve: {
            alias: {
                'fontawesome-pro.css': fs.existsSync(FONT_AWESOME_PRO_CSS) ? FONT_AWESOME_PRO_CSS : FONT_AWESOME_FALLBACK_CSS,
            },
        },
        plugins: [vuePlugin({}), tailwindcss(), latteReloadPlugin],
        build: {
            outDir: './public/assets',
            emptyOutDir: true,
            rolldownOptions: {
                input: PROJECT_ASSETS,
                output: {
                    entryFileNames: `[name].js`,
                    chunkFileNames: `[name].js`,
                    assetFileNames: (assetInfo): string => {
                        const originalName = assetInfo.names?.[0] ?? '';
                        const extType = originalName.split('.').pop()?.toLowerCase() ?? '';

                        if (/\.(png|jpe?g|gif|svg|webp|avif)$/i.test(originalName)) {
                            return `images/[name].[ext]`;
                        }

                        if (/\.(woff2?|eot|ttf|otf)$/i.test(originalName)) {
                            return `fonts/[name].[ext]`;
                        }

                        return extType ? `${extType}/[name].[ext]` : `[name].[ext]`;
                    }
                }
            }
        },
        server: {
            host: '0.0.0.0',
            origin: `${env.DEFAULT_URI}:${devPort}`,
            port: parseInt(env.VITE_SERVER_PORT || '3000'),
            strictPort: true,
            https: {
                key: fs.readFileSync('/etc/nginx/certs/' + (env.LOOM_ENVIRONMENT_NAME ?? 'app') + '.key'),
                cert: fs.readFileSync('/etc/nginx/certs/' + (env.LOOM_ENVIRONMENT_NAME ?? 'app') + '.crt'),
            },
            cors: true,
            watch: {
                usePolling: true,
            },
            hmr: {
                host: `${env.LOOM_ENVIRONMENT_NAME}.app`,
                protocol: 'wss',
                clientPort: parseInt(env.VITE_LOCAL_PORT || '3000')
            }
        }
    }
});