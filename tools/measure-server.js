/* Εργαλείο μέτρησης θέσεων από βίντεο.
   Χρήση:  node tools/measure-server.js "C:\path\to\video.mp4"
   Μετά άνοιξε http://localhost:5175 */
const http = require('http'), fs = require('fs'), path = require('path');
const VIDEO = process.argv[2];
if (!VIDEO || !fs.existsSync(VIDEO)) { console.error('Δώσε τη διαδρομή του βίντεο: node tools/measure-server.js "video.mp4"'); process.exit(1); }
const port = 5175, dir = __dirname;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/video') {
    const size = fs.statSync(VIDEO).size, range = req.headers.range;
    const type = VIDEO.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4';
    if (range) {
      const [s, e] = range.replace('bytes=', '').split('-'); const start = +s, end = e ? +e : size - 1;
      res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Content-Type': type });
      return fs.createReadStream(VIDEO, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Length': size, 'Content-Type': type, 'Accept-Ranges': 'bytes' });
    return fs.createReadStream(VIDEO).pipe(res);
  }
  const file = url === '/' ? 'measure.html' : path.basename(url);
  fs.readFile(path.join(dir, file), (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log(`Μέτρηση: http://localhost:${port}  (βίντεο: ${path.basename(VIDEO)})`));
