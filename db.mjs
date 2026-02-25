import Database from 'better-sqlite3'
import fs from 'fs'

export function getDB() {
	console.log('getDB')
	
	let createDBTables = false
	if(!fs.existsSync('main.db')) {
		createTheTables = true
	}
	
	const db = new Database('main.db')
	
	if(createDBTables) {
		createDBTablesFn()
	}
	
	return db
}


function createDBTablesFn(db) {
	// 1. create user table.
	//    Note that this user table could be simpler, by it not having a password linked to it.
	//    And instead linking within a different table, 
	//    which is better because then you could always add more authentication links.
	db.exec(/*sql*/`
	CREATE TABLE user (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT,
		password TEXT
	)`)
	
	// 2. create data table.
	//    This is a very simple way of linking just JSON data to a user.
	//    But this has massive overhead of course.
	//    So you shouldn't actually do this.
	//    But as it's only an example, it's fine.
	db.exec(/*sql*/`
	CREATE TABLE data (
		userid INTEGER PRIMARY KEY,
		data TEXT
	)`)
	
	// 3. set pragma WAL. this makes things go faster.
	db.pragma('journal_mode = WAL')
}