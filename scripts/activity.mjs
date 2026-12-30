import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, open, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { XMLParser, XMLValidator } from 'fast-xml-parser';

const feedUrl = 'https://letterboxd.com/chrisjobando/rss/';
const maxFeedBytes = 512 * 1024;
const maxImageBytes = 5 * 1024 * 1024;
const coverPath = /^\/covers\/[a-f0-9]{64}\.(png|jpg|webp)$/;
const titleValid = (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 300;

function decodeXml(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (original, entity) => {
    if (entity[0] !== '#') return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[entity.toLowerCase()] ?? original;
    const number = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    return number > 0 && number <= 0x10ffff && !(number >= 0xd800 && number <= 0xdfff)
      ? String.fromCodePoint(number) : original;
  });
}

function dateValid(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function publicationTime(value) {
  if (typeof value !== 'string') return null;
  const match = /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), (\d{2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}) (\d{2}):(\d{2}):(\d{2}) (GMT|[+-]\d{4})$/.exec(value.trim());
  if (!match) return null;
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(match[2]) + 1;
  const date = `${match[3]}-${String(month).padStart(2, '0')}-${match[1]}`;
  if (!dateValid(date) || Number(match[4]) > 23 || Number(match[5]) > 59 || Number(match[6]) > 59 ||
      (match[7] !== 'GMT' && (Number(match[7].slice(1, 3)) > 23 || Number(match[7].slice(3)) > 59))) return null;
  const result = Date.parse(value);
  return Number.isFinite(result) ? result : null;
}

function posterUrl(description) {
  if (typeof description !== 'string') return null;
  const image = /<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(description);
  if (!image) return null;
  try {
    const url = new URL(decodeXml(image[1] ?? image[2]));
    return url.protocol === 'https:' && url.hostname === 'a.ltrbxd.com' &&
      !url.port && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function parseFeed(xml) {
  if (typeof xml !== 'string' || /<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new Error('Invalid Letterboxd feed.');
  }
  const document = new XMLParser({ processEntities: false, parseTagValue: false }).parse(xml);
  const channel = document?.rss?.channel;
  if (!channel || typeof channel !== 'object') throw new Error('Invalid Letterboxd feed.');
  const items = channel.item === undefined ? [] : Array.isArray(channel.item) ? channel.item : [channel.item];
  const entries = [];
  for (const item of items) {
    if (!item || typeof item !== 'object' || item['letterboxd:watchedDate'] === undefined) continue;
    const rawTitle = item['letterboxd:filmTitle'];
    const watchedAt = item['letterboxd:watchedDate'];
    const rawLink = item.link;
    if (!titleValid(rawTitle) || !dateValid(watchedAt) || typeof rawLink !== 'string') {
      throw new Error('Invalid Letterboxd diary entry.');
    }
    let url;
    try { url = new URL(rawLink); } catch { throw new Error('Invalid Letterboxd diary link.'); }
    if (url.protocol !== 'https:' || url.hostname !== 'letterboxd.com' ||
        url.port || url.username || url.password) throw new Error('Invalid Letterboxd diary link.');
    entries.push({
      title: decodeXml(rawTitle).trim(),
      watchedAt,
      url: url.href,
      publishedAt: publicationTime(item.pubDate),
      posterUrl: posterUrl(item.description)
    });
  }
  entries.sort((a, b) => b.watchedAt.localeCompare(a.watchedAt) || (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
  if (entries.length > 1 && entries[0].watchedAt === entries[1].watchedAt &&
      (entries[0].publishedAt === null || entries[1].publishedAt === null ||
       entries[0].publishedAt === entries[1].publishedAt)) throw new Error('Newest Letterboxd entry is ambiguous.');
  return entries;
}

export function readBook(configDir) {
  const database = new DatabaseSync(join(configDir, 'kavita.db'), { readOnly: true });
  try {
    const accounts = database.prepare(`
      SELECT COUNT(DISTINCT progress.AppUserId) AS count FROM AppUserProgresses progress
      JOIN Library library ON library.Id = progress.LibraryId
      WHERE library.Name = 'Books' COLLATE NOCASE AND progress.PagesRead > 0
    `).get();
    if (!accounts || typeof accounts.count !== 'number' || accounts.count > 1) {
      throw new Error('Cannot identify a single Books account.');
    }
    const row = database.prepare(`
      SELECT series.Name AS title, image.FileName AS coverFile FROM AppUserProgresses progress
      JOIN Series series ON series.Id = progress.SeriesId
      JOIN Library library ON library.Id = progress.LibraryId
      LEFT JOIN ImageFile image ON image.Id = series.CoverImageFileId
      WHERE library.Name = 'Books' COLLATE NOCASE AND progress.PagesRead > 0
      GROUP BY series.Id, progress.AppUserId
      HAVING series.Pages > 0 AND SUM(progress.PagesRead) < series.Pages
      ORDER BY MAX(progress.LastModifiedUtc) DESC LIMIT 1
    `).get();
    if (!row) return null;
    if (!titleValid(row.title)) throw new Error('Current book title is invalid.');
    return {
      title: row.title.trim(),
      coverFile: typeof row.coverFile === 'string' && /^[a-zA-Z0-9_-]+\.(png|jpe?g|webp)$/i.test(row.coverFile)
        ? join(configDir, 'covers', row.coverFile) : null
    };
  } finally {
    database.close();
  }
}

async function boundedResponse(url, limit) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
  if (!response.ok || !response.body) throw new Error(`Activity source returned HTTP ${response.status}.`);
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) throw new Error('Activity source response is too large.');
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  } finally {
    await reader.cancel();
  }
}

function imageExtension(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return 'jpg';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  throw new Error('Unsupported cover image.');
}

async function saveCover(directory, bytes) {
  if (!bytes.length || bytes.length > maxImageBytes) throw new Error('Invalid cover image size.');
  const extension = imageExtension(bytes);
  const name = `${createHash('sha256').update(bytes).digest('hex')}.${extension}`;
  const destination = join(directory, 'covers', name);
  try {
    if ((await readFile(destination)).equals(bytes)) return `/covers/${name}`;
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }
  const temporary = `${destination}.${randomUUID()}.tmp`;
  await writeFile(temporary, bytes, { flag: 'wx' });
  try { await rename(temporary, destination); }
  catch (error) { await unlink(temporary); throw error; }
  return `/covers/${name}`;
}

async function readLocalCover(configDir, file) {
  const directory = await realpath(join(configDir, 'covers'));
  const resolved = await realpath(file);
  const local = relative(directory, resolved);
  if (!local || local.startsWith('..') || isAbsolute(local)) throw new Error('Book cover is outside the covers directory.');
  const handle = await open(resolved, 'r');
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maxImageBytes) throw new Error('Invalid book cover size.');
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}

