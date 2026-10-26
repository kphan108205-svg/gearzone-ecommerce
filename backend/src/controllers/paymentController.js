import payosService from "../services/payosService.js";
import ApiResponse from "../utils/ApiResponse.js";

class PaymentController {
	async handlePayosWebhook(req, res, next) {
		try {
			await payosService.processWebhook(req.body);

			return res.json({
				success: true,
				message: "Webhook processed successfully",
			});
		} catch (error) {
			console.error("[PayOS Webhook Error]:", error.message || error);
			return res.status(400).json({
				success: false,
				message: "Webhook processing failed",
			});
		}
	}

	async getPaymentStatus(req, res, next) {
		try {
			const orderId = req.params.orderId;
			const userId = req.user?.id;

			const result = await payosService.getOrderPaymentStatus(orderId, userId);

			return ApiResponse.send(
				res,
				"Lấy thông tin thanh toán thành công!",
				200,
				result,
			);
		} catch (error) {
			next(error);
		}
	}
}

export default new PaymentController();
