import dotenv from "dotenv";
import { app } from "./app.js";
import mongoose from "mongoose";
import { purgeDeleted } from "./modules/documents/document.service.js";

dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    const connectionInstance = await mongoose.connect(process.env.MONGODB_URI);
    console.log(
      `\n MongoDB connected !! DB HOST ${connectionInstance.connection.host}`,
    );
  } catch (error) {
    console.log("MongoDB connection Failed", error);
    process.exit(1);
  }
};

connectDB()
  .then(() => {
    app.listen(process.env.PORT || 3000, () => {
      console.log(`⚙️ Server running on http://localhost:${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.log("mongoDB connection failed  ! ! ! ", err);
  });

const sweep = () =>
  purgeDeleted().catch((error) => console.error(error.message));
sweep();
setInterval(sweep, 60_000);
