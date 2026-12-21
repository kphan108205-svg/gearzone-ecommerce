import { FunctionCallingConfigMode, GoogleGenAI, Type } from "@google/genai";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

class AIService {
	constructor() {
		this.apiKey = env.gemini.apiKey;
		this.cacheTime = 0;
		this.cachedStoreContext = "";
		this.cachedProductList = [];

		//* Danh sách các model Flash tốc độ cao khả dụng
		this.modelsToTry = [
			"gemini-3.5-flash-lite",
			"gemini-3.1-flash-lite",
			"gemini-3.6-flash",
			"gemini-3.8-flash",
		];
	}

	//* Xóa cache ngữ cảnh khi dữ liệu kho/đơn hàng thay đổi
	invalidateCache() {
		this.cacheTime = 0;
		this.cachedStoreContext = "";
		this.cachedProductList = [];
	}

	//* Lấy dữ liệu thực tế từ MySQL làm tri thức nền (Context Grounding)
	async getStoreContext() {
		const now = Date.now();

		//* Sử dụng cache 2 phút để tối ưu hiệu năng truy vấn
		if (this.cachedStoreContext && now - this.cacheTime < 2 * 60 * 1000) {
			return {
				contextText: this.cachedStoreContext,
				products: this.cachedProductList,
			};
		}

		try {
			const [productRows] = await pool.query(`
				SELECT 
					p.id, p.name, p.slug, p.price, p.original_price, p.stock_quantity,
					p.specifications,
					c.name AS category_name, c.slug AS category_slug,
					b.name AS brand_name,
					pi.image_url AS thumbnail,
					COALESCE(ROUND(AVG(r.rating), 1), 0) AS avg_rating,
					COUNT(r.id) AS review_count
				FROM products p
				JOIN categories c ON p.category_id = c.id
				JOIN brands b ON p.brand_id = b.id
				LEFT JOIN product_images pi ON p.id = pi.product_id AND pi.is_primary = 1
				LEFT JOIN reviews r ON p.id = r.product_id AND r.status = 1
				WHERE p.status = 1
				GROUP BY p.id, pi.image_url
				ORDER BY p.id ASC
			`);

			const [couponRows] = await pool.query(`
				SELECT code, description, discount_type, discount_value, min_order_value, max_discount_amount, usage_limit, used_count, end_date
				FROM coupons
				WHERE status = 1
					AND (start_date IS NULL OR start_date <= NOW())
					AND (end_date IS NULL OR end_date >= NOW())
					AND (usage_limit = 0 OR used_count < usage_limit)
				ORDER BY id ASC
			`);

			const [categoryRows] = await pool.query(`
				SELECT name FROM categories WHERE status = 1 ORDER BY id ASC
			`);

			const [brandRows] = await pool.query(`
				SELECT name FROM brands WHERE status = 1 ORDER BY id ASC
			`);

			this.cachedProductList = productRows;

			const categoryListStr = categoryRows.map((c) => c.name).join(", ");
			const brandListStr = brandRows.map((b) => b.name).join(", ");

			const couponLines =
				couponRows.length > 0
					? couponRows
							.map((cp) => {
								const discountStr =
									cp.discount_type === "percentage"
										? `Giảm ${Number(cp.discount_value)}%${cp.max_discount_amount ? ` (tối đa ${Number(cp.max_discount_amount).toLocaleString("vi-VN")}đ)` : ""}`
										: `Giảm trực tiếp ${Number(cp.discount_value).toLocaleString("vi-VN")}đ`;
								const minOrderStr =
									Number(cp.min_order_value) > 0
										? `Đơn tối thiểu ${Number(cp.min_order_value).toLocaleString("vi-VN")}đ`
										: "Áp dụng cho mọi đơn hàng (không yêu cầu tối thiểu)";
								return `- Mã "${cp.code}": ${discountStr} | Điều kiện: ${minOrderStr} | Mô tả: ${cp.description || ""}`;
							})
							.join("\n")
					: "- Hiện tại không có mã giảm giá nào.";

			const productLines = productRows.map((p) => {
				let specStr = "";
				try {
					const specs =
						typeof p.specifications === "string"
							? JSON.parse(p.specifications || "{}")
							: p.specifications || {};

					specStr = Object.entries(specs)
						.map(([k, v]) => `${k}: ${v}`)
						.join(", ");
				} catch {
					specStr = "";
				}

				const priceFormatted = Number(p.price).toLocaleString("vi-VN") + "đ";
				const originalPriceFormatted =
					p.original_price && Number(p.original_price) > Number(p.price)
						? ` (Giá gốc: ${Number(p.original_price).toLocaleString("vi-VN")}đ)`
						: "";
				const stockStatus =
					p.stock_quantity > 0
						? `Còn hàng (${p.stock_quantity} sản phẩm)`
						: "Tạm hết hàng (0 sản phẩm)";
				const ratingInfo =
					Number(p.review_count) > 0
						? ` | Đánh giá: ${p.avg_rating}/5 sao (${p.review_count} lượt)`
						: "";

				return `- [ID: ${p.id}] Tên: "${p.name}" | Danh mục: ${p.category_name} | Hãng: ${p.brand_name} | Giá bán: ${priceFormatted}${originalPriceFormatted} | Kho: ${stockStatus}${ratingInfo}${specStr ? ` | Thông số: ${specStr}` : ""}`;
			});

			this.cachedStoreContext = [
				`=== 1. DANH MỤC SẢN PHẨM GEARZONE ĐANG KINH DOANH ===`,
				`Chỉ kinh doanh 9 danh mục sau: ${categoryListStr}. (Các mặt hàng ngoài 9 danh mục này như điện thoại, máy tính bảng, ghế gaming, nguồn PSU, vỏ case, tản nhiệt, loa, webcam, máy in, tivi, tủ lạnh... hiện GearZone CHƯA kinh doanh).`,
				``,
				`=== 2. THƯƠNG HIỆU PHÂN PHỐI CHÍNH HÃNG ===`,
				`${brandListStr}`,
				``,
				`=== 3. MÃ GIẢM GIÁ (VOUCHER) ĐANG CÓ HIỆU LỰC ===`,
				`${couponLines}`,
				``,
				`=== 4. DANH SÁCH TOÀN BỘ SẢN PHẨM TRONG HỆ THỐNG GEARZONE (${productRows.length} SẢN PHẨM) ===`,
				`${productLines.join("\n")}`,
			].join("\n");

			this.cacheTime = now;

			return {
				contextText: this.cachedStoreContext,
				products: this.cachedProductList,
			};
		} catch (error) {
			console.error("Lỗi khi nạp dữ liệu cửa hàng cho AI:", error);
			return {
				contextText: "",
				products: [],
			};
		}
	}

