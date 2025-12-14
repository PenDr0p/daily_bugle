const http = require('http');
const url = require('url');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcrypt'); // You'll need to npm install bcrypt

const mongoUri = "mongodb://localhost:27017/";
const client = new MongoClient(mongoUri);
const hostname = "0.0.0.0";
const PORT = 3014;
const server = http.createServer();

let database, usersCollection;

async function connectToDB() {
    await client.connect();
    database = client.db('DailyBugle');
    usersCollection = database.collection('users');
    console.log('Connected to MongoDB');
}

connectToDB().catch(console.error);

async function getUser(userId){
    if(!userId){
        return { error: 'User ID is required' };
    }
    const user = await usersCollection.findOne({ _id: new ObjectId(userId) }); 
    if(!user){
        return { error: 'User not found. '};
    }
    return user;
}

async function createUser(username, password, role = 'reader') {
    // Check if user already exists
    const existingUser = await usersCollection.findOne({ username });
    if (existingUser) {
        return { error: 'Username already exists' };
    }
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = {
        username,
        password: hashedPassword,
        role,
        createdAt: new Date()
    };

    const result = await usersCollection.insertOne(newUser);
    return {
        message: 'User created successfully',
        userId: result.insertedId
    };
    // Redirect to home page
    window.location.href = "index.html";
}

async function loginUser(username, password) {
    const user = await usersCollection.findOne({ username });
    if (!user) {
        return { error: 'User not found' };
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        return { error: 'Invalid password' };
    }

    return {
        userId: user._id,
        username: user.username,
        role: user.role
    };
}

// Request handler
server.on('request', async (request, response) => {
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (request.method === 'OPTIONS') {
        response.writeHead(204);
        response.end();
        return;
    }

    let q = url.parse(request.url, true);
    let result = {};
    
    try {
        if (request.method === 'GET') {
            if (q.pathname === '/' && q.query.userId) {
                console.log("Get user called");
                result = await getUser(q.query.userId);
            }
        } else if (request.method === 'POST') {
            const body = await parseBody(request);
            
            if (q.pathname === '/login') {
                result = await loginUser(body.username, body.password);
            } else if (q.pathname === '/register') {
                result = await createUser(body.username, body.password, body.role);
            }
        }
        
        response.writeHead(result.error ? 400 : 200, {
            'Content-Type': 'application/json'
        });
        response.end(JSON.stringify(result));
        
    } catch (error) {
        console.error('Error:', error);
        response.writeHead(500, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ error: 'Internal server error' }));
    }
});

function parseBody(request) {
    return new Promise((resolve, reject) => {
        let body = '';
        request.on('data', chunk => body += chunk.toString());
        request.on('end', () => {
            try {
                resolve(JSON.parse(body));
            } catch (error) {
                reject(error);
            }
        });
    });
}

server.listen(PORT, hostname, () => {
    console.log(`Login service running at http://${hostname}:${PORT}`);
});