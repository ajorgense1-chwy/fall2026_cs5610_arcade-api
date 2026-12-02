import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { serve, upgradeWebSocket } from "@hono/node-server";
import tictactoe from './routes/tictactoe.route.js'
import user from './routes/user.route.js'
import { WebSocketServer } from "ws";
import { handleMessage, joinGame, leave } from "./sockets/game.socket.js";
import { verify } from "hono/jwt";


const app = new Hono();

app.use(async function (c, next) {
  const start = Date.now();
  await next();
  console.log(c.req.method, c.req.path, Date.now() - start, 'ms');
});

app.route('/api/user', user)
app.route('/api/tictactoe', tictactoe)




/*
// /games/tictactoe -> list of games with null as opponnet
/

onOpen 
 -> identify the user
 -> when joining a game with opponent as null, user joins that game

onMessage
  -> move request (x, y), change the player turn order OR end the game
  -> handle invalid move requests (if wrong player clicks)
  -> ending the game

onClose
  -> save game state in DB

onError
  -> console log
*/
async function usernameFromToken(token) {
  try {
    const secret = process.env.JWT_SECRET;
    const login = await verify(token, secret, 'HS256');
    return login.username;
  } catch (e) {
    console.log(`Error verifying token: ${e}`);
    return null;
  }
}



function socketEventHandler(c) {
  const conn = { ws: null, username: null, gameId: null }
  const token = getCookie(c, "token");
  const gameId = c.req.query('gameId')
  console.log(`New WebSocket connection for game ID: ${gameId} with token: ${token}`);

  return {
    // onOpen
    onOpen: async function( event, ws ) {
      conn.ws = ws;
      
      
      const username = await usernameFromToken(token);
      console.log(`Username from token: ${username}`);
      // const payload = await verify(token, process.env.JWT_SECRET, 'HS256');
      // console.log("payload, ", payload )
      // username = payload.username;

      if(!username) {
        return ws.close(4001, "Invalid user credentials")
      }
      conn.username = username;
      joinGame(conn, gameId);
      // 
    },
    onMessage: function (event) {
      handleMessage(conn, event.data);
    },
    onClose: function (event, ws) {
      leave(conn);
    },

    onError: function () { console.error('Socket error'); }

  }
}

// https://localhost:3000/ws?gameId=1234
app.get('/ws', upgradeWebSocket(socketEventHandler)) 



app.onError(function (err, c) {
  console.error(err);
  return c.json({ error: 'Something went wrong!' }, 500);
});


const webSocketServer = new WebSocketServer({noServer: true});

serve({
  fetch: app.fetch,
  port: Number(process.env.PORT) || 3000,
  websocket: {server: webSocketServer}
});


// import { createServer } from 'node:http';

// const server = createServer(
//   function (req, res) {
//     console.log(req)
//     console.log('-----------------')
//     res.writeHead(404, {
//       'Content-Type': 'application/json'
//     });
//     res.end('Hello from Node!!');
//   }
// );

// server.listen(3000, function () {
//   console.log('http://localhost:3000');
// });
