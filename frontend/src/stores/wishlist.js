import { defineStore } from "pinia";
import { ref, computed } from "vue";
import api from "../services/api.js";
import { useAuthStore } from "./auth.js";
import { useToastStore } from "./toast.js";

export const useWishlistStore = defineStore("wishlist", () => {
	const items = ref([]);
	const isLoading = ref(false);

	const authStore = useAuthStore();
	const toast = useToastStore();

	const count = computed(() => items.value.length);

	const wishlistedIds = computed(() =>
		items.value.map((item) => Number(item.product_id)),
	);

	const isInWishlist = (productId) => {
		return wishlistedIds.value.includes(Number(productId));
	};

	const fetchWishlist = async () => {
		if (!authStore.isAuthenticated) {
			items.value = [];
			return;
		}

		isLoading.value = true;

		try {
			const res = await api.get("/wishlists");
			items.value = res.data?.wishlist || [];
		} catch (error) {
			console.error("Không thể tải danh sách yêu thích:", error);
		} finally {
			isLoading.value = false;
		}
	};

	const toggleWishlist = async (product) => {
		if (!authStore.isAuthenticated) {
			toast.info("Vui lòng đăng nhập để lưu sản phẩm vào danh sách yêu thích!");
			return false;
		}

		const productId = Number(product.product_id || product.id);
		const exists = isInWishlist(productId);

		if (exists) {
			try {
				await api.delete(`/wishlists/${productId}`);

				items.value = items.value.filter(
					(i) => Number(i.product_id) !== productId,
				);

				toast.info(`Đã bỏ "${product.name}" khỏi danh sách yêu thích.`);
				return false;
			} catch (error) {
				toast.error(error.message);
				return true;
			}
		} else {
			try {
				await api.post("/wishlists", { product_id: productId });

				items.value.unshift({
					wishlist_id: Date.now(),
					product_id: productId,
					name: product.name,
					slug: product.slug,
					price: product.price,
					original_price: product.original_price,
					stock_quantity: product.stock_quantity ?? 99,
					status: 1,
					thumbnail: product.thumbnail || product.images?.[0]?.image_url || "",
					added_at: new Date().toISOString(),
				});

				toast.success(`Đã thêm "${product.name}" vào danh sách yêu thích!`);
				return true;
			} catch (error) {
				toast.error(error.message);
				return false;
			}
		}
	};

	const removeItem = async (productId) => {
		try {
			await api.delete(`/wishlists/${productId}`);

			items.value = items.value.filter(
				(i) => Number(i.product_id) !== Number(productId),
			);

			toast.info("Đã xóa sản phẩm khỏi danh sách yêu thích.");
		} catch (error) {
			toast.error(error.message);
		}
	};

	return {
		items,
		isLoading,
		count,
		wishlistedIds,
		isInWishlist,
		fetchWishlist,
		toggleWishlist,
		removeItem,
	};
});
