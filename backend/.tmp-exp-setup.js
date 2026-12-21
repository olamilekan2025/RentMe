require("dotenv").config();
const mongoose = require("mongoose");
(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const landlords = await db.collection("users").find({ role: "LANDLORD" }).project({fullName:1,email:1,status:1}).limit(5).toArray();
  console.log("landlords:", JSON.stringify(landlords));
  const props = await db.collection("properties").find({}).project({title:1,owner:1}).limit(10).toArray();
  console.log("props:", JSON.stringify(props.map(p=>({t:p.title,o:p.owner?.toString()}))));
  const users = await db.collection("users").find({}).project({fullName:1,email:1,role:1}).limit(20).toArray();
  console.log("users:", JSON.stringify(users.map(u=>({n:u.fullName,r:u.role,e:u.email}))));
  await mongoose.disconnect();
})();
