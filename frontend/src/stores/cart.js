import { defineStore } from "pinia";
import { ref, computed } from "vue";

const STORAGE_KEY = "gearzone_cart";
const COUPON_KEY = "gearzone_coupon";

const defaultInitialItems = [
	{
		id: 1,
		product_id: 1,
		name: "Laptop Gaming Asus ROG Strix G16 2026 Edition",
		slug: "laptop-gaming-asus-rog-strix-g16",
		brand_name: "ASUS ROG",
		price: 32990000,
		stock_quantity: 8,
		quantity: 1,
		image_url: "https://picsum.photos/800/600",
	},
	{
		id: 2,
		product_id: 2,
		name: 'Màn hình Gaming ASUS ROG Swift PG27AQDM 27" OLED 2K',
		slug: "man-hinh-gaming-asus-rog-swift",
		brand_name: "ASUS ROG",
		price: 8990000,
		stock_quantity: 8,
		quantity: 2,
		image_url:
			"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=300&auto=format&fit=crop",
	},
];

export const useCartStore = defineStore("cart", () => {
	const storedItems = localStorage.getItem(STORAGE_KEY);
	const items = ref(
		storedItems !== null ? JSON.parse(storedItems) : defaultInitialItems,
	);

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
		const existingIndex = items.value.findIndex(
			(item) => item.product_id === product.id || item.id === product.id,
		);

		const maxStock = product.stock_quantity ?? 99;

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
						: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=300&auto=format&fit=crop"),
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