async function readJson(path, fallback) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) {
    if (error?.code === 'ENOENT') return fallback;
    throw error;
  }
}

async function writeJson(path, value) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(value), { flag: 'wx' });
  try { await rename(temporary, path); }
  catch (error) { await unlink(temporary); throw error; }
}

function validEntry(value) {
  return value === null || (value && titleValid(value.title) &&
    (value.coverUrl === null || (typeof value.coverUrl === 'string' && coverPath.test(value.coverUrl))));
}

export async function syncActivity({ dataDir, kavitaDir, seedFile, fetchBytes = boundedResponse }) {
  await mkdir(join(dataDir, 'covers'), { recursive: true });
  const statePath = join(dataDir, 'state.json');
  const state = await readJson(statePath, { book: null, movie: null, movieMeta: null });
  if (!state || !validEntry(state.book) || !validEntry(state.movie) ||
      !(state.movieMeta === null || (typeof state.movieMeta === 'object' &&
        dateValid(state.movieMeta.watchedAt) && typeof state.movieMeta.url === 'string'))) {
    throw new Error('The saved activity state is invalid.');
  }
  const previousCovers = [state.book?.coverUrl, state.movie?.coverUrl].filter(Boolean);
  if (!state.movie && seedFile) {
    const seed = await readJson(seedFile, null);
    if (!seed || !titleValid(seed.title) || typeof seed.coverFile !== 'string') throw new Error('Invalid movie seed.');
    state.movie = { title: seed.title.trim(), coverUrl: await saveCover(dataDir, await readFile(seed.coverFile)) };
  }
  let bookStale = false;
  let movieStale = false;
  try {
    const book = readBook(kavitaDir);
    if (!book) state.book = null;
    else {
      let cover = state.book?.title === book.title ? state.book.coverUrl : null;
      if (book.coverFile) {
        try { cover = await saveCover(dataDir, await readLocalCover(kavitaDir, book.coverFile)); }
        catch (error) { console.error('[activity] Book cover:', error.message); }
      }
      state.book = { title: book.title, coverUrl: cover };
    }
  } catch (error) {
    bookStale = true;
    console.error('[activity] Book source:', error.message);
  }
  try {
    const entries = parseFeed((await fetchBytes(feedUrl, maxFeedBytes)).toString('utf8'));
    const candidate = entries[0];
    if (candidate) {
      const previous = state.movieMeta;
      if (!previous || candidate.watchedAt > previous.watchedAt || candidate.url === previous.url) {
        let cover = state.movie?.title === candidate.title ? state.movie.coverUrl : null;
        if (candidate.posterUrl && (!cover || previous?.url !== candidate.url)) {
          try { cover = await saveCover(dataDir, await fetchBytes(candidate.posterUrl, maxImageBytes)); }
          catch (error) { console.error('[activity] Movie cover:', error.message); }
        }
        state.movie = { title: candidate.title, coverUrl: cover };
        state.movieMeta = { watchedAt: candidate.watchedAt, url: candidate.url };
      } else if (candidate.watchedAt === previous.watchedAt) {
        const older = entries.find((entry) => entry.url === previous.url);
        if (older?.publishedAt !== null && older?.publishedAt !== undefined &&
            candidate.publishedAt !== null && candidate.publishedAt > older.publishedAt) {
          let cover = null;
          if (candidate.posterUrl) {
            try { cover = await saveCover(dataDir, await fetchBytes(candidate.posterUrl, maxImageBytes)); }
            catch (error) { console.error('[activity] Movie cover:', error.message); }
          }
          state.movie = { title: candidate.title, coverUrl: cover };
          state.movieMeta = { watchedAt: candidate.watchedAt, url: candidate.url };
        } else movieStale = true;
      } else movieStale = true;
    }
  } catch (error) {
    movieStale = true;
    console.error('[activity] Movie source:', error.message);
  }
  await writeJson(statePath, state);
  await writeJson(join(dataDir, 'activity.json'), {
    version: 1, book: state.book, movie: state.movie, bookStale, movieStale
  });
  const currentCovers = new Set([state.book?.coverUrl, state.movie?.coverUrl]);
  for (const oldCover of new Set(previousCovers)) {
    if (!currentCovers.has(oldCover)) {
      try { await unlink(join(dataDir, oldCover.slice(1))); }
      catch (error) {
        if (error?.code !== 'ENOENT') console.error('[activity] Old cover cleanup:', error.message);
      }
    }
  }
}

