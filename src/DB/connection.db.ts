import { connect } from "mongoose";
import { DB_URI } from "../config/config";

const connectDB = async () => {
  try {
    await connect(DB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log(`DB is connected`);
  } catch (error) {
    console.log(`Fail to connect on DB ... ${error}`);
  }
};
console.log("DB:", DB_URI);
export default connectDB;
