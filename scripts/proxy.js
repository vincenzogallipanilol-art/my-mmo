const http = require("http");

const PROXY_PORT = 5000;
const TARGET_PORT = 3000;

const server = http.createServer((clientReq, clientRes) => {
  const options = {
    hostname: "localhost",
    port: TARGET_PORT,
    path: clientReq.url,
    method: clientReq.method,
    headers: { ...clientReq.headers, host: `localhost:${TARGET_PORT}` },
  };

  const proxyReq = http.reQuest(options, (proxyRes) => {
    clientRes.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
    proxyRes.pipe(clientRes, { end: true });
  });

  proxyReq.on("error", (err) => {
    console.error("[Proxy] Target error:", err.message);
    if (!clientRes.headersSent) {
      clientRes.writeHead(502);
      clientRes.end("Expo not ready yet. Refresh in a few seconds.");
    }
  });

  clientReq.pipe(proxyReq, { end: true });
});

server.listen(PROXY_PORT, () => {
  console.log(`[Proxy] Listening on ${PROXY_PORT} → localhost:${TARGET_PORT}`);
});
