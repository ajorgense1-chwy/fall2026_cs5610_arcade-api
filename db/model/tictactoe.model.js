import db from '../db.js'

import { ObjectId } from 'mongodb';

const collection = db.collection('tictactoe');

//users
//gamestart time
//whose turn it is
function createBoard() {
    return [
        Array(3).fill(null),
        Array(3).fill(null),
        Array(3).fill(null)
    ]

}

export async function createNewTicTacToeGame(username) {
  const result = await collection.insertOne({
    status: 'waiting',
    board: createBoard(),
    turn: 'X',
    createdAt: new Date(),
    creator: username, // X
    opponent: null, // O
    winner: null
  });
  return result.insertedId;
}

export async function retrieveTicTacToeGameById(id) {
  return await collection.findOne(
    {
      _id: new ObjectId(id)
    }
  )
}

export async function updateGameState(id, board, status, turn){ 
  await collection.updateOne(
  { _id: new ObjectId(id) },
  {
    $set: { board: board, status: status, turn: turn },
  }
);
}

export async function getGamesByUsername(username) {
  return await collection.find({
    creator: username
  }).toArray();
}

export async function getGamesByStatus(status) {
  return await collection.find({
    status: status
  }).toArray();
}

export async function updateGameStatus(id, status){ 
  await collection.updateOne(
  { _id: new ObjectId(id) },
  {
    $set: { status: status },
  }
);
}

export async function retrieveAllTicTacToeGames() {
  return collection.find().toArray()
}