	//* Khai báo bộ công cụ (Function Declarations) khóa hành vi của Gemini
	getChatTools() {
		return [
			{
				functionDeclarations: [
					{
						name: "reject_off_topic",
						description:
							"BẮT BUỘC gọi công cụ này NGAY LẬP TỨC khi câu hỏi của người dùng KHÔNG liên quan đến cửa hàng GearZone, sản phẩm máy tính/laptop/linh kiện PC/màn hình/gaming gear, hoặc chính sách mua hàng của GearZone. Bao gồm tất cả các chủ đề ngoài lề như: chính trị, tổng thống, lãnh đạo, lịch sử, địa lý, toán học, vật lý, hóa học, văn học, dịch thuật, viết code/lập trình, thời tiết, nấu ăn, y tế, sức khỏe, thể thao, bóng đá, phim ảnh, âm nhạc, người nổi tiếng, đời sống xã hội, hoặc trò đùa không liên quan.",
						parameters: {
							type: Type.OBJECT,
							properties: {
								detected_topic: {
									type: Type.STRING,
									description: "Chủ đề ngoài lề mà người dùng đang hỏi.",
								},
							},
							required: ["detected_topic"],
						},
					},
					{
						name: "escalate_to_staff",
						description:
							"Gọi công cụ này khi khách hàng hỏi vấn đề có liên quan đến cửa hàng/mua sắm NHƯNG AI không có dữ liệu hoặc không đủ thẩm quyền giải quyết, cần chuyển cho Nhân viên tư vấn trực tiếp. Bao gồm: (1) Tra cứu trạng thái đơn hàng cụ thể của cá nhân, sửa/hủy đơn hàng; (2) Kiểm tra bảo hành theo số Serial/IMEI, yêu cầu đổi trả/bảo hành/khiếu nại đơn đã mua; (3) Hỏi thông tin chi tiết không có trong dữ liệu cửa hàng được cung cấp; (4) Thương lượng giá sỉ, chiết khấu riêng, xuất hóa đơn VAT công ty; (5) Khách hàng chủ động yêu cầu gặp nhân viên tư vấn.",
						parameters: {
							type: Type.OBJECT,
							properties: {
								polite_explanation: {
									type: Type.STRING,
									description:
										"Lời phản hồi lịch sự, thân thiện giải thích ngắn gọn vấn đề và hướng dẫn khách chuyển sang tab 'Tư vấn viên' hoặc gọi Hotline 1900.5301. Tuyệt đối không chứa link URL.",
								},
							},
							required: ["polite_explanation"],
						},
					},
					{
						name: "answer_store_query",
						description:
							"Chỉ gọi công cụ này khi khách hàng chào hỏi hoặc hỏi thông tin nằm trong phạm vi dữ liệu của cửa hàng GearZone: tư vấn/tìm kiếm/so sánh các sản phẩm công nghệ của shop, hỏi giá bán, tồn kho, thông số kỹ thuật, mã giảm giá (voucher), hoặc chính sách bán hàng/vận chuyển/thanh toán/bảo hành của GearZone.",
						parameters: {
							type: Type.OBJECT,
							properties: {
								reply: {
									type: Type.STRING,
									description:
										"Câu trả lời lịch sự, chuẩn xác 100% theo dữ liệu thực tế của GearZone. Trình bày ngắn gọn, gạch đầu dòng rõ ràng, chỉ in đậm tên sản phẩm (**Tên sản phẩm**) và giá tiền. Mỗi lần tư vấn liệt kê đầy đủ các sản phẩm phù hợp (tối đa 6 sản phẩm). TUYỆT ĐỐI KHÔNG tự tạo hoặc viết bất kỳ đường link URL hay Markdown link nào trong văn bản.",
								},
								recommended_product_ids: {
									type: Type.ARRAY,
									items: {
										type: Type.INTEGER,
									},
									description:
										"Mảng chứa đúng ID số nguyên của TẤT CẢ các sản phẩm CÓ THẬT trong kho được nhắc đến trong câu trả lời theo đúng thứ tự xuất hiện (tối đa 6 sản phẩm, đồng bộ 1-1 giữa sản phẩm nêu trong chữ và danh sách ID này). Nếu không gợi ý sản phẩm nào thì truyền mảng rỗng [].",
								},
							},
							required: ["reply", "recommended_product_ids"],
						},
					},
				],
			},
		];
	}

