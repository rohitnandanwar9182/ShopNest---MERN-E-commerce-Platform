// One-time migration: mark all pre-existing users as verified so they
// aren't locked out by the new OTP-verification requirement introduced
// in authController.js. Run this ONCE, before (or right after) deploying
// the OTP changes — running it again later is harmless (it's a no-op for
// already-verified users) but there's no need to run it more than once.
//
// Usage: node backend/scripts/migrateExistingUsersVerified.js
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const dns = require('dns');
// Some networks/ISPs (common on Windows) fail to resolve MongoDB Atlas's
// mongodb+srv:// SRV record via the system's default DNS resolver.
// Force a reliable public resolver instead — same fix backend/index.js uses.
dns.setServers(['1.1.1.1', '8.8.8.8']);
const mongoose = require('mongoose');
const User = require('../model/User');

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const result = await User.updateMany(
      { isVerified: { $ne: true } },
      { $set: { isVerified: true } }
    );
    console.log(`Marked ${result.modifiedCount} existing user(s) as verified.`);
  } catch (error) {
    console.error('Migration failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
})();