import { Hono } from "hono";

import { createNewTicTacToeGame, retrieveTicTacToeGameById, getGamesByStatus, updateGameStatus, retrieveAllTicTacToeGames, updateGameState, getGamesByUsername } from "../db/model/tictactoe.model.js";
import { getSession } from "../db/model/sessions.model.js";
import { getCookie } from "hono/cookie";
import { verify } from "hono/jwt";



const app = new Hono();

function randomNumberGenerator () {
    return Math.ceil(Math.random() * 10000);
}

const inMemoryDatabase = [
    randomNumberGenerator(),
    randomNumberGenerator(),
    randomNumberGenerator()
]

/*
    status: 'done',
    board: 3X3 grid,
    turn: 'X',
    createdAt: new Date(),
*/

// POST localhost:3000/api/tictactoe/{gameId}/move
app.post('/:gameId/move', async function(context) {
    const gameId = context.req.param('gameId')
    const body = await context.req.json();
    const { xPosition, yPosition}  = body; 
    const gameEntry = await retrieveTicTacToeGameById(gameId);

    // console.log(body)
    // console.log(gameEntry)
    // // validate gameEntry exists
    // // validate this is a legal move
    // console.log(xPosition, yPosition, "POSITIONS")
    // console.log("BOARD", gameEntry.board)
    gameEntry.board[xPosition][yPosition] = gameEntry.turn
    if(gameEntry.turn === 'X') {
        gameEntry.turn = 'O'
    } else {
        gameEntry.turn = 'X'
    }
    // check if game is over to update status
    const dbUpdateStatus = await updateGameState(gameId, gameEntry.board, gameEntry.status, gameEntry.turn)


    return context.text('Successfully updated entry');

})

//. /api/user/hunter12/games/123/move/456

//localhost:3000/api/tictactoe?filter=even/oddd
// -> { filter: odd}
app.get('/', async function (context) {
    let filter = context.req.query('filter')
    const token = getCookie(context, "token");
    // const sessionId = getCookie(context, "sessionId");


    // const sessionData = await getSession(sessionId);
    // make sure session data and ID exists

    if (!token) return context.text("Missing user cookies", 401);

    console.log(token);
    let username;
    try {
        const payload = await verify(token, process.env.JWT_SECRET, 'HS256');
        console.log("payload, ", payload )
        username = payload.username;
    } catch (err) {
        console.log("unable to find username")
      return context.json({message: "Invalid token"}, 401);
    }

    // const username = sessionData.username;

    console.log(token);
    console.log(username);
    let dbResponse = await getGamesByUsername(username)

    // if(filter === 'waiting' || filter == 'done') {
    //     dbResponse = await getGamesByStatus(filter);

    // } else {
    //     dbResponse = await retrieveAllTicTacToeGames();
    // }


    return context.json(dbResponse)
    // let filter = context.req.query('filter');

    // if (filter !== 'odd' && filter !== 'even') {
    //   return context.json(inMemoryDatabase);
    // }

    // const filterFunction = filter === 'even' ?
    //     function(value) {
    //         return value % 2 === 0
    //     } :
    //     function(value) {
    //         return value % 2 !== 0
    //     }

    // const filteredData = inMemoryDatabase.filter(function(value) {
    //     return filterFunction(value)
    // })


    // return context.json(filteredData)
    

});

app.patch('/:id', async function(c) {
    const id = c.req.param('id');
    // { status: waiting/done}
    const body = await c.req.json()
    const status = body.status
    // validate the input

    const response = await updateGameStatus(id, status);

    c.status(204)
    return c.text("Updated " + id + " successfully")


})

app.get('/:id', async function(c) {
    const id = c.req.param('id');

    // console.log(Number(index) === NaN)

    // if(!Number.isInteger(index)) {
    //     c.status(401)
    //     return c.text('Invalid index type')
    // }

    // const response = inMemoryDatabase[index]

    // console.log(response)

    const response = await retrieveTicTacToeGameById(id)

    if(response === undefined) {
        c.status(404)
        return c.text("Not entry value for index " + index)
    }

    return c.json(response);

})



app.post('/', async function(c) {

    
    // const body = await c.req.json()

    // console.log(typeof body, body);
    // const newNumber = body.newNumber;

    // inMemoryDatabase.push(newNumber)


    // read the username from the login token, like GET / does
    const token = getCookie(c, 'token');
    let username;
    try {
        const payload = await verify(token, process.env.JWT_SECRET, 'HS256');
        username = payload.username;
    } catch (err) {
        return c.json({ message: 'Invalid token' }, 401);
    }
    const newGameId = await createNewTicTacToeGame(username)


    c.status(201);

    return c.json({
        newGameId: newGameId
    })
})

app.delete('/:index', async function(c) {
    const indexToDelete = c.req.param('index');
    throw new Error();

    inMemoryDatabase.splice(indexToDelete, 1);

    return c.text("Completed")
})


export default app;