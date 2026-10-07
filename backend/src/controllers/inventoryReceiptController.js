import InventoryReceiptService from "../services/inventoryReceiptService.js";
import ApiResponse from "../utils/ApiResponse.js";

export const createInventoryReceipt = async (req, res) => {
	const staffId = req.staff.id;
	const { supplier_id, note, items } = req.body;

	const result = await InventoryReceiptService.createInventoryReceipt(staffId, {
		supplier_id,
		note,
		items,
	});

	return ApiResponse.send(res, "Tạo phiếu nhập kho thành công!", 201, {
		inventory_receipt: result,
	});
};

export const getAllInventoryReceipts = async (req, res) => {
	const result = await InventoryReceiptService.getAllInventoryReceipts();

	return ApiResponse.send(
		res,
		"Lấy danh sách phiếu nhập kho thành công!",
		200,
		{
			inventory_receipts: result,
		},
	);
};

export const getInventoryReceiptById = async (req, res) => {
	const { id } = req.params;

	const result = await InventoryReceiptService.getInventoryReceiptById(id);

	return ApiResponse.send(
		res,
		"Lấy thông tin phiếu nhập kho thành công!",
		200,
		{
			inventory_receipt: result,
		},
	);
};

export const cancelInventoryReceipt = async (req, res) => {
	const { id } = req.params;

	await InventoryReceiptService.cancelInventoryReceipt(id);

	return ApiResponse.send(res, "Hủy phiếu nhập kho thành công!", 200);
};
