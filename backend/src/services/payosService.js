import { PayOS } from "@payos/node";

import pool from "../config/database.js";
import { env } from "../config/env.js";
import AppError from "../utils/AppError.js";

class PayosService {
	constructor() {
		this.payOS = new PayOS({
			clientId: env.payos.clientId,
			apiKey: env.payos.apiKey,
			checksumKey: env.payos.checksumKey,
		});
	}

	//* Tạo liên kết thanh toán PayOS
	async createPaymentLink({ orderId, orderCode, amount, items = [] }) {
		try {
			const description = `GZ DH${orderId}`.slice(0, 25);
			const returnUrl = `${env.corsOrigin}/orders?orderId=${orderId}`;
			const cancelUrl = `${env.corsOrigin}/orders?cancel=true`;

			const paymentData = {
				orderCode: Number(orderCode),
				amount: Math.round(Number(amount)),
				description,
				returnUrl,
				cancelUrl,
			};

			if (items.length > 0) {
				paymentData.items = items.map((it) => ({
					name: (it.name || `Sản phẩm ${it.product_id}`).slice(0, 50),
					quantity: Number(it.quantity),
					price: Math.round(Number(it.price)),
				}));
			}

			const paymentLinkResponse =
				await this.payOS.paymentRequests.create(paymentData);

			return paymentLinkResponse;
		} catch (error) {
			console.error("[PayOS Error] createPaymentLink:", error.message || error);
			throw new AppError(
				"Không thể khởi tạo giao dịch thanh toán online. Vui lòng thử lại sau!",
				500,
			);
		}
	}

	//* Tra cứu thông tin thanh toán
	async getPaymentLinkInfo(orderCode) {
		try {
			const paymentLinkInfo = await this.payOS.paymentRequests.get(
				Number(orderCode),
			);

			return paymentLinkInfo;
		} catch (error) {
			console.error(
				"[PayOS Error] getPaymentLinkInfo:",
				error.message || error,
			);
			throw new AppError(
				"Không thể tra cứu thông tin thanh toán từ ngân hàng. Vui lòng thử lại sau!",
				500,
			);
		}
	}

	//* Xác thực chữ ký số webhook chống giả mạo
	async verifyWebhookData(webhookBody) {
		try {
			const verifiedData = await this.payOS.webhooks.verify(webhookBody);
			return verifiedData;
		} catch (error) {
			console.error("[PayOS Error] verifyWebhookData:", error.message || error);
			throw new AppError("Xác thực dữ liệu thanh toán không hợp lệ!", 400);
		}
	}

	//* Xử lý nghiệp vụ Webhook nhận tiền (xác thực và cập nhật Database)
	async processWebhook(webhookBody) {
		const verifiedData = await this.verifyWebhookData(webhookBody);
		if (
			verifiedData.description === "Ma giao dich thu nghiem" ||
			Number(verifiedData.orderCode) === 123
		) {
			return { isTest: true };
		}

		const orderCode = Number(verifiedData.orderCode);
		const [[order]] = await pool.execute(
			"SELECT id, status, payment_status FROM orders WHERE payos_order_code = ?",
			[orderCode],
		);

		if (!order) {
			console.warn(
				`[PayOS Webhook] Không tìm thấy đơn hàng với orderCode: ${orderCode}`,
			);
			return { isTest: false, found: false };
		}

		if (verifiedData.code === "00") {
			await pool.execute(
				`
					UPDATE orders 
					SET payment_status = 'paid',
						status = CASE WHEN status = 'pending' THEN 'processing' ELSE status END,
						updated_at = NOW()
					WHERE id = ?
				`,
				[order.id],
			);
			console.log(
				`[PayOS Webhook] Đơn hàng #${order.id} (Mã GD: ${orderCode}) đã thanh toán thành công!`,
			);
		}
		return { isTest: false, found: true, orderId: order.id };
	}

