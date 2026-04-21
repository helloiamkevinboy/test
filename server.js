const net = require("net");

const PORT = 7777;
const HOST = "0.0.0.0";

const clients = new Set();

function sendLine(socket, obj) {
  try {
    socket.write(JSON.stringify(obj) + "\n");
  } catch (err) {
    console.error("Send error:", err.message);
  }
}

function broadcast(senderSocket, msg) {
  for (const client of clients) {
    if (client.socket === senderSocket) continue;
    if (client.room && msg.room && client.room !== msg.room) continue;
    sendLine(client.socket, msg);
  }
}

const server = net.createServer((socket) => {
  const client = {
    socket,
    buffer: "",
    userId: null,
    username: null,
    room: null,
    scenePath: null,
  };

  clients.add(client);

  console.log(`Client connected: ${socket.remoteAddress}:${socket.remotePort}`);
  socket.setEncoding("utf8");

  socket.on("data", (data) => {
    client.buffer += data;

    let index;
    while ((index = client.buffer.indexOf("\n")) >= 0) {
      const line = client.buffer.slice(0, index).trim();
      client.buffer = client.buffer.slice(index + 1);

      if (!line) continue;

      let msg;
      try {
        msg = JSON.parse(line);
      } catch (err) {
        console.error("Bad JSON:", err.message);
        continue;
      }

      if (msg.type === "join") {
        client.userId = msg.userId || null;
        client.username = msg.username || "Unknown";
        client.room = msg.room || "main";
        client.scenePath = msg.scenePath || "";
        console.log(`[JOIN] ${client.username} room=${client.room} scene=${client.scenePath}`);
      }

      broadcast(socket, msg);
    }
  });

  socket.on("close", () => {
    console.log(`Client disconnected: ${client.username || "Unknown"}`);
    clients.delete(client);
  });

  socket.on("error", (err) => {
    console.error("Socket error:", err.message);
    clients.delete(client);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`SceneShare server listening on ${HOST}:${PORT}`);
});