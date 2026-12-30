interface AssetsFetcher {
  fetch(input: Request | string | URL, init?: RequestInit): Promise<Response>;
}

export interface Env {
  ASSETS: AssetsFetcher;
  // Public client-side configuration only (never expose private secrets such as service_role keys here)
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_BRAND_SUPPORT_EMAIL?: string;
  VITE_BRAND_EMPLOYER_EMAIL?: string;
}

interface PublicRuntimeEnv {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_BRAND_SUPPORT_EMAIL?: string;
  VITE_BRAND_EMPLOYER_EMAIL?: string;
}

function getPublicRuntimeEnv(env: Env): PublicRuntimeEnv {
  const config: PublicRuntimeEnv = {};

  if (env.VITE_SUPABASE_URL?.trim()) {
    config.VITE_SUPABASE_URL = env.VITE_SUPABASE_URL.trim();
  }
  if (env.VITE_SUPABASE_ANON_KEY?.trim()) {
    config.VITE_SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY.trim();
  }
  if (env.VITE_BRAND_SUPPORT_EMAIL?.trim()) {
    config.VITE_BRAND_SUPPORT_EMAIL = env.VITE_BRAND_SUPPORT_EMAIL.trim();
  }
  if (env.VITE_BRAND_EMPLOYER_EMAIL?.trim()) {
    config.VITE_BRAND_EMPLOYER_EMAIL = env.VITE_BRAND_EMPLOYER_EMAIL.trim();
  }

  return config;
}

function serializeForScriptTag(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/health') {
      return jsonResponse({ ok: true });
    }

    if (pathname === '/api/config') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return jsonResponse({ error: 'Method not allowed' }, 405);
      }
      return jsonResponse(getPublicRuntimeEnv(env));
    }

    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Not found' }, 404);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('Content-Type') || '';

    if (!contentType.includes('text/html')) {
      return assetResponse;
    }

    const publicEnv = getPublicRuntimeEnv(env);
    if (Object.keys(publicEnv).length === 0) {
      return assetResponse;
    }

    const html = await assetResponse.text();
    const scriptTag = `<script>window.__JOBCONNECT_ENV__=${serializeForScriptTag(publicEnv)};</script>`;
    const injectedHtml = html.includes('</head>')
      ? html.replace('</head>', `${scriptTag}</head>`)
      : `${scriptTag}${html}`;

    const headers = new Headers(assetResponse.headers);
    headers.delete('Content-Length');
    headers.set('Cache-Control', 'no-cache');

    return new Response(injectedHtml, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};
