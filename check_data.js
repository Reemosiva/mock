require('dotenv').config();
const { MongoClient } = require('mongodb');

async function checkData() {
    const uri = process.env.MONGODB_API_KEY || process.env.MONGODB_URI;
    const client = new MongoClient(uri);

    try {
        await client.connect();
        
        console.log("--- Checking 'mock' database, 'resume' collection ---");
        const dbMock = client.db('mock');
        const countMock = await dbMock.collection('resume').countDocuments();
        console.log(`Documents in mock.resume: ${countMock}`);
        
        console.log("\n--- Checking default database, 'resume' collection ---");
        const dbDefault = client.db();
        const countDefault = await dbDefault.collection('resume').countDocuments();
        console.log(`Documents in ${dbDefault.databaseName}.resume: ${countDefault}`);
        
        if (countMock > 0) {
            const lastDoc = await dbMock.collection('resume').find().sort({_id: -1}).limit(1).toArray();
            console.log("\nLatest document in mock.resume:");
            console.log(JSON.stringify(lastDoc[0], null, 2));
        }
        
    } catch (e) {
        console.error(e);
    } finally {
        await client.close();
    }
}

checkData();
