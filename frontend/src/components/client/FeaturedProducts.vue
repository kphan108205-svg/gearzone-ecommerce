<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useCartStore } from "../../stores/cart.js";
import { useWishlistStore } from "../../stores/wishlist.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	Star,
	Heart,
	ShoppingCart,
	ChevronRight,
	Loader2,
	Package,
} from "@lucide/vue";

const router = useRouter();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

const products = ref([]);
const isLoading = ref(true);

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

const getKeySpecs = (product) => {
	if (!product?.specifications) return [];
	let specs = product.specifications;
	if (typeof specs === "string") {
		try {
			specs = JSON.parse(specs);
		} catch {
			return [];
		}
	}
	if (!specs || typeof specs !== "object") return [];

	const found = {};
	for (const [k, v] of Object.entries(specs)) {
		if (!v) continue;
		const normK = k.toLowerCase().trim();
		const valStr = String(v).trim();
		if (!valStr) continue;

		if (
			(normK === "cpu" ||
				normK === "vi xử lý" ||
				normK === "bộ vi xử lý" ||
				normK === "dòng cpu") &&
			(!found.cpu || normK === "cpu" || normK === "vi xử lý")
		) {
			found.cpu = valStr.split("(")[0].trim();
		} else if (
			(normK === "ram" ||
				normK === "dung lượng ram" ||
				normK === "bộ nhớ ram") &&
			(!found.ram || normK === "dung lượng ram")
		) {
			found.ram = /^\d+$/.test(valStr) ? `${valStr}GB` : valStr;
		} else if (
			(normK === "vga" ||
				normK === "gpu" ||
				normK === "card đồ họa" ||
				normK === "card màn hình" ||
				normK === "chipset") &&
			!found.vga
		) {
			found.vga = valStr.split("(")[0].trim();
		} else if (
			(normK === "ổ cứng" ||
				normK === "ssd" ||
				normK === "dung lượng ssd" ||
				normK === "dung lượng ổ cứng") &&
			!found.ssd
		) {
			found.ssd = /^\d+$/.test(valStr) ? `${valStr}GB` : valStr;
		}
	}
	return ["cpu", "vga", "ram", "ssd"]
		.map((key) => found[key])
		.filter(Boolean)
		.slice(0, 3);
};

const handleAddToCart = (product) => {
	if (Number(product.stock_quantity || 0) <= 0) {
		toast.error(`Sản phẩm "${product.name}" hiện đang tạm hết hàng!`);
		return;
	}

	cartStore.addItem(
		{
			id: product.id,
			product_id: product.id,
			name: product.name,
			slug: product.slug,
			brand_name: product.brand_name || "",
			price: Number(product.price),
			stock_quantity: product.stock_quantity ?? 0,
			image_url: product.thumbnail || product.images?.[0]?.image_url || "",
		},
		1,
	);
	toast.success(`Đã thêm "${product.name}" vào giỏ hàng!`);
};

const fetchFeaturedProducts = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/products", {
			params: {
				limit: 8,
				status: 1,
				sort: "newest",
				in_stock: 1,
			},
		});

		const prodContainer = res.data?.products;
		const list = Array.isArray(prodContainer)
			? prodContainer
			: prodContainer?.products || [];

		products.value = list.filter((p) => Number(p.stock_quantity || 0) > 0);
	} catch (error) {
		console.error("Không thể tải sản phẩm nổi bật:", error);
	} finally {
		isLoading.value = false;
	}
};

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

		<div
			v-if="isLoading"
			class="flex items-center justify-center py-16 text-brand-muted gap-2 text-xs"
		>
			<Loader2 class="animate-spin text-brand-red" :size="24" />
			<span>Đang tải danh sách sản phẩm nổi bật...</span>
		</div>

		<div
			v-else-if="products.length === 0"
			class="py-12 text-center text-xs text-brand-muted bg-brand-card/50 rounded-2xl border border-brand-border"
		>
			Chưa có sản phẩm nào được hiển thị.
		</div>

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
					class="relative aspect-4/3 w-full bg-white overflow-hidden flex items-center justify-center p-3 shrink-0"
				>
					<img
						v-if="item.thumbnail"
						:src="item.thumbnail"
						:alt="item.name"
						class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
					/>
					<div
						v-else
						class="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 gap-1.5"
					>
						<Package :size="28" />
						<span class="text-[10px] font-medium uppercase tracking-wider">
							Chưa có ảnh
						</span>
					</div>

					<div
						class="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start z-10"
					>
						<span
							v-if="calcDiscountPercent(item.price, item.original_price)"
							class="px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
						>
							{{ calcDiscountPercent(item.price, item.original_price) }}
						</span>
						<span
							v-if="item.brand_name"
							class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shadow-sm bg-[#0c1220]/90 text-brand-cyan border border-brand-border/60"
						>
							{{ item.brand_name }}
						</span>
					</div>

					<button
						type="button"
						@click.prevent.stop="wishlistStore.toggleWishlist(item)"
						class="w-8 h-8 rounded-full bg-black/60 hover:bg-brand-red backdrop-blur-xs text-white/90 hover:text-white flex items-center justify-center transition-colors cursor-pointer absolute top-2.5 right-2.5 shadow-md z-10"
						title="Yêu thích"
					>
						<Heart
							:size="15"
							:class="
								wishlistStore.isInWishlist(item.id)
									? 'fill-brand-red text-brand-red'
									: ''
							"
						/>
					</button>
				</router-link>

				<div class="p-4 flex flex-col justify-between flex-1">
					<div>
						<div
							class="flex items-center gap-2 text-xs text-brand-muted/80 mb-1.5"
						>
							<div class="flex items-center gap-1">
								<Star :size="13" class="text-brand-amber fill-brand-amber" />
								<span class="font-bold text-brand-text">5.0</span>
							</div>
							<span
								v-if="item.category_name"
								class="text-brand-muted/60 text-[11px] flex items-center gap-1.5"
							>
								<span class="w-1 h-1 rounded-full bg-brand-muted/40"></span>
								<span>{{ item.category_name }}</span>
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
							:disabled="item.stock_quantity <= 0"
							class="w-9 h-9 rounded-xl border border-brand-border flex items-center justify-center transition-colors shadow shrink-0"
							:class="
								item.stock_quantity > 0
									? 'bg-brand-border/60 hover:bg-brand-red text-brand-cyan hover:text-white cursor-pointer'
									: 'bg-brand-border/20 text-brand-muted/40 cursor-not-allowed opacity-40'
							"
							:title="
								item.stock_quantity > 0
									? 'Thêm vào giỏ hàng'
									: 'Sản phẩm tạm hết hàng'
							"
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
