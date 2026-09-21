class ApiResponse {
	constructor(message = "Success", statusCode = 200, data = null) {
		this.message = message;
		this.statusCode = statusCode;
		this.status = "success";
		this.data = data;
	}

	//* Phương thức tĩnh trả về response chuẩn cho client, giúp response đồng nhất trên toàn bộ API
	static send(res, message, statusCode = 200, data = null) {
		return res
			.status(statusCode)
			.json(new ApiResponse(message, statusCode, data));
	}
}

export default ApiResponse;