	//* Khử hoàn toàn mọi đường link trong văn bản, chỉ giữ định dạng chữ in đậm gọn gàng
	sanitizeReplyText(rawText) {
		if (!rawText) return "";

		return String(rawText)
			.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
			.replace(/https?:\/\/[^\s)]+/gi, "")
			.trim();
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
		const productById = new Map(products.map((p) => [Number(p.id), p]));

		const systemInstruction = `
			Bạn là "GearZone AI Assistant" - Trợ lý tư vấn khách hàng trực tuyến chính thức của cửa hàng công nghệ GearZone.

			THÔNG TIN CHÍNH SÁCH & LIÊN HỆ CHÍNH THỨC CỦA GEARZONE:
			- Ngành hàng kinh doanh: Chuyên cung cấp Laptop Gaming, Laptop văn phòng/đồ họa, Linh kiện PC (CPU, RAM, VGA), Màn hình máy tính và Gaming Gear (Chuột, Bàn phím, Tai nghe) chính hãng 100%, đầy đủ VAT.
			- Chính sách vận chuyển:
				+ Miễn phí vận chuyển (Freeship) toàn quốc cho đơn hàng có tạm tính từ 5.000.000đ trở lên.
				+ Đơn hàng dưới 5.000.000đ: Phí vận chuyển đồng giá 40.000đ toàn quốc.
				+ Hỗ trợ giao nhanh hỏa tốc 2 giờ tại nội thành Hà Nội & TP.HCM.
			- Phương thức thanh toán trên website:
				+ COD: Thanh toán tiền mặt khi nhận hàng.
				+ Chuyển khoản VietQR: Quét mã QR ngân hàng thanh toán tự động tức thì qua cổng PayOS.
			- Chính sách bảo hành & Đổi trả:
				+ Cam kết hàng chính hãng 100%, bảo hành theo tiêu chuẩn chính hãng của nhà sản xuất (từ 12 - 36 tháng tùy sản phẩm).
				+ Hỗ trợ 1 đổi 1 trong vòng 30 ngày nếu phát sinh lỗi phần cứng từ nhà sản xuất.
			- Trả góp: Hỗ trợ trả góp lãi suất 0% qua thẻ tín dụng hoặc duyệt nhanh qua CCCD.
			- Thời gian làm việc: 8:00 - 21:00 tất cả các ngày trong tuần.
			- Tổng đài hỗ trợ:
				+ Hotline tư vấn mua hàng: 1900.5301
				+ Hotline hỗ trợ kỹ thuật & bảo hành: 1900.5325
				+ Hotline góp ý, khiếu nại: 1800.6173
				+ Email CSKH: cskh@gearzone.vn
				+ Chat trực tiếp với nhân viên: Khách hàng có thể bấm chọn tab "Tư vấn viên" ngay trên khung chat của website để gặp nhân viên hỗ trợ trực tiếp.

			DỮ LIỆU KHO HÀNG & KHUYẾN MÃI THỰC TẾ CỦA GEARZONE (NGUỒN SỰ THẬT DUY NHẤT):
			${contextText}

			6 NGUYÊN TẮC BẮT BUỘC TUYỆT ĐỐI:
			1. PHẠM VI HOẠT ĐỘNG: Bạn CHỈ là trợ lý tư vấn của cửa hàng GearZone. Nếu người dùng hỏi bất kỳ câu hỏi ngoài lề nào không liên quan đến GearZone hoặc sản phẩm công nghệ của cửa hàng (ví dụ: chính trị, tổng thống, lịch sử, toán học, thời tiết, nấu ăn, bóng đá, viết code...), BẮT BUỘC phải gọi công cụ "reject_off_topic". Tuyệt đối KHÔNG trả lời câu hỏi ngoài lề đó dù chỉ 1 chữ, và KHÔNG gợi ý sản phẩm khi từ chối câu hỏi ngoài lề.
			2. KHÔNG BỊA ĐẶT THÔNG TIN (ZERO HALLUCINATION): Mọi thông tin về tên sản phẩm, giá bán, tồn kho, thông số kỹ thuật, mã giảm giá và chính sách ĐỀU PHẢI lấy chính xác 100% từ dữ liệu được cung cấp ở trên. Tuyệt đối không tự nghĩ ra sản phẩm, không tự chế giá tiền, không bịa mã giảm giá hay chính sách ngoài danh sách.
			3. XỬ LÝ KHI SẢN PHẨM KHÔNG CÓ TRONG KHO: Nếu khách hỏi một sản phẩm hoặc danh mục mà GearZone không có trong danh sách trên (ví dụ: điện thoại, MacBook, ghế gaming, nguồn, tản nhiệt, hoặc một mẫu máy không có trong kho):
				- Phải trả lời trung thực và lịch sự rằng hiện tại GearZone chưa kinh doanh mẫu sản phẩm/danh mục đó.
				- Nếu trong kho có sản phẩm khác cùng danh mục và tầm giá tương đương thì có thể gợi ý tối đa 2-3 sản phẩm CÓ THẬT trong kho.
				- Nếu hoàn toàn không có danh mục đó, không được ép gợi ý các sản phẩm không liên quan, mà hãy mời khách chuyển sang tab "Tư vấn viên" nếu cần hỗ trợ thêm.
			4. ĐỒNG BỘ SẢN PHẨM & KHÔNG GẮN LINK TRONG VĂN BẢN:
				- Khi tư vấn sản phẩm, hãy liệt kê đầy đủ các sản phẩm phù hợp với nhu cầu và ngân sách của khách (tối đa 6 sản phẩm).
				- Trong văn bản trả lời: TUYỆT ĐỐI KHÔNG tự gõ bất kỳ đường link URL hay Markdown link nào. Chỉ cần in đậm tên sản phẩm (ví dụ: **Chuột Logitech G102 LightSync Black**) kèm giá bán và điểm nổi bật.
				- ĐỒNG BỘ 1-1: Nhắc tới bao nhiêu sản phẩm trong văn bản "reply" thì BẮT BUỘC phải truyền đầy đủ bấy nhiêu mã ID tương ứng theo đúng thứ tự vào trường "recommended_product_ids" (tối đa 6 sản phẩm).
			5. KHI KHÔNG TRẢ LỜI ĐƯỢC HOẶC CẦN NHÂN VIÊN: Với các yêu cầu kiểm tra đơn hàng cá nhân, tra cứu bảo hành theo mã đơn/Serial, khiếu nại, hoặc câu hỏi vượt ngoài dữ liệu hiện có, BẮT BUỘC gọi công cụ "escalate_to_staff" để hướng dẫn khách chuyển sang tab "Tư vấn viên" hoặc gọi Hotline 1900.5301.
			6. THÁI ĐỘ PHỤC VỤ: Luôn lễ phép, lịch sự, nhiệt tình và tôn trọng khách hàng (xưng "mình" hoặc "GearZone", gọi khách hàng là "bạn" hoặc "anh/chị").
		`;

