import payosService from "../services/payosService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const handlePayosWebhook = async (req, res) => {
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
};

export const getPaymentStatus = async (req, res) => {
	const orderId = req.params.orderId;
	const userId = req.user?.id;

	const result = await payosService.getOrderPaymentStatus(orderId, userId);

	return ApiResponse.send(
		res,
		"Lấy thông tin thanh toán thành công!",
		200,
		result,
	);
};
