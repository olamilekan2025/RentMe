require("dotenv").config();
const jwt = require("jsonwebtoken");
const fs = require("fs");
function tok(id, role) {
  return jwt.sign({sub:id,role},{secret:process.env.ACCESS_TOKEN_SECRET,expiresIn:"15m",issuer:"rentme-osun-api",audience:"rentme-osun-client"});
}
const out = {
  landlord: tok("6af376a63f0218db8879fcda","LANDLORD"),
  agent: tok("6af36e2cf2bbe45a0ed0c813","AGENT"),
  user: tok("6af74f7cb96713e82c883526","USER"),
  admin: tok("6af1ff53951e5441d110d598","SUPER_ADMIN"),
};
fs.writeFileSync("../.test-tmp/exp-tokens.json", JSON.stringify(out));
console.log("written");
