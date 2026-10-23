<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.js";
import { useCartStore } from "../../stores/cart.js";
import { useWishlistStore } from "../../stores/wishlist.js";
import { useToastStore } from "../../stores/toast.js";
import {
	Heart,
	ShoppingCart,
	Trash2,
	ArrowLeft,
	Loader2,
	Package,
	Sparkles,
} from "@lucide/vue";

const router = useRouter();
const authStore = useAuthStore();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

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

const handleAddToCart = (item) => {
	cartStore.addItem(
		{
			id: item.product_id,
			product_id: item.product_id,
			name: item.name,
			slug: item.slug,
			price: Number(item.price),
			stock_quantity: item.stock_quantity ?? 99,
			image_url: item.thumbnail || "",
		},
		1,
	);
	toast.success(`Đã thêm "${item.name}" vào giỏ hàng!`);
};

onMounted(() => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để xem danh sách yêu thích!");
		router.push({ path: "/login", query: { redirect: "/wishlist" } });
		return;
	}
	wishlistStore.fetchWishlist();
});
</script>

<template>
	<div class="space-y-6">
		<div
			class="flex items-center justify-between pb-3 border-b border-brand-border/60"
		>
			<div class="flex items-center gap-3">
				<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0"></div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider flex items-center gap-3"
				>
					<span>DANH SÁCH YÊU THÍCH</span>
					<span
						v-if="wishlistStore.count > 0"
						class="text-xs font-bold font-sans px-2.5 py-0.5 rounded-full bg-brand-border text-pink-400 border border-brand-border"
					>
						{{ wishlistStore.count }} sản phẩm
					</span>
				</h1>
			</div>

			<router-link
				to="/products"
				class="text-xs text-brand-cyan hover:underline font-bold flex items-center gap-1.5 transition-colors"
			>
				<ArrowLeft :size="15" />
				<span>Xem sản phẩm khác</span>
			</router-link>
		</div>

		<div
			v-if="wishlistStore.isLoading"
			class="p-16 text-center rounded-2xl bg-brand-card border border-brand-border"
		>
			<Loader2 class="animate-spin text-brand-red mx-auto mb-3" :size="32" />
			<p class="text-xs text-brand-muted">Đang tải danh sách yêu thích...</p>
		</div>

		<div
			v-else-if="wishlistStore.items.length === 0"
			class="py-16 text-center space-y-5 max-w-md mx-auto"
		>
			<div
				class="w-24 h-24 mx-auto rounded-3xl bg-brand-card border border-brand-border flex items-center justify-center text-brand-muted/40 shadow-inner"
			>
				<Heart :size="48" class="text-brand-muted/40" />
			</div>
			<div class="space-y-1.5">
				<h2
					class="text-xl font-bold font-display text-brand-text uppercase tracking-wide"
				>
					CHƯA CÓ SẢN PHẨM YÊU THÍCH
				</h2>
				<p class="text-xs text-brand-muted">
					Bạn chưa lưu món đồ gaming nào vào danh sách này. Hãy thả tim những
					sản phẩm yêu thích để xem lại và săn sale dễ dàng nhé!
				</p>
			</div>
			<router-link
				to="/products"
				class="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-lg cursor-pointer"
			>
				<Sparkles :size="16" />
				<span>Khám phá sản phẩm ngay</span>
			</router-link>
		</div>

		<div
			v-else
			class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
		>
			<div
				v-for="item in wishlistStore.items"
				:key="item.product_id"
				class="bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-border/80 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-lg group"
			>
				<router-link
					:to="`/products/${item.slug}`"
					class="relative aspect-4/3 w-full bg-brand-border/40 overflow-hidden flex items-center justify-center shrink-0"
				>
					<img
						v-if="item.thumbnail"
						:src="item.thumbnail"
						:alt="item.name"
						class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
					/>
					<div
						v-else
						class="w-full h-full flex flex-col items-center justify-center bg-brand-border/20 text-brand-muted/40 gap-1.5"
					>
						<Package :size="28" />
						<span class="text-[10px] font-medium uppercase tracking-wider">
							Chưa có ảnh
						</span>
					</div>

					<div
						class="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start"
					>
						<span
							v-if="calcDiscountPercent(item.price, item.original_price)"
							class="px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
						>
							{{ calcDiscountPercent(item.price, item.original_price) }}
						</span>
					</div>

					<button
						type="button"
						@click.prevent.stop="wishlistStore.removeItem(item.product_id)"
						class="w-8 h-8 rounded-full bg-black/60 hover:bg-brand-red text-white flex items-center justify-center transition-colors cursor-pointer absolute top-2.5 right-2.5 shadow-md"
						title="Bỏ thích"
					>
						<Trash2 :size="14" />
					</button>
				</router-link>

				<div class="p-4 flex flex-col justify-between flex-1">
					<div>
						<router-link
							:to="`/products/${item.slug}`"
							class="font-bold text-xs sm:text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 min-h-9.5 leading-snug block"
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

					<div
						class="pt-2 border-t border-brand-border/50 flex items-center gap-2"
					>
						<button
							type="button"
							@click="handleAddToCart(item)"
							:disabled="item.stock_quantity <= 0"
							class="flex-1 py-2 rounded-xl bg-brand-red hover:bg-brand-red-dark disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
						>
							<ShoppingCart :size="14" />
							<span>
								{{ item.stock_quantity > 0 ? "Thêm vào giỏ" : "Hết hàng" }}
							</span>
						</button>

						<button
							type="button"
							@click="wishlistStore.removeItem(item.product_id)"
							class="p-2 rounded-xl bg-brand-border/40 hover:bg-brand-red/15 text-brand-muted hover:text-brand-red border border-brand-border transition-colors cursor-pointer"
							title="Xóa khỏi yêu thích"
						>
							<Trash2 :size="15" />
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>
