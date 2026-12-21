require("dotenv").config();
const mongoose = require("mongoose");
(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const u = await db.collection("users").findOne({_id: new mongoose.Types.ObjectId("6af36e2cf2bbe45a0ed0c813")});
  console.log(JSON.stringify({_id:u?._id,role:u?.role,email:u?.email,name:u?.fullName,status:u?.status}));
  const props = await db.collection("properties").find({owner: new mongoose.Types.ObjectId("6af36e2cf2bbe45a0ed0c813")}).project({title:1}).toArray();
  console.log("owned props:", props.length, JSON.stringify(props.map(p=>p.title)));
  await mongoose.disconnect();
})();
