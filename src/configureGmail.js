
require("dotenv").config();

const { google } = require("googleapis");
const readline = require("readline");

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "http://localhost:3000/oauth2callback"
);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question("Paste the authorization code: ", async (code) => {
  try {
    const { tokens } = await oauth2Client.getToken(code.trim());

    if (!tokens.refresh_token) {
      console.log("No refresh token received. Run authorization again.");
      return;
    }

    console.log("\nRefresh token generated successfully:");
    console.log(tokens.refresh_token);
    console.log("\nSave it as GOOGLE_REFRESH_TOKEN in your .env file.");
  } catch (error) {
    console.error(
      "Token exchange failed:",
      error.response?.data || error.message
    );
  } finally {
    rl.close();
  }
});
