const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    setTimeout(connectDB, 5000);
  }
};

module.exports = connectDB;





// const mongoose = require('mongoose');


//  async function connectDB() {

//    const conn =  await mongoose.connect(process.env.MONGO_URI);


//  }

//  module.exports = connectDB;

 