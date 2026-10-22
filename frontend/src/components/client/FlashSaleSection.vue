<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { Flame, Zap, ShoppingCart, Loader2 } from "@lucide/vue";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";

const router = useRouter();
const cartStore = useCartStore();
const toast = useToastStore();

// ====================================================

const flashSaleProducts = ref([]);
const isLoading = ref(true);

const timeLeft = ref({
	hours: "02",
	minutes: "37",
	seconds: "17",
});

let timer = null;

const endTime = new Date();
endTime.setHours(endTime.getHours() + 2);
endTime.setMinutes(endTime.getMinutes() + 37);
endTime.setSeconds(endTime.getSeconds() + 17);

// ====================================================

// ====================================================

// ====================================================

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const calcDiscountPercent = (price, originalPrice) => {
	if (!originalPrice || Number(originalPrice) <= Number(price)) return "-10%";
	const p = Number(price);
	const op = Number(originalPrice);
	const percent = Math.round(((op - p) / op) * 100);
	return percent > 0 ? `-${percent}%` : "-10%";
};

const updateCountdown = () => {
	const now = new Date();
	const diff = Math.max(0, endTime - now);

	const h = Math.floor(diff / (1000 * 60 * 60));
	const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
	const s = Math.floor((diff % (1000 * 60)) / 1000);

	timeLeft.value = {
		hours: String(h).padStart(2, "0"),
		minutes: String(m).padStart(2, "0"),
		seconds: String(s).padStart(2, "0"),
	};
};

const handleBuyNow = (product) => {
	cartStore.addItem(
		{
			id: product.id,
			product_id: product.id,
			name: product.name,
			slug: product.slug,
			brand_name: product.brand_name || "",
			price: Number(product.price),
			stock_quantity: product.stock_quantity ?? 99,
			image_url:
				product.thumbnail ||
				"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=600&auto=format&fit=crop",
		},
		1,
	);
	router.push("/checkout");
};

// ====================================================

const fetchFlashSaleProducts = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/products", {
			params: {
				limit: 4,
				status: 1,
			},
		});

		const prodContainer = res.data?.products;
		const list = Array.isArray(prodContainer)
			? prodContainer
			: prodContainer?.products || [];

		flashSaleProducts.value = list;
	} catch (error) {
		console.error("Không thể tải danh sách Flash Sale:", error);
	} finally {
		isLoading.value = false;
	}
};

// ====================================================

onMounted(() => {
	updateCountdown();
	timer = setInterval(updateCountdown, 1000);
	fetchFlashSaleProducts();
});

onUnmounted(() => {
	if (timer) clearInterval(timer);
});
</script>

