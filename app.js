import { readFile } from "fs/promises";
import { createServer } from "http";
import crypto from "crypto";
import path from "path";
import { writeFile } from "fs/promises";
import { json } from "stream/consumers";

const DATA_FILE = path.join("data", "links.json");

const loadLinks = async() => {
    try{
        const data = await readFile(DATA_FILE, "utf-8");
        return JSON.parse(data);
    } catch(error) {
        if(error.code === "ENOENT") {
            await writeFile(DATA_FILE, JSON.stringify({}));
            return{};
        }
        throw error;
    }
}

const saveLinks = async(links) => {
    await writeFile(DATA_FILE, JSON.stringify(links));
}

const server = createServer(async (req, res) => {
    console.log(req.url);

    if (req.method === "GET") {
        if (req.url === "/") {
            try {
                const data = await readFile(path.join("public", "index.html"));
                res.writeHead(200, {"Content-Type": "text/html"});
                res.end(data);
            } catch {
                res.writeHead(404, {"Content-Type": "text/html"});
                res.end("404 page not found");
            }
        } else if(req.url === "/links") {
            const links = await loadLinks();
            res.writeHead(200, {"Content-Type": "application/json"});
            return res.end(JSON.stringify(links));
        } else {
            const links = await loadLinks();
            const shortCode = req.url.slice(1);

            if(links[shortCode]){
                res.writeHead(302, {location: links[shortCode]});
                return res.end();
            }

            res.writeHead(404, {"Content-Type": "text/html"});
            return res.end("404 page not found");

        }
    }

    if(req.method === "POST" && req.url === "/shorten") {

        const links = await loadLinks();

        let body = "";
        req.on("data", (chunk) => body += chunk);
        req.on("end", async() => {
            console.log(body);
            const { url, shortCode } = JSON.parse(body);

            if(!url){
                res.writeHead(404, {"Content-Type": "text/plain"});
                return res.end("URL is required");
            }

            const finalShortCode = shortCode || crypto.randomBytes(4).toString("hex");

            if(links[finalShortCode]) {
               res.writeHead(404, {"Content-Type": "text/plain"});
               return res.end("Short code already exists. Please Choose another."); 
            }

            links[finalShortCode] = url;
            await saveLinks(links);

            res.writeHead(200, {"Content-Type": "application/json"});
            res.end(JSON.stringify({success: true, shortCode: finalShortCode }));

        })
    }
})

const PORT = process.env.PORT || 3002;
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});