const http = require('http');
const url = require('url');
const { MongoClient, ObjectId } = require('mongodb');

const mongoUri = "mongodb://localhost:27017/";
const client = new MongoClient(mongoUri);

const hostname = "0.0.0.0";
const PORT = 3013;
const server = http.createServer();

let database, commentsCollection;

async function connectToDB() {
    await client.connect();
    database = client.db('DailyBugle');
    commentsCollection = database.collection('comments');
    console.log('Connected to MongoDB');
}

connectToDB().catch(console.error);

server.on('request', async (request, response) => {
    // Add CORS headers
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
        response.writeHead(204);
        response.end();
        return;
    }

    let q = url.parse(request.url, true);
    let result = {};
    const method = request.method;
    
    console.log(`${method} ${q.pathname}`);
    
    try {
        switch (method) {
            case 'GET':
                if (q.pathname === '/') {
                    if(q.query.articleId) {
                        // Get comments for specific article
                        result = await readArticleComments(q.query.articleId);
                    } else if(q.query.commentId) {
                        // Get specific comment
                        result = await readComment(q.query.commentId);
                    } else {
                        result = { error: 'Article ID or Comment ID is required' };
                    }
                }
                break;
                
            case 'POST':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await createComment(body);
                }
                break;
                
            case 'PUT':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await updateComment(body);
                }
                break;
                
            case 'DELETE':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await deleteComment(body);
                }
                break;
                
            default:
                result = { error: 'Method not allowed' };
                response.writeHead(405);
        }
        
        response.writeHead(response.statusCode || 200, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        });
        response.end(JSON.stringify(result));
        
    } catch (error) {
        console.error('Error:', error);
        response.writeHead(500, { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        });
        response.end(JSON.stringify({ error: 'Internal server error' }));
    }
});

// Helper function to parse request body
function parseBody(request) {
    return new Promise((resolve, reject) => {
        let body = '';
        request.on('data', chunk => {
            body += chunk.toString();
        });
        request.on('end', () => {
            try {
                resolve(JSON.parse(body));
            } catch (error) {
                reject(error);
            }
        });
    });
}

// Create
async function createComment(data) {
    const { authorId, articleId, comment } = data;
    
    // Validate required fields
    if (!authorId || !articleId || !comment) {
        return { error: 'authorId, articleId, and comment are required' };
    }

    try {
        const newComment = {
            authorId: new ObjectId(authorId),
            articleId: new ObjectId(articleId),
            comment: comment,
            createdAt: new Date()
        };

        const result = await commentsCollection.insertOne(newComment);
        return { 
            message: 'Comment created successfully', 
            commentId: result.insertedId 
        };
    } catch (error) {
        console.error('Error creating comment:', error);
        return { error: 'Invalid ObjectId format' };
    }
}

// Read
async function readComment(commentId) {
    if (!commentId) {
        return { error: 'Comment ID is required' };
    }
    try {
        const comment = await commentsCollection.findOne({ 
            _id: new ObjectId(commentId) 
        });
        if (!comment) {
            return { error: 'Comment not found' };
        }
        return comment;
    } catch (error) {
        return { error: 'Invalid comment ID format' };
    }
}

async function readArticleComments(articleId) {
    if (!articleId) {
        return { error: 'Article ID is required' };
    }
    try {
        
        const comments = await commentsCollection.find({ 
            articleId: new ObjectId(articleId) 
        }).toArray();
        return comments;
    } catch (error) {
        return { error: 'Invalid article ID format' };
    }
}

// Update
async function updateComment(data) {
    const { commentId, comment } = data;
    
    if (!commentId || !comment) {
        return { error: 'Comment ID and new comment text are required' };
    }

    try {
        const result = await commentsCollection.updateOne(
            { _id: new ObjectId(commentId) },
            { $set: { 
                comment: comment,
                updatedAt: new Date()
            }}
        );

        if (result.matchedCount === 0) {
            return { error: 'Comment not found' };
        }
        return { 
            message: 'Comment updated successfully',
            modifiedCount: result.modifiedCount 
        };
    } catch (error) {
        return { error: 'Invalid comment ID format' };
    }
}

// Delete
async function deleteComment(data) {
    const { commentId } = data;
    
    if (!commentId) {
        return { error: 'Comment ID is required' };
    }

    try {
        const result = await commentsCollection.deleteOne({ 
            _id: new ObjectId(commentId) 
        });
        
        if (result.deletedCount === 0) {
            return { error: 'Comment not found' };
        }
        return { message: 'Comment deleted successfully' };
    } catch (error) {
        return { error: 'Invalid comment ID format' };
    }
}

server.listen(PORT, hostname, () => {
    console.log(`Comment service running at http://${hostname}:${PORT}`);
});