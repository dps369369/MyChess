import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const CHESS_COM_BASE = 'https://api.chess.com/pub';
const USER_AGENT = 'MyChessAnalytics/1.1 (Personal Chess Analytics Web App)';

const countryCache = new Map<string, { code: string; name: string }>();

interface UpstreamFetchResult<T> {
  ok: boolean;
  status: number;
  data?: T;
}

async function fetchChessComJson<T>(url: string, timeoutMs = 12000): Promise<UpstreamFetchResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, status: res.status };
    }
    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 502 };
  } finally {
    clearTimeout(timer);
  }
}

async function resolveCountry(countryUrl?: string): Promise<{ code: string | null; name: string | null }> {
  if (!countryUrl) {
    return { code: null, name: null };
  }
  const codeMatch = countryUrl.match(/\/country\/([A-Za-z0-9-]+)$/i);
  const fallbackCode = codeMatch ? codeMatch[1].toUpperCase() : null;

  if (fallbackCode && countryCache.has(fallbackCode)) {
    const cached = countryCache.get(fallbackCode)!;
    return { code: cached.code, name: cached.name };
  }

  if (!countryUrl.startsWith(`${CHESS_COM_BASE}/country/`)) {
    return { code: fallbackCode, name: null };
  }

  const res = await fetchChessComJson<{ code?: string; name?: string }>(countryUrl, 4000);
  if (res.ok && res.data) {
    const code = res.data.code || fallbackCode;
    const name = res.data.name || null;
    if (code && name) {
      countryCache.set(code.toUpperCase(), { code: code.toUpperCase(), name });
    }
    return { code, name };
  }

  return { code: fallbackCode, name: null };
}

async function createServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', version: 'V1.1' });
  });

  app.get('/api/chess/player/:username', async (req: Request, res: Response) => {
    const rawUsername = String(req.params.username ?? '').trim();
    if (!/^[a-zA-Z0-9_-]{2,30}$/.test(rawUsername)) {
      res.status(400).json({
        code: 'INVALID_USERNAME',
        error: 'Username must be 2 to 30 characters using letters, numbers, underscores, or hyphens.',
      });
      return;
    }

    const normalized = encodeURIComponent(rawUsername.toLowerCase());
    const profileUrl = `${CHESS_COM_BASE}/player/${normalized}`;
    const statsUrl = `${CHESS_COM_BASE}/player/${normalized}/stats`;
    const archivesUrl = `${CHESS_COM_BASE}/player/${normalized}/games/archives`;

    const [profileRes, statsRes, archivesRes] = await Promise.all([
      fetchChessComJson<Record<string, unknown>>(profileUrl),
      fetchChessComJson<Record<string, unknown>>(statsUrl),
      fetchChessComJson<{ archives?: string[] }>(archivesUrl),
    ]);

    if (!profileRes.ok || !profileRes.data) {
      if (profileRes.status === 404) {
        res.status(404).json({
          code: 'NOT_FOUND',
          error: `Chess.com player "${rawUsername}" was not found. Check the spelling and try again.`,
        });
        return;
      }
      if (profileRes.status === 429) {
        res.status(429).json({
          code: 'RATE_LIMITED',
          error: 'Chess.com API rate limit reached. Please wait a few seconds and try again.',
        });
        return;
      }
      res.status(502).json({
        code: 'UPSTREAM_ERROR',
        error: 'Unable to fetch data from Chess.com right now. Please try again shortly.',
      });
      return;
    }

    if (statsRes.status === 429 || archivesRes.status === 429) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Chess.com API rate limit reached. Please wait a few seconds and try again.',
      });
      return;
    }

    const countryUrl =
      typeof profileRes.data.country === 'string' ? profileRes.data.country : undefined;
    const country = await resolveCountry(countryUrl);

    const archives = Array.isArray(archivesRes.data?.archives) ? archivesRes.data.archives : [];

    res.json({
      profile: profileRes.data,
      stats: statsRes.ok && statsRes.data ? statsRes.data : {},
      archives,
      country,
      fetchedAt: Date.now(),
    });
  });

  // Strict server-side proxy for Chess.com monthly game archives (prevents SSRF via regex allowlist)
  app.get('/api/chess/player/:username/games/:year/:month', async (req: Request, res: Response) => {
    const rawUsername = String(req.params.username ?? '').trim();
    const year = String(req.params.year ?? '').trim();
    const month = String(req.params.month ?? '').trim();

    if (!/^[a-zA-Z0-9_-]{2,30}$/.test(rawUsername)) {
      res.status(400).json({ code: 'INVALID_USERNAME', error: 'Invalid Chess.com username.' });
      return;
    }
    if (!/^(200[7-9]|20[1-9]\d)$/.test(year) || !/^(0[1-9]|1[0-2])$/.test(month)) {
      res.status(400).json({ code: 'INVALID_ARCHIVE', error: 'Invalid archive year or month.' });
      return;
    }

    const normalized = encodeURIComponent(rawUsername.toLowerCase());
    const archiveUrl = `${CHESS_COM_BASE}/player/${normalized}/games/${year}/${month}`;
    const result = await fetchChessComJson<{ games?: unknown[] }>(archiveUrl, 15000);

    if (!result.ok) {
      if (result.status === 404) {
        res.json({ archiveMonth: `${year}/${month}`, games: [] });
        return;
      }
      if (result.status === 429) {
        res.status(429).json({
          code: 'RATE_LIMITED',
          error: 'Chess.com archive API rate limit reached. Retrying shortly.',
        });
        return;
      }
      res.status(502).json({
        code: 'UPSTREAM_ERROR',
        error: `Unable to fetch archive ${year}/${month} from Chess.com.`,
      });
      return;
    }

    res.json({
      archiveMonth: `${year}/${month}`,
      games: Array.isArray(result.data?.games) ? result.data.games : [],
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`My Chess server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start My Chess server:', err);
  process.exit(1);
});
