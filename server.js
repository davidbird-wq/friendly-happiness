import http from "node:http";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

wisp.options.hostname_blacklist = [
  /^localhost$/i,
  /\.local$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\.169\.254$/,
];
wisp.options.port_blacklist = [22, 25, [135, 139], 445];

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  res.writeHead(404);
  res.end("not found");
});

server.on("upgrade", (req, socket, head) => {
  if (!req.url?.startsWith("/wisp/")) {
    socket.destroy();
    return;
  }

  if (allowedOrigins.length > 0) {
    const origin = req.headers.origin || "";
    if (!allowedOrigins.includes(origin)) {
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      socket.destroy();
      return;
    }
  }

  wisp.routeRequest(req, socket, head);
});

const port = Number(process.env.PORT || 8080);
server.listen(port, "0.0.0.0", () => {
  console.log(`wisp listening on :${port}`);
});