<template>
	<section class="w-full">
		<div
			class="bg-brand-card/60 border border-brand-border rounded-2xl p-4 sm:p-6 lg:p-8 shadow-2xl backdrop-blur-sm"
		>
			<div
				class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-brand-border/60"
			>
				<div class="flex items-center gap-3 sm:gap-4">
					<div
						class="w-12 h-12 rounded-2xl bg-brand-red flex items-center justify-center text-white shadow-lg shadow-brand-red/30 shrink-0"
					>
						<Flame :size="26" />
					</div>

					<div>
						<div class="flex items-center gap-2.5 flex-wrap">
							<h2
								class="text-2xl sm:text-3xl font-black font-display text-brand-text uppercase tracking-wider"
							>
								FLASH SALE
							</h2>
							<span
								class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-red/20 text-brand-red border border-brand-red/30 tracking-wider uppercase"
							>
								GIỜ VÀNG GIÁ SỐC
							</span>
						</div>
						<p class="text-xs text-brand-muted/70 mt-0.5">
							Ưu đãi kết thúc khi hết thời gian hoặc đủ số lượng suất bán
						</p>
					</div>
				</div>

				<div class="flex items-center gap-3 self-start md:self-auto">
					<span
						class="text-xs font-bold text-brand-muted/80 uppercase tracking-wider hidden sm:inline"
					>
						KẾT THÚC TRONG:
					</span>

					<div class="flex items-center gap-1.5 sm:gap-2">
						<div class="flex flex-col items-center">
							<div
								class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-border/80 border border-brand-border flex items-center justify-center font-display font-black text-base sm:text-xl text-brand-red shadow-inner"
							>
								{{ timeLeft.hours }}
							</div>
							<span
								class="text-[9px] font-bold text-brand-muted/60 mt-1 uppercase"
							>
								GIỜ
							</span>
						</div>

						<span class="font-black text-brand-red text-lg mb-4">:</span>

						<div class="flex flex-col items-center">
							<div
								class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-border/80 border border-brand-border flex items-center justify-center font-display font-black text-base sm:text-xl text-brand-red shadow-inner"
							>
								{{ timeLeft.minutes }}
							</div>
							<span
								class="text-[9px] font-bold text-brand-muted/60 mt-1 uppercase"
							>
								PHÚT
							</span>
						</div>

						<span class="font-black text-brand-red text-lg mb-4">:</span>

						<div class="flex flex-col items-center">
							<div
								class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-border/80 border border-brand-border flex items-center justify-center font-display font-black text-base sm:text-xl text-brand-red shadow-inner"
							>
								{{ timeLeft.seconds }}
							</div>
							<span
								class="text-[9px] font-bold text-brand-muted/60 mt-1 uppercase"
							>
								GIÂY
							</span>
						</div>
					</div>
				</div>
			</div>

			<!-- Loading State -->
			<div
				v-if="isLoading"
				class="flex items-center justify-center py-16 text-brand-muted gap-2 text-xs"
			>
				<Loader2 class="animate-spin text-brand-red" :size="24" />
				<span>Đang tải danh sách Flash Sale...</span>
			</div>

			<!-- Empty State -->
			<div
				v-else-if="flashSaleProducts.length === 0"
				class="py-12 text-center text-xs text-brand-muted"
			>
				Hiện chưa có sản phẩm Flash Sale.
			</div>

			<!-- Flash Sale Items -->
			<div
				v-else
				class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-6"
			>
				<div
					v-for="item in flashSaleProducts"
					:key="item.id"
					class="bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-border/80 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-lg group"
				>
					<router-link
						:to="`/products/${item.slug}`"
						class="relative aspect-4/3 w-full bg-brand-border/40 overflow-hidden flex items-center justify-center shrink-0"
					>
						<img
							:src="
								item.thumbnail ||
								'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=500&auto=format&fit=crop'
							"
							:alt="item.name"
							class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
						/>
						<span
							class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
						>
							{{ calcDiscountPercent(item.price, item.original_price) }}
						</span>
						<span
							v-if="item.brand_name"
							class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30 backdrop-blur-xs uppercase"
						>
							{{ item.brand_name }}
						</span>
					</router-link>

					<div class="p-4 flex flex-col justify-between flex-1">
						<div>
							<span
								class="text-[11px] font-bold text-brand-cyan uppercase tracking-wider block"
							>
								{{ item.category_name || "SẢN PHẨM" }}
							</span>

							<router-link
								:to="`/products/${item.slug}`"
								class="font-bold text-xs sm:text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 mt-1 min-h-9.5 leading-snug block"
							>
								{{ item.name }}
							</router-link>

							<div class="flex items-baseline gap-2 mt-3 mb-2">
								<span
									class="text-lg sm:text-xl font-black font-display text-brand-red tracking-tight"
								>
									{{ formatPrice(item.price) }}
								</span>
								<span
									v-if="
										item.original_price &&
										Number(item.original_price) > Number(item.price)
									"
									class="text-xs text-brand-muted/40 line-through"
								>
									{{ formatPrice(item.original_price) }}
								</span>
							</div>
						</div>

						<div>
							<div
								class="relative h-5 rounded-full bg-brand-border overflow-hidden flex items-center justify-center my-2"
							>
								<div
									class="absolute left-0 top-0 bottom-0 rounded-full transition-all duration-500 bg-linear-to-r from-brand-amber to-brand-red"
									:style="{
										width: `${Math.min(95, Math.max(20, (item.stock_quantity ? 100 - item.stock_quantity * 10 : 80)))}%`,
									}"
								></div>
								<span
									class="relative z-10 text-[10px] font-bold text-white flex items-center gap-1 drop-shadow-sm uppercase"
								>
									<Zap :size="12" class="shrink-0" />
									Còn {{ item.stock_quantity || 1 }} suất
								</span>
							</div>

							<button
								type="button"
								@click="handleBuyNow(item)"
								class="w-full py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md shadow-brand-red/20 hover:shadow-brand-red/40 cursor-pointer mt-1"
							>
								<ShoppingCart :size="15" />
								<span>MUA NGAY</span>
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>
</template>
