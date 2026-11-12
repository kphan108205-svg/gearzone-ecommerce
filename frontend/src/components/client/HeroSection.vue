<script setup>
import { ref, computed, onMounted } from "vue";
import {
	Flame,
	ShoppingBag,
	SlidersHorizontal,
	ArrowRight,
	Package,
	Cpu,
	Loader2,
} from "@lucide/vue";
import api from "../../services/api.js";

const heroProducts = ref([]);
const isLoading = ref(true);

const mainProduct = computed(() => heroProducts.value[0] || null);
const sideProduct1 = computed(() => heroProducts.value[1] || null);
const sideProduct2 = computed(() => heroProducts.value[2] || null);

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const calcDiscount = (price, originalPrice) => {
	if (!originalPrice || Number(originalPrice) <= Number(price)) return null;
	const diff = Number(originalPrice) - Number(price);
	return `GIẢM ${formatPrice(diff)}`;
};

const fetchHeroProducts = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/products", {
			params: { limit: 3, status: 1, sort: "newest", in_stock: 1 },
		});
		const prodContainer = res.data?.products;
		const list = Array.isArray(prodContainer)
			? prodContainer
			: prodContainer?.products || [];
		heroProducts.value = list.filter((p) => Number(p.stock_quantity || 0) > 0);
	} catch (error) {
		console.error("Không thể tải sản phẩm banner trang chủ:", error);
	} finally {
		isLoading.value = false;
	}
};

onMounted(() => {
	fetchHeroProducts();
});
</script>

