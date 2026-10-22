<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { Star, Heart, ShoppingCart, ChevronRight, Loader2 } from "@lucide/vue";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";

const router = useRouter();
const cartStore = useCartStore();
const toast = useToastStore();

// ====================================================

const products = ref([]);
const isLoading = ref(true);
const wishlistedIds = ref([]);

// ====================================================

// ====================================================

// ====================================================

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const calcDiscountPercent = (price, originalPrice) => {
	if (!originalPrice || Number(originalPrice) <= Number(price)) return null;
	const p = Number(price);
	const op = Number(originalPrice);
	const percent = Math.round(((op - p) / op) * 100);
	return percent > 0 ? `-${percent}%` : null;
};

const toggleWishlist = (id) => {
	const idx = wishlistedIds.value.indexOf(id);
	if (idx === -1) {
		wishlistedIds.value.push(id);
	} else {
		wishlistedIds.value.splice(idx, 1);
	}
};

const handleAddToCart = (product) => {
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
	toast.success(`Đã thêm "${product.name}" vào giỏ hàng!`);
};

// ====================================================

const fetchFeaturedProducts = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/products", {
			params: {
				limit: 8,
				status: 1,
				sort: "newest",
			},
		});

		const prodContainer = res.data?.products;
		const list = Array.isArray(prodContainer)
			? prodContainer
			: prodContainer?.products || [];

		products.value = list;
	} catch (error) {
		console.error("Không thể tải sản phẩm nổi bật:", error);
	} finally {
		isLoading.value = false;
	}
};

// ====================================================

onMounted(() => {
	fetchFeaturedProducts();
});
</script>

<template>
	<section class="w-full">
		<div class="flex items-start gap-3 mb-6">
			<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0 mt-0.5"></div>
			<div>
				<h2
					class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider"
				>
					SẢN PHẨM MỚI NHẤT &amp; NỔI BẬT
				</h2>
				<p class="text-xs sm:text-sm text-brand-muted/70 mt-1">
					Các sản phẩm phần cứng công nghệ chính hãng được cộng đồng tin chọn
				</p>
			</div>
		</div>

		<!-- Loading State -->
		<div
			v-if="isLoading"
			class="flex items-center justify-center py-16 text-brand-muted gap-2 text-xs"
		>
			<Loader2 class="animate-spin text-brand-red" :size="24" />
			<span>Đang tải danh sách sản phẩm nổi bật...</span>
		</div>

		<!-- Empty State -->
		<div
			v-else-if="products.length === 0"
			class="py-12 text-center text-xs text-brand-muted bg-brand-card/50 rounded-2xl border border-brand-border"
		>
			Chưa có sản phẩm nào được hiển thị.
		</div>

		<!-- Products Grid -->
		<div
			v-else
			class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
		>
			<div
				v-for="item in products"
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

					<div
						class="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start"
					>
						<span
							v-if="calcDiscountPercent(item.price, item.original_price)"
							class="px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
						>
							{{ calcDiscountPercent(item.price, item.original_price) }}
						</span>
						<span
							v-if="item.brand_name"
							class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shadow-sm bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30"
						>
							{{ item.brand_name }}
						</span>
					</div>

					<button
						type="button"
						@click.prevent.stop="toggleWishlist(item.id)"
						class="w-8 h-8 rounded-full bg-black/50 hover:bg-brand-red backdrop-blur-xs text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer absolute top-2.5 right-2.5"
						title="Yêu thích"
					>
						<Heart
							:size="15"
							:class="
								wishlistedIds.includes(item.id)
									? 'fill-brand-red text-brand-red'
									: ''
							"
						/>
					</button>
				</router-link>

				<div class="p-4 flex flex-col justify-between flex-1">
					<div>
						<div
							class="flex items-center gap-1.5 text-xs text-brand-muted/80 mb-1.5"
						>
							<Star :size="13" class="text-brand-amber fill-brand-amber" />
							<span class="font-bold text-brand-text">5.0</span>
							<span
								v-if="item.category_name"
								class="text-brand-muted/60 text-[11px]"
							>
								• {{ item.category_name }}
							</span>
						</div>

						<router-link
							:to="`/products/${item.slug}`"
							class="font-bold text-xs sm:text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 min-h-9.5 leading-snug block"
						>
							{{ item.name }}
						</router-link>
					</div>

					<div
						class="flex items-end justify-between gap-2 pt-3 mt-2 border-t border-brand-border/50"
					>
						<div>
							<span
								v-if="
									item.original_price &&
									Number(item.original_price) > Number(item.price)
								"
								class="text-xs text-brand-muted/40 line-through block"
							>
								{{ formatPrice(item.original_price) }}
							</span>
							<span
								class="text-lg sm:text-xl font-black font-display text-brand-red tracking-tight"
							>
								{{ formatPrice(item.price) }}
							</span>
						</div>

						<button
							type="button"
							@click="handleAddToCart(item)"
							class="w-9 h-9 rounded-xl bg-brand-border/60 hover:bg-brand-red text-brand-cyan hover:text-white border border-brand-border flex items-center justify-center transition-colors cursor-pointer shadow shrink-0"
							title="Thêm vào giỏ hàng"
						>
							<ShoppingCart :size="16" />
						</button>
					</div>
				</div>
			</div>
		</div>

		<div class="flex justify-center mt-8">
			<router-link
				to="/products"
				class="px-6 py-3 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-cyan/40 text-brand-text text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-md"
			>
				<span>XEM TẤT CẢ SẢN PHẨM GEARZONE</span>
				<ChevronRight :size="16" />
			</router-link>
		</div>
	</section>
</template>