export function activityServer(dataDir) {
  return createServer(async (request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const origin = request.headers.origin;
    if (request.method !== 'GET' || (origin && origin !== 'https://chrisobando.dev')) {
      response.writeHead(403, { 'Cache-Control': 'no-store' }).end();
      return;
    }
    if (path !== '/activity.json' && !coverPath.test(path)) {
      response.writeHead(404, { 'Cache-Control': 'no-store' }).end();
      return;
    }
    try {
      if (path !== '/activity.json') {
        const snapshot = await readJson(join(dataDir, 'activity.json'), null);
        if (!snapshot || (snapshot.book?.coverUrl !== path && snapshot.movie?.coverUrl !== path)) {
          response.writeHead(404, { 'Cache-Control': 'no-store' }).end();
          return;
        }
      }
      const bytes = await readFile(join(dataDir, path.slice(1)));
      const type = path === '/activity.json' ? 'application/json; charset=utf-8'
        : path.endsWith('.png') ? 'image/png' : path.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
      response.writeHead(200, {
        'Content-Type': type,
        'Access-Control-Allow-Origin': 'https://chrisobando.dev',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      }).end(bytes);
    } catch (error) {
      if (error?.code !== 'ENOENT') console.error('[activity] Public snapshot:', error.message);
      response.writeHead(404, { 'Cache-Control': 'no-store' }).end();
    }
  });
}

async function main() {
  const { ACTIVITY_DATA_DIR: dataDir, KAVITA_CONFIG_DIR: kavitaDir, ACTIVITY_SEED_FILE: seedFile } = process.env;
  if (!dataDir || !kavitaDir) throw new Error('ACTIVITY_DATA_DIR and KAVITA_CONFIG_DIR are required.');
  const server = activityServer(dataDir);
  let timer;
  let stopping = false;
  async function update() {
    try { await syncActivity({ dataDir, kavitaDir, seedFile }); }
    catch (error) { console.error('[activity] Snapshot update:', error.message); }
    if (!stopping) timer = setTimeout(update, 10 * 60 * 1000);
  }
  server.once('error', (error) => { console.error('[activity] Server:', error.message); process.exitCode = 1; });
  server.listen(42185, '127.0.0.1', () => {
    console.log('[activity] Read-only server listening on loopback.');
    void update();
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
    stopping = true;
    clearTimeout(timer);
    server.close();
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error('[activity]', error.message); process.exitCode = 1; });
}
