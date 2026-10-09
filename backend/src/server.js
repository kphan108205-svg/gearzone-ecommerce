import http from "http";
import app from "./app.js";
import { env } from "./config/env.js";
import { testConnection } from "./config/database.js";
import { initSocket } from "./socket/index.js";

async function startServer() {
	try {
		const isDBConnected = await testConnection();
		if (!isDBConnected) {
			console.error("Không thể kết nối Database. Hủy khởi động Server!");
			process.exit(1);
		}

		const httpServer = http.createServer(app);

		initSocket(httpServer);

		httpServer.listen(env.port, () => {
			console.log(`Server đang chạy ở http://localhost:${env.port}`);
		});
	} catch (error) {
		console.error("Lỗi khởi động Server: ", error.message);
		process.exit(1);
	}
}

startServer();
