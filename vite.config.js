import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { Readable } from 'node:stream';

/**
 * Dev-only middleware for downloading real binary images/videos into Blob/ZIP
 * when remote CDNs block browser fetch() CORS headers.
 */
function otakuDevProxyPlugin() {
  return {
    name: 'otaku-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/__otaku_proxy', async (req, res) => {
        try {
          const reqUrl = new URL(req.url, 'http://localhost');
          const target = reqUrl.searchParams.get('url');
          if (!target || !/^https?:\/\//i.test(target)) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid target URL' }));
            return;
          }

          const upstream = await fetch(target, {
            signal: AbortSignal.timeout(12000),
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
              Accept: '*/*',
            },
          });

          res.statusCode = upstream.status;
          const contentType = upstream.headers.get('content-type');
          if (contentType) res.setHeader('Content-Type', contentType);
          res.setHeader('Access-Control-Allow-Origin', '*');
          res.setHeader('Cache-Control', 'public, max-age=300');

          if (upstream.body) {
            Readable.fromWeb(upstream.body).pipe(res);
          } else {
            res.end();
          }
        } catch (err) {
          res.statusCode = 502;
          res.end(JSON.stringify({ error: err?.message || 'Proxy fetch failed' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), otakuDevProxyPlugin()],
  server: {
    proxy: {
      '/proxy/pinterest': {
        target: 'https://www.pinterest.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/pinterest/, ''),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'application/rss+xml, application/xml, text/xml',
        },
      },
      '/proxy/bing-images': {
        target: 'https://www.bing.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/bing-images/, ''),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      },
      '/proxy/sakuga': {
        target: 'https://www.sakugabooru.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/sakuga/, ''),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        },
      },
      '/proxy/wallhaven': {
        target: 'https://wallhaven.cc/api/v1',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/wallhaven/, ''),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        },
      },
      '/proxy/safebooru': {
        target: 'https://safebooru.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/safebooru/, ''),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        },
      },
    },
  },
});
