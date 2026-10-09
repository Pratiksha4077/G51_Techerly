const mongoose = require("mongoose");
const config = require("../config");
const User = require("../database/models/user");

mongoose.connect(config.db.uri, config.db.options).then(async () => {
  console.log("Connected to MongoDB");

  try {
    let user = await User.findOne({ email: "kadam@gmail.com" });
    if (!user) {
      console.log("User kadam@gmail.com not found! This means your database was cleared somehow. I will recreate it.");
      user = new User({
        fullname: "Kadam",
        email: "kadam@gmail.com",
        feature_level: "advanced",
        verified: true,
      });
    }

    // Set the password precisely to what you asked for
    user.password = await user.hashPassword("12345678");
    await user.save();

    console.log("Password for kadam@gmail.com successfully set to 12345678.");
    
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
});
