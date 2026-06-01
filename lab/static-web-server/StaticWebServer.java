import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;

public class StaticWebServer {

    private static final int PORT = 8080;
    private static final Path WEB_ROOT = Paths.get("web");

    private static final Map<String, String> MIME_TYPES = new HashMap<String, String>();
    static {
        MIME_TYPES.put("html", "text/html");
        MIME_TYPES.put("css",  "text/css");
        MIME_TYPES.put("js",   "application/javascript");
        MIME_TYPES.put("json", "application/json");
        MIME_TYPES.put("png",  "image/png");
        MIME_TYPES.put("jpg",  "image/jpeg");
        MIME_TYPES.put("svg",  "image/svg+xml");
        MIME_TYPES.put("wasm", "application/wasm");
    }

    public static void main(String[] args) throws Exception {

        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);
        server.createContext("/", StaticWebServer::handleRequest);
        server.setExecutor(null);
        server.start();

        System.out.println("✅ Static server running at http://localhost:" + PORT);
    }

    private static void handleRequest(HttpExchange exchange) throws IOException {

        String uriPath = exchange.getRequestURI().getPath();

        if (uriPath.equals("/")) {
            uriPath = "/index.html";
        }

        Path filePath = WEB_ROOT.resolve(uriPath.substring(1)).normalize();

        // Prevent directory traversal
        if (!filePath.startsWith(WEB_ROOT) || !Files.exists(filePath)) {
            send404(exchange);
            return;
        }

        byte[] data = Files.readAllBytes(filePath);
        String contentType = guessMimeType(filePath);

        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.getResponseHeaders().set("Cache-Control", "no-cache");

        exchange.sendResponseHeaders(200, data.length);
        OutputStream os = exchange.getResponseBody();
        os.write(data);
        os.close();
    }

    private static String guessMimeType(Path file) {
        String name = file.getFileName().toString();
        int dot = name.lastIndexOf('.');
        if (dot == -1) return "application/octet-stream";

        String ext = name.substring(dot + 1).toLowerCase();
        String type = MIME_TYPES.get(ext);
        return type != null ? type : "application/octet-stream";
    }

    private static void send404(HttpExchange exchange) throws IOException {
        String msg = "404 Not Found";
        exchange.sendResponseHeaders(404, msg.length());
        exchange.getResponseBody().write(msg.getBytes());
        exchange.close();
    }
}
