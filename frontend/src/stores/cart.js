import { defineStore } from "pinia";
import { ref, computed } from "vue";

const STORAGE_KEY = "gearzone_cart";
const COUPON_KEY = "gearzone_coupon";

export const useCartStore = defineStore("cart", () => {
	const storedItems = localStorage.getItem(STORAGE_KEY);

	let initialItems = [];
	try {
		initialItems = storedItems ? JSON.parse(storedItems) : [];
	} catch {
		initialItems = [];
	}

	const items = ref(initialItems);

	const storedCoupon = localStorage.getItem(COUPON_KEY);
	const appliedCoupon = ref(storedCoupon ? JSON.parse(storedCoupon) : null);

	const saveToStorage = () => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value));

		if (appliedCoupon.value) {
			localStorage.setItem(COUPON_KEY, JSON.stringify(appliedCoupon.value));
		} else {
			localStorage.removeItem(COUPON_KEY);
		}
	};

	const totalItemsCount = computed(() => {
		return items.value.reduce((total, item) => total + item.quantity, 0);
	});

	const subtotal = computed(() => {
		return items.value.reduce(
			(total, item) => total + item.price * item.quantity,
			0,
		);
	});

	const discountAmount = computed(() => {
		if (!appliedCoupon.value) return 0;

		if (appliedCoupon.value.discount_type === "percentage") {
			const calculated = Math.round(
				(subtotal.value * Number(appliedCoupon.value.discount_value)) / 100,
			);

			if (
				appliedCoupon.value.max_discount_amount &&
				calculated > Number(appliedCoupon.value.max_discount_amount)
			) {
				return Number(appliedCoupon.value.max_discount_amount);
			}
			return calculated;
		}

		return Math.min(
			Number(appliedCoupon.value.discount_value || 0),
			subtotal.value,
		);
	});

	const shippingFee = computed(() => {
		if (items.value.length === 0) return 0;
		return subtotal.value >= 5000000 ? 0 : 40000;
	});

	const grandTotal = computed(() => {
		return Math.max(
			0,
			subtotal.value - discountAmount.value + shippingFee.value,
		);
	});

	const isEmpty = computed(() => items.value.length === 0);

	const addItem = (product, quantity = 1) => {
		const maxStock = Number(product.stock_quantity ?? 99);
		if (maxStock <= 0) {
			return false;
		}

		const existingIndex = items.value.findIndex(
			(item) => item.product_id === product.id || item.id === product.id,
		);

		if (existingIndex > -1) {
			const current = items.value[existingIndex];
			const newQty = Math.min(current.quantity + quantity, maxStock);
			current.quantity = newQty;
		} else {
			items.value.push({
				id: product.id,
				product_id: product.id,
				name: product.name,
				slug: product.slug,
				brand_name: product.brand_name || "",
				price: Number(product.price),
				stock_quantity: maxStock,
				quantity: Math.min(quantity, maxStock),
				image_url:
					product.image_url ||
					(product.images && product.images.length > 0
						? product.images.find((img) => img.is_primary)?.image_url ||
							product.images[0].image_url
						: ""),
			});
		}

		saveToStorage();
	};

	const updateQuantity = (productId, newQuantity) => {
		const item = items.value.find(
			(i) => i.product_id === productId || i.id === productId,
		);
		if (!item) return;

		const maxStock = item.stock_quantity ?? 99;
		if (newQuantity <= 0) {
			removeItem(productId);
		} else {
			item.quantity = Math.min(newQuantity, maxStock);
			saveToStorage();
		}
	};

	const removeItem = (productId) => {
		items.value = items.value.filter(
			(item) => item.product_id !== productId && item.id !== productId,
		);
		saveToStorage();
	};

	const clearCart = () => {
		items.value = [];
		appliedCoupon.value = null;
		saveToStorage();
	};

	const applyCoupon = (coupon) => {
		appliedCoupon.value = coupon;
		saveToStorage();
	};

	const removeCoupon = () => {
		appliedCoupon.value = null;
		saveToStorage();
	};

	return {
		items,
		appliedCoupon,
		totalItemsCount,
		subtotal,
		discountAmount,
		shippingFee,
		grandTotal,
		isEmpty,
		addItem,
		updateQuantity,
		removeItem,
		clearCart,
		applyCoupon,
		removeCoupon,
	};
});
