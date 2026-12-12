import { readFile, writeFile, rename } from 'node:fs/promises';

const forum = 'https://akatsukigood.forum.cool';
const backend = 'https://akatski-forum-app.vercel.app/api/v1/post-stats';
const sections = new Set([136, 137, 138, 141]);
const cursorPath = process.argv[2];
const batchSize = 100;

async function forumRows(method, parameters) {
  const query = new URLSearchParams({ method, ...parameters, limit: batchSize, charset: 'utf-8' });
  const response = await fetch(`${forum}/api.php?${query}`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`${method} HTTP ${response.status}`);
  const { response: rows } = await response.json();
  if (!Array.isArray(rows)) throw new Error(`Invalid ${method} result`);
  return rows;
}

async function saveCursor(cursor) {
  await writeFile(`${cursorPath}.tmp`, String(cursor));
  await rename(`${cursorPath}.tmp`, cursorPath);
}

let cursor;
try {
  cursor = Number(await readFile(cursorPath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  // The last post recovered before the reconciliation job was introduced.
  cursor = 61924;
  await saveCursor(cursor);
}
if (!Number.isSafeInteger(cursor) || cursor < 61924) throw new Error('Invalid post cursor');

for (let batch = 0; batch < 10; batch++) {
  const rows = await forumRows('post.get', {
    post_id: `>${cursor}`, fields: 'id,topic_id,number', sort_by: 'id', sort_dir: 'asc'
  });
  if (rows.length === 0) break;
  const topics = [...new Set(rows.map(row => Number(row.topic_id)))];
  if (topics.some(id => !Number.isSafeInteger(id) || id < 2)) throw new Error('Invalid topic ID');
  const topicRows = await forumRows('topic.get', { topic_id: topics.join(','), fields: 'id,forum_id' });
  const forums = new Map(topicRows.map(row => [Number(row.id), Number(row.forum_id)]));

  for (const row of rows) {
    const id = Number(row.id), topic = Number(row.topic_id), section = forums.get(topic);
    if (!Number.isSafeInteger(id) || id <= cursor || !Number.isSafeInteger(section) || section < 1) {
      throw new Error(`Cannot verify post ${id} in topic ${topic}`);
    }
    if (sections.has(section)) {
      const response = await fetch(backend, {
        method: 'POST', body: new URLSearchParams({ action: 'post', topic, post: id }),
        signal: AbortSignal.timeout(25000)
      });
      if (response.status !== 200 && response.status !== 204) throw new Error(`Post ${id} HTTP ${response.status}`);
      await response.body?.cancel();
    }
    cursor = id;
    await saveCursor(cursor);
  }
}
console.log(`Forum posts checked through ${cursor}`);
