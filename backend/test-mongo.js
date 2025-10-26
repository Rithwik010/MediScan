require('dotenv').config();
const mongoose = require('mongoose');

console.log('Testing MongoDB connection...');
console.log('MongoDB URI:', process.env.MONGODB_URI ? 'Set (hidden)' : 'NOT SET');

const testConnection = async () => {
  try {
    console.log('\n🔄 Attempting to connect to MongoDB...\n');
    
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'mediscan',
      serverSelectionTimeoutMS: 10000
    });

    console.log('✅ MongoDB Connected successfully!');
    console.log('✅ Host:', conn.connection.host);
    console.log('✅ Database:', conn.connection.name);
    console.log('✅ Ready State:', conn.connection.readyState);
    
    await mongoose.connection.close();
    console.log('\n✅ Connection closed successfully');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ MongoDB Connection Failed!');
    console.error('Error:', error.message);
    console.error('\nFull Error Details:');
    console.error(error);
    process.exit(1);
  }
};

testConnection();
