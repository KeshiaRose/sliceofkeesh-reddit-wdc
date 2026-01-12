const express = require("express");
const cookieParser = require("cookie-parser");
const reddit = require("./reddit");
const app = express();

app.use(express.static("public"));
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/views/index.html");
});

app.get("/authenticate", (req, res) => {
  const sentState = Math.random().toString(36).substr(2, 9);
  const params = {
    client_id: process.env.CLIENT_ID,
    response_type: "code",
    state: sentState,
    redirect_uri: process.env.REDIRECT_URI,
    duration: "permanent",
    scope: "identity history",
  };
  const query = new URLSearchParams(params).toString();

  res.cookie("sentState", sentState, { maxAge: 1000 * 60 * 5 });
  res.redirect(`https://www.reddit.com/api/v1/authorize?${query}`);
});

app.get("/callback", async (req, res) => {
  const { code, state } = req.query;
  const { sentState } = req.signedCookies;
  console.log(sentState)
  if (state !== sentState) return res.status(422).send("Incorrect state sent.");

  const data = await reddit.getToken(code);
  if (data.error) return res.status(500).send("Failed to retrieve token.");
  res.cookie("username", data.username, { maxAge: 1000 * 60 * 5 });
  res.cookie("access_token", data.access_token, { maxAge: 1000 * 60 * 5 });
  res.cookie("refresh_token", data.refresh_token, { maxAge: 1000 * 60 * 5 });
  res.redirect("/");
});

app.post("/refreshToken", async (req, res) => {
  const { refresh_token } = req.body;
  const data = await reddit.refreshToken(refresh_token);
  res.send(data);
});

app.post("/getComments", async (req, res) => {
  const { username, access_token } = req.body;
  const data = await reddit.getComments(username, access_token);
  res.send(data);
});

app.post("/getSubmissions", async (req, res) => {
  const { username, access_token } = req.body;
  const data = await reddit.getSubmissions(username, access_token);
  res.send(data);
});

const listener = app.listen(process.env.PORT, () => {
  console.log("Your app is listening on port " + listener.address().port);
});