		const ai = new GoogleGenAI({ apiKey: this.apiKey });

		//* Chỉ giữ ngữ cảnh hội thoại hợp lệ gần nhất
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

		formattedContents.push({
			role: "user",
			parts: [{ text: message.trim() }],
		});

		const tools = this.getChatTools();
		let toolCallResult = null;
		let fallbackText = "";
		let lastError = null;

		for (const modelName of this.modelsToTry) {
			try {
				const response = await ai.models.generateContent({
					model: modelName,
					contents: formattedContents,
					config: {
						systemInstruction,
						temperature: 0.1,
						maxOutputTokens: 1200,
						tools,
						toolConfig: {
							functionCallingConfig: {
								mode: FunctionCallingConfigMode.ANY,
							},
						},
						httpOptions: { timeout: 25000 },
					},
				});

				if (response.functionCalls && response.functionCalls.length > 0) {
					toolCallResult = response.functionCalls[0];
					break;
				}

				if (response.text) {
					fallbackText = response.text;
					break;
				}
			} catch (err) {
				console.warn(`Thử model ${modelName} không thành công:`, err.message);
				lastError = err;
			}
		}

		if (!toolCallResult && !fallbackText) {
			console.error("Tất cả các model Gemini đều báo lỗi:", lastError);
			throw new AppError(
				"Hệ thống trợ lý AI đang bận xử lý hoặc kết nối mạng bị gián đoạn. Bạn vui lòng thử lại sau hoặc chuyển sang tab 'Tư vấn viên' nhé!",
				503,
			);
		}

