//CRUD again!!
const http = require('http');
const url = require('url');
const { MongoClient, ObjectId } = require('mongodb');
const { error } = require('console');

const mongoUri = "mongodb://localhost:27017/";
const client = new MongoClient(mongoUri);

const hostname = "0.0.0.0";
const PORT = 3012;
const server = http.createServer();

let database, articlesCollection;

async function connectToDB() {
    await client.connect();
    database = client.db('DailyBugle');
    articlesCollection = database.collection('articles');

    // Create text index for search (run once)
    try {
        await articlesCollection.createIndex({
            headline: "text",
            teaser: "text",
            story: "text",
            categories: "text"
        });
        console.log('Text index created successfully');
    } catch (error) {
        console.log('Text index already exists or error creating:', error.message);
    }
    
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
                    console.log("GET / called");
                    console.log("Query parameters:", q.query.articleId);
                     // Handle search and category filters
                    if (q.query.search) {
                        result = await searchArticles(q.query.search);
                    } else if(q.query.articleId) {
                        result = await readArticle(q.query.articleId);
                    } else {
                        result = await readAllArticles();
                    }
                }
                break;
                
            case 'POST':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await createArticle(body);
                }
                break;
                
            case 'PUT':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await updateArticle(body);
                }
                break;
                
            case 'DELETE':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await deleteArticle(body);
                }
                break;
                
            default:
                result = { error: 'Method not allowed' };
                response.writeHead(405);
        }
        
        response.writeHead(response.statusCode || 200, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'  // Add CORS header to response
        });
        response.end(JSON.stringify(result));
        
    } catch (error) {
        console.error('Error:', error);
        response.writeHead(500, { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'  // Add CORS header to error response
        });
        response.end(JSON.stringify({ error: 'Internal server error' }));
    }
});

server.on('error', error => console.error(error.stack));

server.listen(PORT, hostname, () => {
    console.log(`Voter service running at http://${hostname}:${PORT}`);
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


// New search function
async function searchArticles(searchTerm) {
    try {
        let query = {};
        
        // Add text search if search term provided
        if (searchTerm && searchTerm.trim()) {
            query.$text = { $search: searchTerm };
        }
         
        console.log("Search query:", query);
        
        const results = await articlesCollection
            .find(query)
            .sort(searchTerm ? { score: { $meta: "textScore" } } : { createdAt: -1 })
            .toArray();
        
        console.log("Search results count:", results.length);
        return results;
    } catch (error) {
        console.error('Search error:', error);
        return { error: 'Search failed: ' + error.message };
    }
}


//create
async function createArticle(data) {
    // Logic to create a new article
    const {articleId, authorId, headline, story, imgUrl, categories, teaser} = data;
    
    const newArticle = {
        authorId: new ObjectId(authorId),
        headline,
        story,
        imgUrl,
        createdAt: new Date(),
        editedAt: new Date(),
        categories,
        teaser
    };

    const result = await articlesCollection.insertOne(newArticle);
    return { 
        message: 'Article created successfully', 
        articleId: result.insertedId 
    };
}

//read
async function readArticle(articleId) {
    // Logic to read an article
    if(!articleId) {
        return { error: 'Article ID is required' };
    }
    const article = await articlesCollection.findOne({ _id: new ObjectId(articleId) });
    if(!article) {
        return { error: 'Article not found' };
    }
    return article;
}

async function readAllArticles() {
    // Logic to read all articles
    console.log("Reading all articles");
    const allArticles = await articlesCollection.find({}).toArray();
    console.log("All articles read", allArticles);
    
    if (!allArticles || allArticles.length === 0) {
        return [];  // Return empty array instead of error for no articles
    }
    return allArticles;
}

//update
async function updateArticle(data) {
    // Logic to update an article
    const {articleId, authorId, headline, story, imgUrl, categories, teaser} = data;
    if(!articleId) {
        return { error: 'Article ID is required' };
    }

    const updateFields = {};
    if(authorId !== undefined) updateFields.authorId = authorId;
    if(headline !== undefined) updateFields.headline = headline;
    if(story !== undefined) updateFields.story = story;
    if(imgUrl !== undefined) updateFields.imgUrl = imgUrl;
    if(categories !== undefined) updateFields.categories = categories;
    if(teaser !== undefined) updateFields.teaser = teaser;

    //always update editedAt
    updateFields.editedAt = new Date();
   
    // Add logging to debug
    console.log('Article ID:', articleId);
    console.log('Update Fields:', updateFields);
    console.log('Teaser value:', teaser);
    console.log('Teaser is undefined?', teaser === undefined);
    
    const result = await articlesCollection.updateOne(
        { _id: new ObjectId(articleId) },
        { $set: updateFields }
    );
    
    console.log('Update result:', result);
    
    if(result.matchedCount === 0) {
        return { error: 'Article not found' };
    }
    return { message: 'Article updated successfully',
        modifiedCount: result.modifiedCount
    };
}
//delete
async function deleteArticle(data) {
    // Logic to delete an article
    const {articleId} = data;
    if(!articleId) {
        return { error: 'Article ID is required' };
    }
    const result = articlesCollection.deleteOne({ _id: new ObjectId(articleId) });
    if(result.deletedCount === 0) {
        return { error: 'Article not found' };
    }
    return { message: 'Article deleted successfully' };
}
