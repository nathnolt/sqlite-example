import { getDB } from './db.mjs'
const db = getDB()

export const stmtGetUserByName = db.prepare(
	/*sql*/`SELECT * FROM user WHERE name = :name`
)

export const stmtCreateUser = db.prepare(
	/*sql*/`INSERT INTO user (name, password) VALUES (:name, :password)`
)

export const stmtInsertData = db.prepare(
	/*sql*/`INSERT INTO data (userid, data) VALUES (:userid, :data)`
)

export const stmtUpdateData = db.prepare(
	/*sql*/`UPDATE data SET data = :data WHERE userid = :userid`
)
export const stmtGetUserData = db.prepare(
	/*sql*/`SELECT data from data WHERE userid = :userid`
)