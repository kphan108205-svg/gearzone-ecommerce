import AIService from "../services/aiService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const chatWithAI = async (req, res) => {
	const { message, history } = req.body;

	const result = await AIService.chat({
		message,
		history: Array.isArray(history) ? history : [],
	});

	return ApiResponse.send(res, "Gửi tin nhắn thành công!", 200, {
		reply: result.reply,
		suggested_products: result.suggested_products,
		handover_to_staff: Boolean(result.handover_to_staff),
	});
};