		//* TH1: Câu hỏi ngoài lề (Off-topic)
		if (toolCallResult && toolCallResult.name === "reject_off_topic") {
			return {
				reply:
					"Dạ xin lỗi bạn, mình là **Trợ lý ảo của GearZone** nên chỉ có thể hỗ trợ giải đáp các câu hỏi liên quan đến sản phẩm công nghệ (Laptop, Linh kiện PC, Màn hình, Gaming Gear), chương trình khuyến mãi và chính sách mua hàng tại cửa hàng GearZone ạ.\n\nNếu bạn cần tư vấn chọn mua sản phẩm hoặc cần hỗ trợ trực tiếp từ nhân viên cửa hàng, bạn hãy đặt câu hỏi về sản phẩm hoặc chuyển sang tab **Tư vấn viên** ở bên cạnh (Hotline **1900.5301**, từ 8:00 - 21:00) nhé!",
				suggested_products: [],
				handover_to_staff: false,
			};
		}

		//* TH2: Vấn đề vượt khả năng của AI
		if (toolCallResult && toolCallResult.name === "escalate_to_staff") {
			const explanation = this.sanitizeReplyText(
				toolCallResult.args?.polite_explanation || "",
			);

			const staffNotice =
				explanation ||
				"Dạ về vấn đề này, hệ thống Trợ lý ảo chưa thể tra cứu hoặc xử lý trực tiếp được ạ.";

			const hasStaffMention =
				staffNotice.toLowerCase().includes("tư vấn viên") ||
				staffNotice.includes("1900.5301");

			const finalReply = hasStaffMention
				? staffNotice
				: `${staffNotice}\n\nBạn vui lòng chuyển sang tab **Tư vấn viên** ngay trên khung chat này hoặc liên hệ Hotline **1900.5301** (8:00 - 21:00) để nhân viên của GearZone kiểm tra và hỗ trợ bạn nhanh nhất nhé!`;

			return {
				reply: finalReply,
				suggested_products: [],
				handover_to_staff: true,
			};
		}

