import { ObjectId } from "mongodb";

import db from '../db.js'

const userCollection = db.collection('user')

export async function createNewUser(username, password) {
    const dbResponse = await userCollection.insertOne({
        username: username,
        password: password,
        createdOn: Date.now(),
    })
    return dbResponse.insertedId;
}

export async function findUserById(id) {
    return await userCollection.findOne({
        _id: new ObjectId(id),
    }, 
    { projection: {
            password: 0
    }}
    )
}

export async function findUserByUsername(username) {
    return await userCollection.findOne({
        username: username
    },
    { projection: {
            password: 0
    }})
}

export async function findUsersThatAreMissingCreatedDate() {
    return await userCollection.find({
        createdOn: {
            $exists: false
        }
    }).toArray();
}