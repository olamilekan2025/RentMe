
// Must be the first import: dotenv has to populate process.env before any
// module (e.g. Cloudinary config) reads environment variables at load time.
import "dotenv/config";

import app from "./app";
import { connectDatabase } from "./config/database";

const PORT = Number(process.env.PORT) || 5000;

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log("------------------------------------");
      console.log("RentMe Osun API");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/v1/health`);
      console.log("------------------------------------");
    });
  } catch (error) {
    console.error("Failed to start RentMe Osun API:", error);
    process.exit(1);
  }
}

void startServer();
