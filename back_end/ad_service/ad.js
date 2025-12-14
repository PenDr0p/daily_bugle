//CRUD again!!
const http = require('http');
const url = require('url');
const { MongoClient, ObjectId } = require('mongodb');
const { error } = require('console');
const { create } = require('domain');

const mongoUri = "mongodb://localhost:27017/";
const client = new MongoClient(mongoUri);

const hostname = "0.0.0.0";
const PORT = 3011;
const server = http.createServer();

let database, adsCollection, adEventsCollection;

async function connectToDB() {
    await client.connect();
    database = client.db('DailyBugle');
    adsCollection = database.collection('ads');
    adEventsCollection = database.collection('adEvents');
    console.log('Connected to MongoDB');
}


connectToDB().catch(console.error);

server.on('request', async (request, response) => {
    let q = url.parse(request.url, true);
    let result = {};
    const method = request.method;
    
    console.log(`${method} ${q.pathname}`);
    
    try {
        switch (method) {
            case 'GET':
                if (q.pathname === '/') {
                    if(q.query.adId) {
                        console.log("GET / called with adId:", q.query.adId);
                        result = await readAd(q.query.adId);
                    }
                    console.log("GET / called without adId");
                }
                else if (q.pathname === '/random') {
                    console.log("GET /random called");
                    result = await readRandomAd();
                }
                break;
                
            case 'POST':
                if (q.pathname === '/impression') {
                    const body = await parseBody(request);
                    const ad = await readAd(body.adId);

                    //log adEvent before updating the ad
                    await logAdEvent({
                        adId: body.adId,
                        userId: body.userId,
                        userIp: request.socket.remoteAddress,
                        userAgent: request.headers['user-agent'],
                        eventType: 'impression'
                    });

                    result = await updateAd({
                        adId: body.adId,
                        impressions: ad.impressions + 1
                    });
                }
                else if (q.pathname === '/click') {
                    const body = await parseBody(request);
                    const ad = await readAd(body.adId);

                    //log adEvent before updating the ad
                    await logAdEvent({
                        adId: body.adId,
                        userId: body.userId,
                        userIp: request.socket.remoteAddress,
                        userAgent: request.headers['user-agent'],
                        eventType: 'click'
                    });

                    result = await updateAd({
                        adId: body.adId,
                        clicks: ad.clicks + 1
                    });
                }
                else if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await createAd(body);
                }
                break;
                
            case 'PUT':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await updateAd(body);
                }
                break;
                
            case 'DELETE':
                if (q.pathname === '/') {
                    let body = await parseBody(request);
                    result = await deleteAd(body);
                }
                break;
                
            default:
                result = { error: 'Method not allowed' };
                response.writeHead(405);
        }
        
        response.writeHead(response.statusCode || 200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(result));
        
    } catch (error) {
        console.error('Error:', error);
        response.writeHead(500, { 'Content-Type': 'application/json' });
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

// New function to log ad events
async function logAdEvent(data) {
    const { adId, userId, userIp, userAgent, eventType } = data;
    
    const newEvent = {
        createdAt: new Date(),
        articleId: new ObjectId(adId),
        userId: new ObjectId(userId),
        userIp,
        userAgent,
        eventType
    };
    
    const result = await adEventsCollection.insertOne(newEvent);
    console.log(`Ad event logged: ${eventType} for ad ${adId}`);
    return result;
}

//create
async function createAd(data) {
    // Logic to create a new article
    const {imgUrl} = data;
    const newAd = {
        imgUrl,
        impressions: 0,
        clicks: 0,
        createdAt: new Date()
    };
    const result = await adsCollection.insertOne(newAd);
    return { 
        message: 'Ad created successfully', 
        adId: result.insertedId 
    };

}

//read
async function readAd(adId) {
    // Logic to read an ad
    if(!adId) {
        return { error: 'Ad ID is required' };
    }
    const ad = await adsCollection.findOne({ _id: new ObjectId(adId) });
    if(!ad) {
        return { error: 'Ad not found' };
    }
    return ad;
}

async function readRandomAd() {
    // Logic to read a random ad
    console.log("Reading a random ad");
    const arr = await adsCollection.aggregate([{ $sample: { size: 1 } }]).toArray();
    console.log("Random ad read", arr);
    return arr[0] || null;
    
}   

//update
async function updateAd(data) {
    
    const {adId, imgUrl, impressions, clicks, createdAt} = data;
    console.log("Updating ad:", adId);
    console.log("Update data:", imgUrl, impressions, clicks, createdAt);
    if(!adId) {
        return { error: 'Ad ID is required' };
    }
    const updateFields = {};
    if(imgUrl) updateFields.imgUrl = imgUrl;
    if(typeof impressions !== 'undefined') updateFields.impressions = impressions;
    if(typeof clicks !== 'undefined') updateFields.clicks = clicks;
    if(createdAt) updateFields.createdAt = createdAt;

    const result = await adsCollection.updateOne(
        { _id: new ObjectId(adId) },
        { $set: updateFields }
    );

    if(result.matchedCount === 0) {
        return { error: 'Ad not found' };
    }
    return { message: 'Ad updated successfully',
        modifiedCount: result.modifiedCount
    };
}


async function deleteAd(data) {
    const {adId} = data;
    if(!adId) {
        return { error: 'Ad ID is required' };
    }
    const result = await adsCollection.deleteOne({ _id: new ObjectId(adId) });
    if(result.deletedCount === 0) {
        return { error: 'Ad not found' };
    }
    return { message: 'Ad deleted successfully' };
}

