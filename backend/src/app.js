import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";

import { env } from "./config/env.js";
import authRouter from "./routes/authRoutes.js";
import categoryRouter from "./routes/categoryRoutes.js";
import brandRouter from "./routes/brandRoutes.js";
import productRouter from "./routes/productRoutes.js";
import addressRouter from "./routes/addressRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import paymentMethodRouter from "./routes/paymentMethodRoutes.js";
import paymentRouter from "./routes/paymentRoutes.js";
import couponRouter from "./routes/couponRoutes.js";
import wishlistRouter from "./routes/wishlistRoutes.js";
import reviewRouter from "./routes/reviewRoutes.js";
import supplierRouter from "./routes/supplierRoutes.js";
import staffRouter from "./routes/staffRoutes.js";
import userRouter from "./routes/userRoutes.js";
import dashboardRouter from "./routes/dashboardRoutes.js";
import inventoryReceiptRouter from "./routes/inventoryReceiptRoutes.js";
import chatRouter from "./routes/chatRoutes.js";
import uploadRouter from "./routes/uploadRoutes.js";
import notificationRouter from "./routes/notificationRoutes.js";
import aiRouter from "./routes/aiRoutes.js";
import {
	notFoundHandler,
	globalErrorHandler,
} from "./middlewares/errorHandler.js";

//* Khởi tạo ứng dụng Express để phục vụ API
const app = express();

//* Cho phép frontend trên domain khác gọi API
app.use(
	cors({
		origin: env.corsOrigin,
		credentials: true,
	}),
);

//* Parse JSON body từ request để xử lý dữ liệu gửi lên dạng object
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadStaticDir = path.resolve(__dirname, "../public/uploads");

//* Phục vụ xem file tĩnh (ảnh đã upload)
app.use("/uploads", express.static(uploadStaticDir));

//* Parse dữ liệu form-urlencoded để hỗ trợ các request từ form HTML hoặc client legacy
app.use(
	express.urlencoded({
		extended: true,
	}),
);

//* Ghi log request trong môi trường development
if (env.nodeEnv === "development") {
	app.use(morgan("dev"));
}

//* Xem dữ liệu được gửi lên từ client
if (env.nodeEnv === "development") {
	app.use((req, res, next) => {
		if (req.body && Object.keys(req.body).length > 0) {
			const { password, ...safeBody } = req.body;

			console.log(
				"\nDữ liệu được gửi lên:",
				password
					? {
							...safeBody,
							password: "******",
						}
					: safeBody,
			);
		}

		next();
	});
}

//* Mount router
app.use("/api/auth", authRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/brands", brandRouter);
app.use("/api/products", productRouter);
app.use("/api/addresses", addressRouter);
app.use("/api/payment-methods", paymentMethodRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/orders", orderRouter);
app.use("/api/coupons", couponRouter);
app.use("/api/wishlists", wishlistRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/suppliers", supplierRouter);
app.use("/api/staffs", staffRouter);
app.use("/api/users", userRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/inventory-receipts", inventoryReceiptRouter);
app.use("/api/chat", chatRouter);
app.use("/api/upload", uploadRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/ai", aiRouter);

//* Health check endpoint để kiểm tra service backend hoạt động
app.get("/api/health", async (req, res) => {
	return res.status(200).json({
		status: "success",
		message: "GearZone API đang hoạt động!",
	});
});

//* Xử lý request đến route không tồn tại để trả về lỗi 404
app.use(notFoundHandler);

//* Middleware xử lý lỗi tập trung để trả response thống nhất trên toàn bộ ứng dụng
app.use(globalErrorHandler);

export default app;
