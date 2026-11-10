import dotenv from "dotenv";

dotenv.config();

const requiredVariables = [
	"DB_HOST",
	"DB_NAME",
	"DB_USER",
	"JWT_SECRET",
	"GOOGLE_CLIENT_ID",
];

for (const variable of requiredVariables) {
	if (!process.env[variable]) {
		throw new Error(`Thiếu biến môi trường: ${variable}`);
	}
}

//* Export object cấu hình dùng chung cho toàn bộ ứng dụng
export const env = {
	nodeEnv: process.env.NODE_ENV ?? "development",
	port: Number(process.env.PORT ?? 5000),

	db: {
		host: process.env.DB_HOST,
		port: Number(process.env.DB_PORT ?? 3306),
		name: process.env.DB_NAME,
		user: process.env.DB_USER,
		password: process.env.DB_PASSWORD ?? "",
	},

	jwt: {
		secret: process.env.JWT_SECRET,
		expiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
	},

	google: {
		clientId: process.env.GOOGLE_CLIENT_ID,
		clientSecret: process.env.GOOGLE_CLIENT_SECRET,
	},

	corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",

	gemini: {
		apiKey: process.env.GEMINI_API_KEY ?? "",
	},

	payos: {
		clientId: process.env.PAYOS_CLIENT_ID ?? "",
		apiKey: process.env.PAYOS_API_KEY ?? "",
		checksumKey: process.env.PAYOS_CHECKSUM_KEY ?? "",
	},

	mail: {
		host: process.env.SMTP_HOST ?? "smtp.gmail.com",
		port: Number(process.env.SMTP_PORT ?? 587),
		user: process.env.SMTP_USER ?? "",
		pass: process.env.SMTP_PASS ?? "",
		from: process.env.SMTP_FROM ?? "GearZone <no-reply@gearzone.vn>",
	},
};
