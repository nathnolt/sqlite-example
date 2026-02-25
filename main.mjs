import Fastify from 'fastify'
import crypto from 'node:crypto'
import { eta_render } from './templating.mjs'
import bcrypt from 'bcrypt'
const saltRounds = 10

import {
	stmtGetUserByName,
	stmtCreateUser,
	stmtInsertData,
	stmtUpdateData,
	stmtGetUserData,
} from './statements.mjs'

import formbody from '@fastify/formbody'

const fastify = Fastify({
	logger: false
})

const PORT = 3000

// keep session to user link within ram storage. 
// Not a great way of doing things but it works.
// It's bad because this is never cleared, and eventually could go out of control if we had 1000s of users.
// 
// 
// We could also store the link between session and user data within the database.
// This would have the benefit of keeping log-in state, upon server restart.
// Or we could put this data within files, but as we're already using sqlite, this seems like the better option.
// 
let sessionUserLink = {
	
}

// allow for x-www-form-urlencoded
fastify.register(formbody)

// Declare a route
fastify.get('/', handleRoot)
fastify.post('/', handleRoot)



async function handleRoot(request, reply) {
	const session = setGetSession(request, reply)
	
	if(sessionUserLink[session] != undefined) {
		await handleDashboard(request, reply, session)
	} else {
		await handleLogInRegister(request, reply, session)
	}
}


async function handleLogInRegister(request, reply, session) {
	console.log('-- handleLogInRegister --')
	let templateData = {}
	let loggedIn = false
	
	label:
	if(request.method == 'POST') {
		
		const {user, password} = request.body
		
		if(user == undefined || password == undefined) {
			templateData.error = 'username or password field not given'
			break label
		}
		
		if(user.length < 2) {
			templateData.error = 'name cannot be this short'
			break label
		}
		
		const row = stmtGetUserByName.get({name: user})
		if(row == undefined) {
			const hashedPass = await bcrypt.hash(password, saltRounds)

			const stmtResult = stmtCreateUser.run({name: user, password: hashedPass})
			const userId = stmtResult.lastInsertRowid
			sessionUserLink[session] = {user: user, id: userId, data: {}}
			
			loggedIn = true
		} else {
			
			const passwordIsCorrect = await bcrypt.compare(password, row.password)
			if(!passwordIsCorrect) {
				templateData.error = 'Password incorrect'
			} else {
				
				const userid = row.id
				const username = row.name
				const userData = getUserData(userid)
				
				sessionUserLink[session] = {user: username, id: userid, data: userData}
				loggedIn = true
			}
			
		}
		
	}
	
	if(!loggedIn) { // render Login
		reply.type('text/html')
		reply.send(eta_render('login.html', templateData))
	} else { // because we've logged in, we can handle the dashboard.
		handleDashboard(request, reply, session)
	}
}


function handleDashboard(request, reply, session) {
	const userData = sessionUserLink[session]
	const data = userData.data
	console.log('dashboard', userData)
	
	if(data.count == undefined) {
		data.count = 0
	}
	
	if(request.method == 'POST') {
		if(request.body.action == 'increment') {
			data.count++
			updateInsertData(userData.id, data)
		}
	}
	
	const templateData = Object.assign({}, userData)
	
	reply.type('text/html')
	reply.send(eta_render('main.html', templateData))
}





function updateInsertData(userid, data) {
	const dataStr = JSON.stringify(data)
	
	const runObj = {userid: userid, data: dataStr}
	const updateStmtResult = stmtUpdateData.run(runObj)
	
	if(updateStmtResult.changes > 0) {
		return
	}
	
	const insertStmtResult = stmtInsertData.run(runObj)
}

function getUserData(userid) {
	
	const row = stmtGetUserData.get({userid: userid})
	if(row == undefined) {
		return {}
	}
	
	let data
	try {
		data = JSON.parse(row.data)
	} catch(err) {
		return {}
	}
	
	return data
}

function setGetSession(request, reply) {
	const sessionKey = 'session'
	
	const cookie = request.headers.cookie
	
	// Try and find it.
	if(cookie) {
		const pairs = cookie.split(';')
		for(const pair of pairs) {
			const [key, value] = pair.trim().split('=')
			if(key == sessionKey) {
				return value
			}
		}
	}
	
	// make the cookie
	const token = crypto.randomUUID()
	reply.header('Set-Cookie', `${sessionKey}=${token}`)
	return token
}

// Run the server!
try {
	await fastify.listen({ port: PORT })
	console.log('listening on port ' + PORT)
} catch (err) {
	fastify.log.error(err)
	process.exit(1)
}