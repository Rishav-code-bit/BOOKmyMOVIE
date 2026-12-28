const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const port = Number(process.env.PORT) || 4173;
const root = __dirname;
try {
  process.loadEnvFile(path.join(root, ".env"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const files = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/assets/cinema-eye-view.jpg": ["assets/cinema-eye-view.jpg", "image/jpeg"]
};
let moviesCache;
let moviesCacheExpiresAt = 0;

function sendJson(response, status, data) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  response.end(JSON.stringify(data));
}

async function getNowPlaying(response) {
  const accessToken = process.env.TMDB_READ_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;
  if (!accessToken && !apiKey) {
    sendJson(response, 503, {
      error: "TMDB is not configured. Copy .env.example to .env, add your TMDB read access token, then restart the server."
    });
    return;
  }

  if (moviesCache && Date.now() < moviesCacheExpiresAt) {
    sendJson(response, 200, moviesCache);
    return;
  }

  const url = new URL("https://api.themoviedb.org/3/movie/now_playing");
  url.searchParams.set("language", "en-IN");
  url.searchParams.set("region", "IN");
  url.searchParams.set("page", "1");
  if (apiKey) url.searchParams.set("api_key", apiKey);

  try {
    const result = await fetch(url, {
      headers: accessToken ? { Authorization: "Bearer " + accessToken } : {},
      signal: AbortSignal.timeout(10000)
    });
    const data = await result.json();
    if (!result.ok) {
      sendJson(response, 502, {
        error: data.status_message || "TMDB could not provide the now-playing list."
      });
      return;
    }
    if (!Array.isArray(data.results)) {
      sendJson(response, 502, { error: "TMDB returned an unexpected movie list." });
      return;
    }

    moviesCache = {
      page: data.page,
      dates: data.dates,
      results: data.results.slice(0, 12)
    };
    moviesCacheExpiresAt = Date.now() + 3 * 60 * 1000;
    sendJson(response, 200, moviesCache);
  } catch (error) {
    console.error("TMDB request failed:", error);
    sendJson(response, 502, { error: "Could not reach TMDB. Check the connection and try again." });
  }
}

async function handleRequest(request, response) {
  const requestUrl = new URL(request.url, "http://localhost");
  if (requestUrl.pathname === "/api/movies") {
    if (request.method !== "GET") {
      sendJson(response, 405, { error: "Only GET is supported for this endpoint." });
      return;
    }
    await getNowPlaying(response);
    return;
  }

  if (request.method !== "GET") {
    response.writeHead(405, { allow: "GET" });
    response.end("Method not allowed");
    return;
  }

  const file = files[requestUrl.pathname];
  if (!file) {
    response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  try {
    const contents = await fs.readFile(path.join(root, file[0]));
    response.writeHead(200, {
      "content-type": file[1],
      "cache-control": "no-cache"
    });
    response.end(contents);
  } catch (error) {
    console.error("Could not read " + file[0] + ":", error);
    response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    response.end("Could not load the requested file.");
  }
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    console.error("Request failed:", error);
    if (!response.headersSent) {
      sendJson(response, 500, { error: "The local server could not complete the request." });
    } else {
      response.destroy();
    }
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log("NOIR is running at http://127.0.0.1:" + port);
  if (!process.env.TMDB_READ_ACCESS_TOKEN && !process.env.TMDB_API_KEY) {
    console.log("Copy .env.example to .env and set TMDB_READ_ACCESS_TOKEN to load live movie data.");
  }
});
