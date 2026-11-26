const mongoose = require("mongoose");
const config = require("../config");

class CreateConnection {
  connection = null;

  async connect() {
    if (mongoose.connection.readyState === 1) {
      this.connection = mongoose.connection;
      return this.connection;
    }

    await mongoose.connect(config.db.uri, config.db.options);
    this.connection = mongoose.connection;
    console.log("Connected to MongoDB successfully");
    return this.connection;
  }

  getConnection() {
    return this.connection;
  }
}

const db = new CreateConnection();

module.exports = {
  CreateConnection,
  db
};
