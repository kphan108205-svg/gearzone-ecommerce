import { GoogleGenAI } from "@google/genai";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

class AIService {
	constructor() {
		this.apiKey = env.gemini.apiKey;
		this.cacheTime = 0;
		this.cachedProductContext = "";
		this.cachedProductList = [];

		//* Danh sách các model Flash tốc độ cao ưu tiên thử
		this.modelsToTry = [
			"gemini-3.1-flash-lite",
			"gemini-2.5-flash-lite",
			"gemini-3.5-flash-lite",
			"gemini-3.6-flash",
		];
	}

	//* Lấy dữ liệu sản phẩm từ MySQL làm tri thức nền (Context Injection)
	async getStoreContext() {
		const now = Date.now();

		//* Nếu cache chưa quá 3 phút thì dừng lại cache
		if (this.cachedProductContext && now - this.cacheTime < 3 * 60 * 1000) {
			return {
				contextText: this.cachedProductContext,
				products: this.cachedProductList,
			};
		}

		try {
			const [rows] = await pool.query(`
				SELECT 
					p.id, p.name, p.slug, p.price, p.original_price, p.stock_quantity,
					p.specifications,
					c.name AS category_name, c.slug AS category_slug,
					b.name AS brand_name,
					pi.image_url AS thumbnail
				FROM products p
				JOIN categories c ON p.category_id = c.id
				JOIN brands b ON p.brand_id = b.id
				LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
				WHERE p.status = 1 AND p.stock_quantity > 0
				ORDER BY p.id ASC
			`);

			this.cachedProductList = rows;

			//* Chuyển đổi dữ liệu bảng thành dạng văn bản ngắn gọn tối ưu
			const lines = rows.map((p) => {
				let specStr = "";
				try {
					const specs =
						typeof p.specifications === "string"
							? JSON.parse(p.specifications || "{}")
							: p.specifications || {};

					specStr = Object.entries(specs)
						.map(([k, v]) => `${k.toUpperCase()}: ${v}`)
						.join(", ");
				} catch {
					specStr = "";
				}

				const priceFormatted = Number(p.price).toLocaleString("vi-VN") + "đ";
				const stockStatus =
					p.stock_quantity > 0
						? `Còn hàng (${p.stock_quantity} chiếc)`
						: "Hết hàng";

				return `- [ID: ${p.id}] ${p.name} (Slug: ${p.slug}) | Danh mục: ${p.category_name} | Hãng: ${p.brand_name} | Giá: ${priceFormatted} | Tình trạng: ${stockStatus} ${specStr ? `| Cấu hình: ${specStr}` : ""}`;
			});

			this.cachedProductContext = lines.join("\n");
			this.cacheTime = now;

			return {
				contextText: this.cachedProductContext,
				products: this.cachedProductList,
			};
		} catch (error) {
			console.log("Lỗi khi nạp dữ liệu sản phẩm cho AI:", error);
			return {
				contextText: "",
				products: [],
			};
		}
	}