	//* Nghiệp vụ lấy trạng thái thanh toán đơn hàng
	async getOrderPaymentStatus(orderId, userId) {
		const [[order]] = await pool.execute(
			`
				SELECT 
					o.id,
					o.user_id,
					o.total_amount,
					o.status,
					o.payment_status,
					o.payment_method_id,
					pm.name AS payment_method_name,
					o.payos_order_code,
					o.payos_payment_link_id,
					o.payos_qr_code,
					o.payos_account_number,
					o.created_at
				FROM orders o
				LEFT JOIN payment_methods pm ON o.payment_method_id = pm.id
				WHERE o.id = ?
			`,
			[orderId],
		);

		if (!order) {
			throw new AppError("Không tìm thấy đơn hàng!", 404);
		}

		if (userId && Number(order.user_id) !== Number(userId)) {
			throw new AppError("Bạn không có quyền xem đơn hàng này!", 403);
		}

		let payosInfo = null;
		if (order.payos_order_code && order.payment_status !== "paid") {
			try {
				const payosRes = await this.getPaymentLinkInfo(order.payos_order_code);
				payosInfo = payosRes;

				if (payosRes.status === "PAID") {
					await pool.execute(
						`
							UPDATE orders 
							SET payment_status = 'paid',
								status = CASE WHEN status = 'pending' THEN 'processing' ELSE status END,
								updated_at = NOW()
							WHERE id = ?
						`,
						[order.id],
					);
					order.payment_status = "paid";
					if (order.status === "pending") order.status = "processing";
				} else if (
					(payosRes.status === "CANCELLED" || payosRes.status === "EXPIRED") &&
					order.status === "pending"
				) {
					// Link cũ đã bị hủy hoặc hết hạn -> Tự động sinh link PayOS mới
					const newOrderCode = Number(
						String(Date.now()).slice(-6) + String(order.id),
					);
					const newPayosRes = await this.createPaymentLink({
						orderId: order.id,
						orderCode: newOrderCode,
						amount: order.total_amount,
					});

					await pool.execute(
						"UPDATE orders SET payos_order_code = ?, payos_payment_link_id = ?, payos_qr_code = ?, payos_account_number = ? WHERE id = ?",
						[
							newOrderCode,
							newPayosRes.paymentLinkId,
							newPayosRes.qrCode,
							newPayosRes.accountNumber,
							order.id,
						],
					);

					order.payos_order_code = newOrderCode;
					order.payos_payment_link_id = newPayosRes.paymentLinkId;
					order.payos_qr_code = newPayosRes.qrCode;
					order.payos_account_number = newPayosRes.accountNumber;
					payosInfo = newPayosRes;
				} else {
					// Link đang PENDING -> Tự gắn checkoutUrl nếu SDK get() không trả về
					if (!payosInfo.checkoutUrl && payosRes.id) {
						payosInfo.checkoutUrl = `https://pay.payos.vn/web/${payosRes.id}`;
					}
				}
			} catch (err) {
				console.warn(
					"[Payment Check] Không thể lấy thông tin trực tiếp từ PayOS:",
					err.message,
				);
			}
		}

		// Đính kèm thông tin VietQR chính xác của đơn hàng để hiển thị trực tiếp
		if (
			order.payos_order_code &&
			order.payment_status !== "paid" &&
			payosInfo
		) {
			const desc = `GZ DH${order.id}`;
			const amt = Math.round(Number(order.total_amount));
			const accNum = payosInfo.accountNumber || order.payos_account_number;

			if (accNum) {
				payosInfo.qrUrl = `https://img.vietqr.io/image/970422-${accNum}-compact2.png?amount=${amt}&addInfo=${encodeURIComponent(desc)}&accountName=${encodeURIComponent("PHAN HOANG KHAM")}`;
				payosInfo.accountNumber = accNum;
				payosInfo.accountName = "PHAN HOANG KHAM";
				payosInfo.bankName = "MBBank";
			} else if (order.payos_qr_code || payosInfo.qrCode) {
				const qrString = payosInfo.qrCode || order.payos_qr_code;
				payosInfo.qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrString)}`;
			}
			payosInfo.description = desc;
		}

		return {
			order,
			payos: payosInfo,
		};
	}
}

export default new PayosService();
