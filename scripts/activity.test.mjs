import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, rmdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { activityServer, parseFeed, readBook, syncActivity } from './activity.mjs';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
const emptyFeed = '<rss><channel><title>Test</title></channel></rss>';
const filmFeed = (title, date, poster = 'https://a.ltrbxd.com/image.png') =>
  `<rss><channel><item><letterboxd:filmTitle>${title}</letterboxd:filmTitle><letterboxd:watchedDate>${date}</letterboxd:watchedDate><link>https://letterboxd.com/example/${date}/</link><description><![CDATA[<img src="${poster}">]]></description></item></channel></rss>`;

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'site-activity-'));
  const kavita = join(root, 'kavita');
  const data = join(root, 'data');
  await mkdir(join(kavita, 'covers'), { recursive: true });
  const db = new DatabaseSync(join(kavita, 'kavita.db'));
  db.exec(`
    CREATE TABLE AppUserProgresses (AppUserId INTEGER, LibraryId INTEGER, SeriesId INTEGER, PagesRead INTEGER, LastModifiedUtc TEXT);
    CREATE TABLE Library (Id INTEGER, Name TEXT);
    CREATE TABLE Series (Id INTEGER, Name TEXT, Pages INTEGER, CoverImageFileId INTEGER);
    CREATE TABLE ImageFile (Id INTEGER, FileName TEXT);
    INSERT INTO Library VALUES (1,'Books'),(2,'Manga');
    INSERT INTO Series VALUES (1,'Example book',100,1),(2,'Example comic',100,2);
    INSERT INTO ImageFile VALUES (1,'book.png'),(2,'comic.png');
    INSERT INTO AppUserProgresses VALUES(1,1,1,10,'2026-01-01'),(1,2,2,10,'2026-02-01');
  `);
  await writeFile(join(kavita, 'covers', 'book.png'), png);
  async function cleanup() {
    db.close();
    for (const dir of [join(data, 'covers'), data, join(kavita, 'covers'), kavita]) {
      try {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
          if (entry.isFile()) await unlink(join(dir, entry.name));
        }
        await rmdir(dir);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    for (const entry of await readdir(root, { withFileTypes: true })) {
      if (entry.isFile()) await unlink(join(root, entry.name));
    }
    await rmdir(root);
  }
  return { root, kavita, data, db, cleanup };
}

test('feed accepts diary entries and rejects malformed or unsafe input', () => {
  assert.deepEqual(parseFeed(emptyFeed), []);
  const [entry] = parseFeed(filmFeed('Film &amp; More', '2026-01-02'));
  assert.equal(entry.title, 'Film & More');
  assert.equal(entry.posterUrl, 'https://a.ltrbxd.com/image.png');
  assert.equal(parseFeed(filmFeed('Film', '2026-01-02', 'https://evil.example/x'))[0].posterUrl, null);
  assert.throws(() => parseFeed('<!DOCTYPE rss [<!ENTITY x "x">]><rss/>'));
  assert.throws(() => parseFeed(filmFeed('Film', '2026-02-31')));
  const ambiguous = '<rss><channel><item><letterboxd:filmTitle>A</letterboxd:filmTitle><letterboxd:watchedDate>2026-01-02</letterboxd:watchedDate><link>https://letterboxd.com/example/a/</link></item><item><letterboxd:filmTitle>B</letterboxd:filmTitle><letterboxd:watchedDate>2026-01-02</letterboxd:watchedDate><link>https://letterboxd.com/example/b/</link></item></channel></rss>';
  assert.throws(() => parseFeed(ambiguous), /ambiguous/);
});

test('sync retains the previous movie through failures and replaces it on a later diary entry', async () => {
  const f = await fixture();
  try {
    assert.equal(readBook(f.kavita).title, 'Example book');
    let response = Buffer.from(filmFeed('First', '2026-01-01'));
    const fetchBytes = async (url) => url.includes('/rss/') ? response : Buffer.concat([png, Buffer.from('movie')]);
    await syncActivity({ dataDir: f.data, kavitaDir: f.kavita, fetchBytes });
    const server = activityServer(f.data);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
      const base = `http://127.0.0.1:${server.address().port}`;
      const get = async () => (await fetch(`${base}/activity.json`)).json();
      const first = await get();
      assert.equal(first.book.title, 'Example book');
      assert.equal(first.movie.title, 'First');
      assert.equal((await fetch(`${base}${first.book.coverUrl}`)).status, 200);
      assert.equal((await fetch(`${base}/state.json`)).status, 404);
      assert.equal((await fetch(`${base}/activity.json`, { method: 'POST' })).status, 403);
      assert.equal((await fetch(`${base}/activity.json`, { headers: { Origin: 'https://example.com' } })).status, 403);
      assert.equal((await fetch(`${base}/activity.json`, { headers: { Origin: 'https://chrisobando.dev' } })).headers.get('access-control-allow-origin'), 'https://chrisobando.dev');

      response = Buffer.from(emptyFeed);
      await syncActivity({ dataDir: f.data, kavitaDir: f.kavita, fetchBytes });
      assert.equal((await get()).movie.title, 'First');
      await syncActivity({ dataDir: f.data, kavitaDir: join(f.root, 'missing'), fetchBytes: async () => { throw new Error('offline'); } });
      const stale = await get();
      assert.equal(stale.movie.title, 'First');
      assert.equal(stale.book.title, 'Example book');
      assert.equal(stale.movieStale, true);
      assert.equal(stale.bookStale, true);
      response = Buffer.from(filmFeed('Second', '2026-01-02', 'https://evil.example/x'));
      await syncActivity({ dataDir: f.data, kavitaDir: f.kavita, fetchBytes });
      const second = await get();
      assert.equal(second.movie.title, 'Second');
      assert.equal(second.movie.coverUrl, null);
      assert.equal(second.bookStale, false);
      assert.equal((await fetch(`${base}${first.movie.coverUrl}`)).status, 404);
    } finally {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  } finally { await f.cleanup(); }
});

test('a confirmed initial movie survives an empty feed and an offline source', async () => {
  const f = await fixture();
  try {
    const coverFile = join(f.root, 'seed.png');
    const seedFile = join(f.root, 'seed.json');
    await writeFile(coverFile, png);
    await writeFile(seedFile, JSON.stringify({ title: 'Confirmed film', coverFile }));
    await syncActivity({ dataDir: f.data, kavitaDir: f.kavita, seedFile, fetchBytes: async () => Buffer.from(emptyFeed) });
    await syncActivity({ dataDir: f.data, kavitaDir: f.kavita, seedFile, fetchBytes: async () => { throw new Error('offline'); } });
    const server = activityServer(f.data);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    try {
      const base = `http://127.0.0.1:${server.address().port}`;
      const snapshot = await (await fetch(`${base}/activity.json`)).json();
      assert.equal(snapshot.movie.title, 'Confirmed film');
      assert.equal(snapshot.movieStale, true);
      assert.equal((await fetch(`${base}${snapshot.movie.coverUrl}`)).status, 200);
      assert.equal((await fetch(`${base}/seed.json`)).status, 404);
    } finally { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
  } finally { await f.cleanup(); }
});

test('book selection excludes other libraries and refuses ambiguous accounts', async () => {
  const f = await fixture();
  try {
    f.db.exec("UPDATE ImageFile SET FileName='../unsafe.png' WHERE Id=1");
    assert.equal(readBook(f.kavita).coverFile, null);
    f.db.exec("INSERT INTO AppUserProgresses VALUES(2,1,1,10,'2026-03-01')");
    assert.throws(() => readBook(f.kavita), /single Books account/);
  } finally { await f.cleanup(); }
});