	//* Xử lý hội thoại với Gemini LLM
	async chat({ message, history = [] }) {
		if (!this.apiKey) {
			throw new AppError(
				"Hệ thống trợ lý AI hiện đang bảo trì. Vui lòng thử lại sau!",
				503,
			);
		}

		if (!message || !message.trim()) {
			throw new AppError("Tin nhắn không được để trống!", 400);
		}

		const { contextText, products } = await this.getStoreContext();

		const systemInstruction = `
			Bạn là "GearZone AI Assistant" - Chuyên viên tư vấn công nghệ, Gaming Gear và PC thông minh, lịch sự và am hiểu sâu sắc của cửa hàng công nghệ GearZone.
			DƯỚI ĐÂY LÀ DANH MỤC SẢN PHẨM HIỆN CÓ THỰC TẾ TRONG KHO CỦA GEARZONE: ${contextText}
			CHÍNH SÁCH BÁN HÀNG CỦA GEARZONE:
			- Vận chuyển: Miễn phí vận chuyển cho đơn hàng từ 5.000.000đ trở lên. Đơn dưới 5 triệu phí ship đồng giá 40.000đ toàn quốc.
			- Phương thức thanh toán: Hỗ trợ 2 phương thức: COD (thanh toán tiền mặt khi nhận hàng) và Chuyển khoản VietQR tự động qua PayOS (quét mã QR ngân hàng thanh toán tức thì).
			- Bảo hành & Đổi trả: Cam kết sản phẩm chính hãng 100%, bảo hành theo tiêu chuẩn nhà sản xuất, hỗ trợ 1 đổi 1 trong vòng 7 ngày nếu có lỗi từ nhà sản xuất.
			- Thời gian làm việc: 8:00 - 21:00 hàng ngày. Hotline tư vấn: 1900.5301.
			QUY TẮC BẮT BUỘC KHI TRẢ LỜI KHÁCH HÀNG:
			1. Luôn xưng hô thân thiện, lịch sự (xưng "mình" hoặc "GearZone", gọi khách là "bạn" hoặc "anh/chị").
			2. Bám sát câu hỏi: Tư vấn cấu hình, linh kiện theo đúng khoảng ngân sách và mục đích sử dụng (chơi game, làm đồ họa, văn phòng,...).
			3. Độ chính xác cao: Chỉ tư vấn và báo giá các sản phẩm THỰC SỰ CÓ trong danh sách trên. Báo đúng giá và tình trạng còn hàng. Tuyệt đối không bịa đặt sản phẩm không tồn tại trong danh mục.
			4. Kèm đường dẫn sản phẩm: Khi nhắc đến hoặc gợi ý bất kỳ sản phẩm nào, BẮT BUỘC viết dưới dạng link Markdown: [Tên sản phẩm](/products/slug-san-pham) để khách hàng có thể click vào xem ngay! Ví dụ: [Laptop MSI Raider GE78 HX 14V](/products/laptop-msi-raider-ge78-hx-14v).
			5. Nếu khách hỏi sản phẩm hoặc danh mục mà shop không có: Lịch sự thông báo shop hiện chưa kinh doanh món này, sau đó khéo léo gợi ý sản phẩm thay thế tương đương đang có trong kho.
			6. Trình bày ngắn gọn, súc tích, gạch đầu dòng rõ ràng, in đậm tên máy và giá tiền. Tránh viết một đoạn văn quá dài gây khó đọc.
		`;

		//* Khởi tạo Gemini client (@google/genai)
		const ai = new GoogleGenAI({ apiKey: this.apiKey });

		//* Format tối đa 6 tin nhắn gần nhất để AI hiểu ngữ cảnh trước đó
		const formattedContents = [];
		if (Array.isArray(history) && history.length > 0) {
			const recentHistory = history.slice(-6);
			for (const item of recentHistory) {
				const role = item.role === "user" ? "user" : "model";
				const text = item.text || item.content || item.message || "";
				if (text.trim()) {
					formattedContents.push({
						role,
						parts: [{ text: text.trim() }],
					});
				}
			}
		}

		//* Thêm tin nhắn hiện tại của người dùng
		formattedContents.push({
			role: "user",
			parts: [{ text: message.trim() }],
		});

		let replyText = "";
		let lastError = null;

		//* Thử lần lượt các model Flash
		for (const modelName of this.modelsToTry) {
			try {
				const response = await ai.models.generateContent({
					model: modelName,
					contents: formattedContents,
					config: {
						systemInstruction,
						temperature: 0.7,
						maxOutputTokens: 1000,
					},
				});
				replyText = response.text;
				if (replyText) break;
			} catch (err) {
				console.warn(`Thử model ${modelName} không thành công:`, err.message);
				lastError = err;
			}
		}

		if (!replyText) {
			console.error("Tất cả các model Gemini đều báo lỗi:", lastError);
			throw new AppError(
				"Hệ thống trợ lý AI đang bận xử lý hoặc kết nối mạng bị gián đoạn. Vui lòng thử lại sau giây lát!",
				503,
			);
		}

		//* Tự động tìm các sản phẩm được AI nhắc đến để gửi kèm thẻ sản phẩm (Product Card)
		const matchedProducts = [];
		const lowerReply = replyText.toLowerCase();
		for (const p of products) {
			if (
				lowerReply.includes(p.slug.toLowerCase()) ||
				lowerReply.includes(p.name.toLowerCase())
			) {
				matchedProducts.push({
					id: p.id,
					name: p.name,
					slug: p.slug,
					price: Number(p.price),
					original_price: Number(p.original_price),
					category_name: p.category_name,
					brand_name: p.brand_name,
					thumbnail: p.thumbnail,
					stock_quantity: p.stock_quantity,
				});
				if (matchedProducts.length >= 3) break;
			}
		}
		return {
			reply: replyText,
			suggested_products: matchedProducts,
		};
	}
}

export default new AIService();
