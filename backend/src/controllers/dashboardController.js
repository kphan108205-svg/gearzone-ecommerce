import DashboardService from "../services/dashboardService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const getDashboardStats = async (req, res) => {
	const { period } = req.query;

	const result = await DashboardService.getDashboardStats({ period });

	return ApiResponse.send(
		res,
		"Lấy số liệu thống kê bảng điều khiển thành công!",
		200,
		result,
	);
};
