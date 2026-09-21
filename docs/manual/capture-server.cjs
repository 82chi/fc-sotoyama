const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "source");

http.createServer((request, response) => {
  const name = new URL(request.url, "http://localhost").searchParams.get("name");
  if (request.method !== "POST" || !name || !/^\d{2}-[a-z-]+\.png$/.test(name)) {
    response.writeHead(400).end();
    return;
  }
  request.pipe(fs.createWriteStream(path.join(root, name))).on("finish", () => response.writeHead(204).end());
}).listen(3999, "127.0.0.1");
