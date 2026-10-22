import pool from "../config/database.js";

class PaymentMethodService {
	async getActivePaymentMethods() {
		const [paymentMethods] = await pool.execute(
			`
				SELECT id, name, description, status 
				FROM payment_methods 
				WHERE status = 1 
				ORDER BY id ASC
			`,
		);

		return paymentMethods;
	}

	async getAllPaymentMethods() {
		const [paymentMethods] = await pool.execute(
			`
				SELECT id, name, description, status, created_at, updated_at 
				FROM payment_methods 
				ORDER BY id ASC
			`,
		);

		return paymentMethods;
	}
}

export default new PaymentMethodService();
