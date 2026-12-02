// /api/user
import { Hono } from "hono";
import { createNewUser, findUserById, findUserByUsername, findUsersThatAreMissingCreatedDate } from '../db/model/user.model.js'
import { createNewSession, deleteSession } from "../db/model/sessions.model.js";
import { getCookie } from "hono/cookie";
import { sign } from "hono/jwt";

const app = new Hono();

let idCounter = 456;

const userDB = {
    '123': {
        username: 'hunter',
        password: 'hunter2'
    },
    '234': {
        username: 'jeremy',
        password: 'hunter2'
    }
}


// POST http://localhost:3000/api/user/login
// body -> username/password

app.post('/login', async function(context) {
    const body = await context.req.json();
    const username = body.username;
    const password = body.password;

    // TODO validate data
    const userDBData = await findUserByUsername(username);

    

    if(userDBData.password === password) {
        const token = await sign({username: username, exp: Math.floor(Date.now() / 1000) + 60 * 600}, process.env.JWT_SECRET, 'HS256')
        return context.json({ token }, 200);

        // const sessionId = await createNewSession(username)
        // return context.json({
        //     sessionId: sessionId
        // }, 200)
    }

    return context.text("Invalid username and password pair", 401);

})

// POST http://localhost:3000/api/user/logout
app.post('/logout', async function(context) {
    const sessionid = getCookie(context, "sessionId");
    await deleteSession(sessionid);
    return context.json({ ok: true }, 200)
})

// GET http://localhost:3000/api/user/?missingDate=true
app.get('/', async function(context) {
    // const lookForMissingDate = context.req.query('missingDate');

    if(lookForMissingDate === 'true') {
        const dbResponse = await findUsersThatAreMissingCreatedDate()
        return context.json(dbResponse);        
    }

    context.status('401')
    return context.text("Missing valid query params");

    // const user = userDB[userId]

    // if(!user) {
    //     context.status(404);
    //     return context.text('No user with ' + userId + ' found');
    // }

    // return context.json(user)

})

// GET http://localhost:3000/api/user/username/{value}
app.get('/username/:username', async function(context) {
    const username = context.req.param('username');

    const dbResponse = await findUserByUsername(username);

    if(!dbResponse) {
        context.status(404);
        return context.text('Not able to find username: ' + username);
    }

    return context.json(dbResponse);

    // const user = userDB[userId]

    // if(!user) {
    //     context.status(404);
    //     return context.text('No user with ' + userId + ' found');
    // }

    // return context.json(user)

})

// /api/user/:userId -> /api/user/123
app.get('/:uniqueUserId', async function(context) {
    const userId = context.req.param('uniqueUserId');

    const dbResponse = await findUserById(userId);

    if(!dbResponse) {
        context.status(404);
        return context.text('Not able to find user by ID ' + userId);
    }

    return context.json(dbResponse);

    // const user = userDB[userId]

    // if(!user) {
    //     context.status(404);
    //     return context.text('No user with ' + userId + ' found');
    // }

    // return context.json(user)

})

// POST http://localhost:3000/api/user/ 
app.post('/', async function(context) {
    const body = await context.req.json();

    const username = body.username;
    const password = body.password;
    if(!username || !password) {
        context.status(401)
        return context.text('Missing username or password data');
    }

    const responseId = await createNewUser(username, password);

    return context.text('Created new user with ID: ' + responseId);

    // console.log(body)
    // idCounter = idCounter + 111;

    // userDB[idCounter] = {
    //     username: body.username,
    //     password: body.password,
    // }

    // return context.text('New user created with ID ' + idCounter)
})


export default app;