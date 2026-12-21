import pool from "../config/database.js";
import AppError from "../utils/AppError.js";
import AIService from "./aiService.js";

class InventoryReceiptService {
	async createInventoryReceipt(staffId, { supplier_id, note = null, items }) {
		//* Kiểm tra nhà cung cấp có tồn tại và đang hoạt động
		const [[supplier]] = await pool.execute(
			"SELECT id FROM suppliers WHERE id = ? AND status = 1",
			[supplier_id],
		);

		if (!supplier) {
			throw new AppError("Nhà cung cấp không tồn tại hoặc đã bị ẩn!", 404);
		}

		//* Kiểm tra trùng lặp sản phẩm trong danh sách nhập kho
		const productIds = new Set();
		for (const item of items) {
			if (productIds.has(item.product_id)) {
				throw new AppError(
					`Sản phẩm với ID ${item.product_id} bị trùng lặp trong phiếu nhập!`,
					400,
				);
			}

			productIds.add(item.product_id);
		}

		//* Kiểm tra từng sản phẩm có tồn tại trong hệ thống và tính tổng tiền
		let totalAmount = 0;
		for (const item of items) {
			const [[product]] = await pool.execute(
				"SELECT id FROM products WHERE id = ?",
				[item.product_id],
			);

			if (!product) {
				throw new AppError(
					`Sản phẩm với ID ${item.product_id} không tồn tại!`,
					404,
				);
			}

			totalAmount += Number(item.quantity) * Number(item.import_price);
		}

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			//* Insert bảng inventory_receipts
			const [receiptResult] = await connection.execute(
				`
					INSERT INTO inventory_receipts (created_by, supplier_id, total_amount, note, status)
          VALUES (?, ?, ?, ?, 1)
				`,
				[staffId, supplier_id, totalAmount, note],
			);

			const receiptId = receiptResult.insertId;

			//* Insert từng item vào inventory_receipt_details + cộng tồn kho
			for (const item of items) {
				await connection.execute(
					`
						INSERT INTO inventory_receipt_details (inventory_receipt_id, product_id, quantity, import_price)
            VALUES (?, ?, ?, ?)
					`,
					[receiptId, item.product_id, item.quantity, item.import_price],
				);

				await connection.execute(
					`
						UPDATE products 
						SET stock_quantity = stock_quantity + ? 
						WHERE id = ?
					`,
					[item.quantity, item.product_id],
				);
			}

			await connection.commit();
			AIService.invalidateCache();

			return {
				id: receiptId,
				created_by: staffId,
				supplier_id,
				total_amount: totalAmount,
				note,
				status: 1,
				items,
			};
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}
	}

	async getAllInventoryReceipts() {
		const [receipts] = await pool.execute(
			`
				SELECT 
           r.id,
           r.created_by,
           s.full_name AS staff_name,
           r.supplier_id,
           sup.name AS supplier_name,
           r.total_amount,
           r.import_date,
           r.note,
           r.status,
           r.created_at
        FROM inventory_receipts r
        JOIN staffs s ON r.created_by = s.id
        JOIN suppliers sup ON r.supplier_id = sup.id
        ORDER BY r.created_at DESC
			`,
		);

		return receipts;
	}

	async getInventoryReceiptById(id) {
		const [[receipt]] = await pool.execute(
			`
				SELECT 
           r.id,
           r.created_by,
           s.full_name AS staff_name,
           r.supplier_id,
           sup.name AS supplier_name,
           r.total_amount,
           r.import_date,
           r.note,
           r.status,
           r.created_at
        FROM inventory_receipts r
        JOIN staffs s ON r.created_by = s.id
        JOIN suppliers sup ON r.supplier_id = sup.id
        WHERE r.id = ?
			`,
			[id],
		);

		if (!receipt) {
			throw new AppError("Không tìm thấy phiếu nhập kho!", 404);
		}

		const [items] = await pool.execute(
			`
				SELECT 
           d.id,
           d.product_id,
           p.name AS product_name,
           p.slug AS product_slug,
           d.quantity,
           d.import_price,
           (d.quantity * d.import_price) AS subtotal
        FROM inventory_receipt_details d
        JOIN products p ON d.product_id = p.id
        WHERE d.inventory_receipt_id = ?
			`,
			[id],
		);

		return {
			...receipt,
			items,
		};
	}

	async cancelInventoryReceipt(id) {
		const [[receipt]] = await pool.execute(
			"SELECT * FROM inventory_receipts WHERE id = ?",
			[id],
		);

		if (!receipt) {
			throw new AppError("Không tìm thấy phiếu nhập kho!", 404);
		}

		if (receipt.status === 0) {
			throw new AppError("Phiếu nhập kho này đã được hủy trước đó!", 400);
		}

		const [items] = await pool.execute(
			`
				SELECT product_id, quantity
				FROM inventory_receipt_details
				WHERE inventory_receipt_id = ?
			`,
			[id],
		);

		for (const item of items) {
			const [[product]] = await pool.execute(
				"SELECT name, stock_quantity FROM products WHERE id = ?",
				[item.product_id],
			);

			if (!product || product.stock_quantity < item.quantity) {
				throw new AppError(
					`Không thể hủy phiếu nhập vì sản phẩm "${product ? product.name : item.product_id}" hiện chỉ còn ${product ? product.stock_quantity : 0} trong kho, không đủ hoàn tác số lượng ${item.quantity}!`,
					400,
				);
			}
		}

		const connection = await pool.getConnection();
		await connection.beginTransaction();

		try {
			//* Cập nhật trạng thái phiếu nhập kho thành đã hủy
			await connection.execute(
				"UPDATE inventory_receipts SET status = 0 WHERE id = ?",
				[id],
			);

			//* Trừ hoàn trả số lượng khỏi tồn kho (có kiểm tra số lượng tồn)
			for (const item of items) {
				const [stockUpdate] = await connection.execute(
					"UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?",
					[item.quantity, item.product_id, item.quantity],
				);

				if (stockUpdate.affectedRows === 0) {
					throw new AppError(
						`Không thể hủy phiếu nhập vì sản phẩm (ID: ${item.product_id}) đã được xuất bán, tồn kho hiện tại không đủ để trừ hoàn!`,
						400,
					);
				}
			}

			await connection.commit();
			AIService.invalidateCache();
		} catch (error) {
			await connection.rollback();
			throw error;
		} finally {
			connection.release();
		}

		return true;
	}
}

export default new InventoryReceiptService();
