// Bounce Studio local server: serves the app and lets it search/load YouTube audio via yt-dlp.
// Start: node server.js   (or double-click start.bat), then open http://localhost:5177
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const PORT = 5177, ROOT = __dirname;

function ytdlpPath(){
  const links = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Links', 'yt-dlp.exe');
  if (fs.existsSync(links)) return links;
  const local = path.join(ROOT, 'yt-dlp.exe');
  if (fs.existsSync(local)) return local;
  return 'yt-dlp';
}
const isUrl = s => /^https?:\/\/[^\s]+$/i.test(s || '');
function json(res, code, obj){ if (res.headersSent) return; res.writeHead(code, {'Content-Type': 'application/json'}); res.end(JSON.stringify(obj)); }

function run(args, cb){
  let out = '', err = '', p, done = false; const onDone = (...a) => { if (!done) { done = true; cb(...a); } };
  try { p = spawn(ytdlpPath(), args, {windowsHide: true}); } catch (e) { return onDone(e); }
  p.on('error', e => onDone(e));
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
  p.on('close', code => code === 0 ? onDone(null, out) : onDone(new Error(err.trim().split('\n').pop() || 'yt-dlp failed')));
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/api/status') {
    return run(['--version'], (e, v) => json(res, 200, {ytdlp: !e, version: e ? null : v.trim()}));
  }
  if (u.pathname === '/api/search') {
    const q = (u.searchParams.get('q') || '').slice(0, 200).trim();
    if (!q) return json(res, 400, {error: 'Empty search'});
    return run(['ytsearch12:' + q, '--flat-playlist', '-J', '--no-warnings'], (e, out) => {
      if (e) return json(res, 500, {error: e.code === 'ENOENT' ? 'yt-dlp is not installed' : e.message});
      try {
        const list = (JSON.parse(out).entries || []).filter(x => x && x.id).map(x => ({
          id: x.id, title: x.title, channel: x.channel || x.uploader || '', duration: x.duration || 0,
          url: 'https://www.youtube.com/watch?v=' + x.id, thumb: 'https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg'}));
        json(res, 200, {results: list});
      } catch (err) { json(res, 500, {error: 'Could not read search results'}); }
    });
  }
  if (u.pathname === '/api/audio') {
    const url = u.searchParams.get('url');
    if (!isUrl(url)) return json(res, 400, {error: 'Not a valid link'});
    let p;
    try { p = spawn(ytdlpPath(), ['-f', 'bestaudio[ext=m4a]/bestaudio/best', '--no-playlist', '--no-warnings', '-o', '-', '--', url], {windowsHide: true}); }
    catch (e) { return json(res, 500, {error: e.message}); }
    let started = false, err = '';
    p.on('error', e => { if (!started) json(res, 500, {error: e.code === 'ENOENT' ? 'yt-dlp is not installed' : e.message}); });
    p.stderr.on('data', d => err += d);
    p.stdout.on('data', d => { if (!started) { started = true; res.writeHead(200, {'Content-Type': 'application/octet-stream'}); } res.write(d); });
    p.on('close', code => { if (started) res.end(); else if (!res.headersSent) json(res, 500, {error: err.trim().split('\n').pop() || 'Could not load that link'}); });
    req.on('close', () => { if (!res.writableEnded) p.kill(); });
    return;
  }
  // country flags for ball logos: fetched once from flagcdn.com and kept in ./flags, served from here so the
  // video canvas stays same-origin (a cross-origin picture would block recording)
  if (u.pathname === '/api/flag') {
    const c = (u.searchParams.get('c') || '').toLowerCase();
    if (!/^[a-z]{2}(-[a-z]{2,3})?$/.test(c)) { res.writeHead(400); return res.end(); }
    const dir = path.join(ROOT, 'flags'), file = path.join(dir, c + '.png');
    const send = buf => { res.writeHead(200, {'Content-Type': 'image/png', 'Cache-Control': 'max-age=604800'}); res.end(buf); };
    if (fs.existsSync(file)) return send(fs.readFileSync(file));
    return require('https').get('https://flagcdn.com/w320/' + c + '.png', r => {
      if (r.statusCode !== 200) { r.resume(); res.writeHead(404); return res.end(); }
      const parts = []; r.on('data', d => parts.push(d)); r.on('end', () => { const buf = Buffer.concat(parts);
        try { fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(file, buf); } catch (e) {} send(buf); });
    }).on('error', () => { res.writeHead(502); res.end(); });
  }
  // static files
  let f = decodeURIComponent(u.pathname); if (f === '/') f = '/index.html';
  const file = path.normalize(path.join(ROOT, f));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css'};
  res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('Bounce Studio running: http://localhost:' + PORT));