<template>
	<section class="w-full">
		<div
			v-if="isLoading"
			class="h-110 rounded-2xl bg-brand-card/40 border border-brand-border flex items-center justify-center gap-2 text-brand-muted text-xs"
		>
			<Loader2 class="animate-spin text-brand-red" :size="24" />
			<span>Đang tải thông tin sản phẩm nổi bật...</span>
		</div>

		<div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
			<div
				:class="
					sideProduct1 || sideProduct2 ? 'lg:col-span-8' : 'lg:col-span-12'
				"
				class="relative overflow-hidden rounded-2xl bg-brand-card border border-brand-border p-6 sm:p-8 lg:p-10 flex flex-col justify-between min-h-110 lg:min-h-125 shadow-2xl"
			>
				<img
					v-if="mainProduct && mainProduct.thumbnail"
					:src="mainProduct.thumbnail"
					:alt="mainProduct.name"
					class="absolute right-0 top-0 bottom-0 w-full sm:w-3/5 h-full object-cover object-center opacity-40 sm:opacity-75 pointer-events-none"
				/>
				<div
					v-else
					class="absolute right-4 top-1/2 -translate-y-1/2 opacity-15 pointer-events-none text-brand-red hidden sm:block"
				>
					<Cpu :size="240" />
				</div>

				<div
					class="absolute inset-0 bg-linear-to-t sm:bg-linear-to-r from-brand-card via-brand-card/90 to-transparent z-10 pointer-events-none"
				></div>

				<div
					v-if="mainProduct"
					class="relative z-20 flex flex-col items-start gap-4 max-w-xl"
				>
					<div class="flex flex-wrap items-center gap-2">
						<span
							class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-brand-red/20 text-brand-red border border-brand-red/30 tracking-wider"
						>
							<Flame :size="13" />
							<span>{{ mainProduct.brand_name || "FLAGSHIP EDITION" }}</span>
						</span>
						<span
							v-if="mainProduct.category_name"
							class="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-brand-border/80 text-brand-cyan border border-brand-border uppercase"
						>
							{{ mainProduct.category_name }}
						</span>
					</div>

					<div>
						<h1
							class="font-display font-black text-2xl sm:text-4xl lg:text-5xl text-brand-text uppercase leading-tight tracking-tight"
						>
							{{ mainProduct.name }}
						</h1>
						<p
							v-if="mainProduct.description"
							class="text-xs sm:text-sm text-brand-muted/80 leading-relaxed mt-3 line-clamp-2"
						>
							{{ mainProduct.description.replace(/<[^>]*>/g, "") }}
						</p>
						<p
							v-else
							class="text-xs sm:text-sm text-brand-muted/80 leading-relaxed mt-3 line-clamp-2"
						>
							Sản phẩm phần cứng công nghệ chính hãng với hiệu năng bứt phá, bảo
							hành ủy quyền toàn quốc.
						</p>
					</div>

					<div class="pt-2">
						<span
							class="text-[11px] text-brand-muted/70 uppercase font-bold tracking-wider block"
						>
							GIÁ ƯU ĐÃI ĐẶC BIỆT
						</span>
						<div class="flex flex-wrap items-baseline gap-3 mt-1">
							<span
								class="text-2xl sm:text-4xl font-black text-brand-red font-display tracking-tight"
							>
								{{ formatPrice(mainProduct.price) }}
							</span>
							<span
								v-if="
									mainProduct.original_price &&
									Number(mainProduct.original_price) > Number(mainProduct.price)
								"
								class="text-xs sm:text-sm text-brand-muted/40 line-through"
							>
								{{ formatPrice(mainProduct.original_price) }}
							</span>
							<span
								v-if="
									calcDiscount(mainProduct.price, mainProduct.original_price)
								"
								class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-red/15 text-brand-red text-[11px] font-bold border border-brand-red/30"
							>
								{{
									calcDiscount(mainProduct.price, mainProduct.original_price)
								}}
							</span>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-3 pt-3">
						<router-link
							:to="`/products/${mainProduct.slug}`"
							class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-lg shadow-brand-red/20 hover:shadow-brand-red/40"
						>
							<ShoppingBag :size="16" />
							<span>XEM CHI TIẾT</span>
						</router-link>
						<router-link
							to="/products"
							class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-card-hover hover:bg-brand-border text-brand-text text-xs sm:text-sm font-bold uppercase tracking-wider border border-brand-border transition-colors"
						>
							<SlidersHorizontal :size="16" />
							<span>TẤT CẢ SẢN PHẨM</span>
						</router-link>
					</div>
				</div>

				<div
					v-else
					class="relative z-20 flex flex-col items-start justify-center gap-4 max-w-xl my-auto"
				>
					<span
						class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-brand-red/20 text-brand-red border border-brand-red/30 tracking-wider uppercase"
					>
						<Flame :size="13" />
						<span>GEARZONE GAMING STORE</span>
					</span>
					<h1
						class="font-display font-black text-2xl sm:text-4xl lg:text-5xl text-brand-text uppercase leading-tight tracking-tight"
					>
						NÂNG TẦM TRẢI NGHIỆM GAMING &amp; ĐỒ HỌA CHUYÊN NGHIỆP
					</h1>
					<p class="text-xs sm:text-sm text-brand-muted/80 leading-relaxed">
						Hệ thống phân phối Laptop Gaming, PC Hi-End, Linh kiện máy tính và
						Gaming Gear chính hãng với chế độ bảo hành uy tín hàng đầu.
					</p>
					<div class="pt-2">
						<router-link
							to="/products"
							class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-lg shadow-brand-red/20"
						>
							<ShoppingBag :size="16" />
							<span>KHÁM PHÁ SẢN PHẨM</span>
						</router-link>
					</div>
				</div>
			</div>

			<div
				v-if="sideProduct1 || sideProduct2"
				class="lg:col-span-4 flex flex-col justify-between gap-4 lg:gap-6"
			>
				<router-link
					v-if="sideProduct1"
					:to="`/products/${sideProduct1.slug}`"
					class="flex-1 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-cyan/40 rounded-2xl p-5 sm:p-6 transition-all duration-300 flex flex-col justify-between group shadow-lg"
				>
					<div class="flex items-center justify-between gap-2">
						<span
							class="text-[11px] font-bold text-brand-cyan uppercase tracking-wider"
						>
							{{ sideProduct1.brand_name }}
						</span>
						<span
							v-if="
								calcDiscount(sideProduct1.price, sideProduct1.original_price)
							"
							class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-brand-red/20 text-brand-red border border-brand-red/30 uppercase"
						>
							{{
								calcDiscount(sideProduct1.price, sideProduct1.original_price)
							}}
						</span>
					</div>

					<div class="my-3">
						<h2
							class="font-display font-bold text-base sm:text-lg text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 leading-snug"
						>
							{{ sideProduct1.name }}
						</h2>
						<p
							v-if="sideProduct1.category_name"
							class="text-xs text-brand-muted/70 mt-1 uppercase"
						>
							{{ sideProduct1.category_name }}
						</p>
					</div>

					<div
						class="flex items-center justify-between pt-3 border-t border-brand-border/60"
					>
						<div>
							<span
								v-if="
									sideProduct1.original_price &&
									Number(sideProduct1.original_price) >
										Number(sideProduct1.price)
								"
								class="text-xs text-brand-muted/40 line-through block"
							>
								{{ formatPrice(sideProduct1.original_price) }}
							</span>
							<span
								class="text-lg sm:text-xl font-black font-display text-brand-red tracking-tight"
							>
								{{ formatPrice(sideProduct1.price) }}
							</span>
						</div>

						<div
							class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 relative bg-brand-border/40 border border-brand-border flex items-center justify-center"
						>
							<img
								v-if="sideProduct1.thumbnail"
								:src="sideProduct1.thumbnail"
								:alt="sideProduct1.name"
								class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
							/>
							<Package v-else :size="24" class="text-brand-muted/40" />
							<div
								class="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs text-brand-text group-hover:bg-brand-red group-hover:text-white flex items-center justify-center transition-colors shadow"
							>
								<ArrowRight :size="13" />
							</div>
						</div>
					</div>
				</router-link>

				<router-link
					v-if="sideProduct2"
					:to="`/products/${sideProduct2.slug}`"
					class="flex-1 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-cyan/40 rounded-2xl p-5 sm:p-6 transition-all duration-300 flex flex-col justify-between group shadow-lg"
				>
					<div class="flex items-center justify-between gap-2">
						<span
							class="text-[11px] font-bold text-brand-cyan uppercase tracking-wider"
						>
							{{ sideProduct2.brand_name || "SẢN PHẨM MỚI" }}
						</span>
						<span
							v-if="
								calcDiscount(sideProduct2.price, sideProduct2.original_price)
							"
							class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-brand-red/20 text-brand-red border border-brand-red/30 uppercase"
						>
							{{
								calcDiscount(sideProduct2.price, sideProduct2.original_price)
							}}
						</span>
					</div>

					<div class="my-3">
						<h2
							class="font-display font-bold text-base sm:text-lg text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 leading-snug"
						>
							{{ sideProduct2.name }}
						</h2>
						<p
							v-if="sideProduct2.category_name"
							class="text-xs text-brand-muted/70 mt-1 uppercase"
						>
							{{ sideProduct2.category_name }}
						</p>
					</div>

					<div
						class="flex items-center justify-between pt-3 border-t border-brand-border/60"
					>
						<div>
							<span
								v-if="
									sideProduct2.original_price &&
									Number(sideProduct2.original_price) >
										Number(sideProduct2.price)
								"
								class="text-xs text-brand-muted/40 line-through block"
							>
								{{ formatPrice(sideProduct2.original_price) }}
							</span>
							<span
								class="text-lg sm:text-xl font-black font-display text-brand-red tracking-tight"
							>
								{{ formatPrice(sideProduct2.price) }}
							</span>
						</div>

						<div
							class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 relative bg-brand-border/40 border border-brand-border flex items-center justify-center"
						>
							<img
								v-if="sideProduct2.thumbnail"
								:src="sideProduct2.thumbnail"
								:alt="sideProduct2.name"
								class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
							/>
							<Package v-else :size="24" class="text-brand-muted/40" />
							<div
								class="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs text-brand-text group-hover:bg-brand-red group-hover:text-white flex items-center justify-center transition-colors shadow"
							>
								<ArrowRight :size="13" />
							</div>
						</div>
					</div>
				</router-link>
			</div>
		</div>
	</section>
</template>
