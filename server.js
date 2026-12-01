const http = require("node:http")
const fs = require("node:fs")
const path = require("node:path")
const PORT = process.env.PORT || 3000;
const API_BASE = "https://dummyjson.com";
const PUBLIC_DIR = path.join(__dirname, "public");


const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".mp3": "audio/mpeg",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon" 
};

async function mirror(res, upstreamPath, searchParams) {

    const query = searchParams.toString();
    const target = API_BASE + upstreamPath + (query ? "?" + query : "");

    try {
        const upstream = await fetch(target);
        const body = await upstream.text();
        res.writeHead(upstream.status, { "Content-Type": "application/json; charset=utf-8" });
        res.end(body);
    } catch (error) {
        console.error("Upstream request failed:", target, error.message);
        res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ message: "Could not reach the products API endpoint." }));
    }
}

function serveStatic(res, pathname) {

    const relative = pathname === "/" ? "index.html" : decodeURIComponent(pathname);
    const filePath = path.join(PUBLIC_DIR, relative);

    if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
        res.writeHead(403, { "Content-Type": "text/plain" });
        return res.end("Forbidden");
    }

    fs.readFile(filePath, function (error, data) {
        if (error) {
            res.writeHead(404, { "Content-Type": "text/plain" });
            return res.end("Not found");
        }
        const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": type });
        res.end(data);
    });
}

const server = http.createServer(function (req, res) {
    const url = new URL(req.url, "http://" + req.headers.host);
    const { pathname, searchParams } = url;

    if (req.method !== "GET") {
        res.writeHead(405, { "Content-Type": "text/plain" });
        return res.end("Method not allowed");
    }

    if (pathname === "/products" || pathname.startsWith("/products/")) {
        return mirror(res, pathname, searchParams);
    }

    if (pathname === "/categories") {
        return mirror(res, "/products/categories", searchParams);
    }

    if (pathname === "/brand") {
        const params = new URLSearchParams({ limit: "0", select: "title,brand" });
        searchParams.forEach(function (value, key) { params.set(key, value); });
        return mirror(res, "/products", params);
    }

    return serveStatic(res, pathname);
});

server.listen(PORT, function () {
    console.log("LAB 5 - Backend running at http://localhost:" + PORT);
});