const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const html = path.join(__dirname, 'korean-signs.html');
const server = http.createServer((request, response) => {
  const route = request.url.split('?')[0];
  if (route === '/favicon.ico') { response.writeHead(204); response.end(); return; }
  if (!['/', '/korean-signs.html'].includes(route)) { response.writeHead(404); response.end('Not found'); return; }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  fs.createReadStream(html).pipe(response);
});
server.on('error', error => {
  if (error.code === 'EADDRINUSE') server.listen(0, '127.0.0.1');
  else { console.error(error); process.exitCode = 1; }
});
server.listen(4173, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${server.address().port}/`));
