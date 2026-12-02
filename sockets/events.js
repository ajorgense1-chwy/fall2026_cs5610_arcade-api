import { getCookie } from 'hono/cookie';
import { verify } from 'hono/jwt';
import { join, handleMessage, leave } from './game.socket.js';
 
// Who is connecting? Returns null if they are not logged in.
async function usernameFromToken(token) {
  try {
    const secret = process.env.JWT_SECRET;
    const login = await verify(token, secret, 'HS256');
    return login.username;
  } catch (e) {
    return null;
  }
}

export function socketEvents(c) {
  const conn = { ws: null, username: null, gameId: null };
  const token = getCookie(c, 'token');
  const gameId = String(c.req.query('gameId'));
  return {
    onOpen: async function (evt, ws) {
      conn.ws = ws;
      conn.username = await usernameFromToken(token);
      if (!conn.username) return ws.close(4001, 'Log in first');
      join(conn, gameId);
    },
    onMessage: function (e) { handleMessage(conn, e.data); },
    onClose: function () { leave(conn); },
    onError: function () { console.error('Socket error'); }
  };
}