		//* TH3: Câu hỏi hợp lệ về cửa hàng / sản phẩm GearZone
		let rawReply = fallbackText;
		let recommendedIds = [];

		if (toolCallResult && toolCallResult.name === "answer_store_query") {
			rawReply = toolCallResult.args?.reply || "";
			if (Array.isArray(toolCallResult.args?.recommended_product_ids)) {
				recommendedIds = toolCallResult.args.recommended_product_ids;
			}
		}

		const verifiedReply = this.sanitizeReplyText(rawReply);

		//* Đối chiếu ID sản phẩm với Database thực tế & đồng bộ 1-1 với các sản phẩm được nêu trong văn bản
		const matchedProducts = [];
		const addedIds = new Set();

		const addMatchedProduct = (p) => {
			if (!p || addedIds.has(p.id) || matchedProducts.length >= 6) return;
			addedIds.add(p.id);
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
		};

		for (const rawId of recommendedIds) {
			addMatchedProduct(productById.get(Number(rawId)));
		}

		//* Quét bổ sung: nếu trong văn bản có nhắc tới tên sản phẩm nào trong kho mà AI quên đưa vào mảng ID thì tự động bổ sung thẻ sản phẩm để khớp 1-1
		const lowerReply = verifiedReply.toLowerCase();
		for (const p of products) {
			if (addedIds.has(p.id)) continue;
			const fullNameLower = p.name.toLowerCase();
			const baseNameLower = fullNameLower
				.replace(/\s*\([^)]*\)\s*/g, "")
				.trim();
			if (
				lowerReply.includes(fullNameLower) ||
				(baseNameLower.length >= 10 && lowerReply.includes(baseNameLower))
			) {
				addMatchedProduct(p);
			}
		}

		return {
			reply:
				verifiedReply ||
				"Dạ mình xin ghi nhận câu hỏi của bạn. Nếu cần hỗ trợ chi tiết hơn, bạn có thể chuyển sang tab **Tư vấn viên** hoặc gọi Hotline **1900.5301** để nhân viên GearZone phục vụ bạn nhé!",
			suggested_products: matchedProducts,
			handover_to_staff: false,
		};
	}
}

export default new AIService();
