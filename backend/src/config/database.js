import mysql from "mysql2/promise";

import { env } from "./env.js";

//* Tạo connection pool để tái sử dụng kết nối MySQL
const pool = mysql.createPool({
	host: env.db.host,
	port: env.db.port,
	user: env.db.user,
	password: env.db.password,
	database: env.db.name,

	waitForConnections: true,
	connectionLimit: 10,
	queueLimit: 0,
	enableKeepAlive: true,
	keepAliveInitialDelay: 0,

	timezone: "+07:00",
	charset: "utf8mb4",
});

export const testConnection = async () => {
	try {
		const connection = await pool.getConnection();
		console.log("Kết nối cơ sở dữ liệu MySQL thành công!");
		connection.release();
		return true;
	} catch (error) {
		console.log("Lỗi kết nối cơ sở dữ liệu MySQL: ", error.message);
		return false;
	}
};

export default pool;
