import { raw } from "hono/html";
import { createNewTicTacToeGame, retrieveTicTacToeGameById, getGamesByStatus, updateGameStatus, retrieveAllTicTacToeGames, updateGameState, getGamesByUsername } from "../db/model/tictactoe.model.js";



const rooms = {}

/* rooms {

    gameId: {
        game: {},
        conns: []
    }
}
*/


function send(conn, msg) {

    if(conn.ws.readyState === 1) {
        conn.ws.send(JSON.stringify(msg))
    }

}

function broadcast(room) {
    const onlineConnections = [];
    for(let i = 0; i < room.conns.length; i++) {
        onlineConnections.push(room.conns[i].username)
    }
    for(let i = 0; i < room.conns.length; i++) {
        send(room.conns[i], {
            type: 'game', 
            game: room.game,
            onlineUsers: onlineConnections
        })
    }
}

export async function joinGame(conn, gameId) {
    console.log(`Joining game with ID: ${gameId} for user: ${conn.username}`);
    // console.log(JSON.stringify(rooms))

    const game = await retrieveTicTacToeGameById(gameId);

    if(!rooms[gameId]) {
        rooms[gameId] = {
            game: game, 
            conns: [],
        }
    }
    const room = rooms[gameId];
    room.conns.push(conn);
    conn.gameId = gameId;
    broadcast(room);

}

/*
message = {
type: 'move', 
xPosition: 1,
yPosition: 2

}

*/


function onMove(conn, message) {
    console.log(`Received move from user: ${conn.username} - x: ${message.xPosition}, y: ${message.yPosition}`);

    const room = rooms[conn.gameId];

    if (!room) return;
    const x = Number(message.xPosition);
    const y = Number(message.yPosition);
    // game is still active (not over), 
    // valid user submitted move
    if (x < 0 || x > 2 || y < 0 || y > 2 || room.game.board[x][y] !== null) {
        return {error: "INVALID_SQUARE_SELECTION"}
    }
    room.game.board[x][y] = room.game.turn;
    room.game.turn = room.game.turn === 'X' ? 'O' : 'X';
    broadcast(room)
}

export function handleMessage(conn, rawMsg) {
    let message;
    try {
        message = JSON.parse(String(rawMsg))
    } catch(e){ 
        return send(conn, { type: 'error', code: 'BAD_MESSAGE' });
    }

    if(!message || !message.type) {
        send(conn, {type: 'error', code: 'UNKNOWN_TYPE'})
    }
    const type = message.type;
    if(type === 'move') {
        return onMove(conn, message);


    }


}

export async function leave(conn) {
    const room = rooms[conn.gameId];
    if(room) {
        const index = room.conns.indexOf(conn);
        if(index !== -1) {
            room.conns.splice(index, 1);
        }
        if(room.conns.length === 0) {
            delete rooms[conn.gameId];
        } else {
            broadcast(room);
        }
        // updateGameState(room.game)
    }
}