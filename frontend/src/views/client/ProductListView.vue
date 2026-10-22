<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	Filter,
	Heart,
	Star,
	ShoppingCart,
	SlidersHorizontal,
	X,
	Check,
	Loader2,
	PackageX,
	Sparkles,
	ChevronLeft,
	ChevronRight,
} from "@lucide/vue";

const route = useRoute();
const router = useRouter();
const cartStore = useCartStore();
const toast = useToastStore();

// ====================================================

const products = ref([]);
const categories = ref([]);
const brands = ref([]);
const isLoading = ref(true);
const isMobileFilterOpen = ref(false);

const selectedCategory = ref("all");
const selectedBrands = ref([]);
const selectedPrice = ref("all");
const sortBy = ref("newest");
const searchQuery = ref("");

const pagination = ref({
	page: 1,
	limit: 12,
	total: 0,
	totalPage: 1,
});

const priceRanges = [
	{ id: "all", label: "Tất cả mức giá", min: undefined, max: undefined },
	{ id: "under-10", label: "Dưới 10 triệu", min: 0, max: 10000000 },
	{ id: "10-25", label: "10 - 25 triệu", min: 10000000, max: 25000000 },
	{ id: "25-50", label: "25 - 50 triệu", min: 25000000, max: 50000000 },
	{ id: "over-50", label: "Trên 50 triệu", min: 50000000, max: undefined },
];

const sortOptions = [
	{ id: "newest", label: "Mới nhất", value: "newest" },
	{ id: "price-asc", label: "Giá thấp → cao", value: "price_asc" },
	{ id: "price-desc", label: "Giá cao → thấp", value: "price_desc" },
];

// ====================================================

const currentCategoryName = computed(() => {
	if (searchQuery.value) return `Tìm kiếm: "${searchQuery.value}"`;
	if (selectedCategory.value === "all") return "TẤT CẢ SẢN PHẨM";
	const cat = categories.value.find(
		(c) =>
			String(c.id) === String(selectedCategory.value) ||
			c.slug === selectedCategory.value,
	);
	return cat ? cat.name.toUpperCase() : "DANH MỤC SẢN PHẨM";
});

const totalProductsCount = computed(
	() => pagination.value.total || products.value.length,
);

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

const toggleBrand = (brandId) => {
	const index = selectedBrands.value.indexOf(brandId);
	if (index === -1) {
		selectedBrands.value.push(brandId);
	} else {
		selectedBrands.value.splice(index, 1);
	}
	pagination.value.page = 1;
	fetchProducts();
};

const selectCategoryFilter = (catIdOrSlug) => {
	selectedCategory.value = catIdOrSlug;
	pagination.value.page = 1;
	fetchProducts();
};

const selectPriceRange = (rangeId) => {
	selectedPrice.value = rangeId;
	pagination.value.page = 1;
	fetchProducts();
};

const resetFilters = () => {
	selectedCategory.value = "all";
	selectedPrice.value = "all";
	selectedBrands.value = [];
	searchQuery.value = "";
	sortBy.value = "newest";
	pagination.value.page = 1;
	fetchProducts();
};

const goToPage = (page) => {
	if (page >= 1 && page <= pagination.value.totalPage) {
		pagination.value.page = page;
		fetchProducts();
		window.scrollTo({ top: 0, behavior: "smooth" });
	}
};

// ====================================================

const fetchCategories = async () => {
	try {
		const res = await api.get("/categories");
		categories.value = (res.data?.categories || []).filter(
			(c) => c.status === 1,
		);
	} catch (error) {
		console.error("Không thể tải danh mục:", error);
	}
};

const fetchBrands = async () => {
	try {
		const res = await api.get("/brands");
		brands.value = (res.data?.brands || []).filter((b) => b.status === 1);
	} catch (error) {
		console.error("Không thể tải thương hiệu:", error);
	}
};

const fetchProducts = async () => {
	isLoading.value = true;
	try {
		const params = {
			page: pagination.value.page,
			limit: pagination.value.limit,
			status: 1,
		};

		// Sort
		const sortOpt = sortOptions.find((s) => s.id === sortBy.value);
		if (sortOpt) {
			params.sort = sortOpt.value;
		}

		// Category
		if (selectedCategory.value && selectedCategory.value !== "all") {
			const cat = categories.value.find(
				(c) =>
					String(c.id) === String(selectedCategory.value) ||
					c.slug === selectedCategory.value,
			);
			if (cat) {
				params.category_id = cat.id;
			}
		}

		// Brand
		if (selectedBrands.value.length === 1) {
			params.brand_id = selectedBrands.value[0];
		}

		// Price Range
		const range = priceRanges.find((r) => r.id === selectedPrice.value);
		if (range) {
			if (range.min !== undefined) params.minPrice = range.min;
			if (range.max !== undefined) params.maxPrice = range.max;
		}

		// Search
		if (searchQuery.value && searchQuery.value.trim()) {
			params.search = searchQuery.value.trim();
		}

		const res = await api.get("/products", { params });

		const prodContainer = res.data?.products;
		let list = Array.isArray(prodContainer)
			? prodContainer
			: prodContainer?.products || [];

		// Client-side multi-brand filter if multiple brands selected
		if (selectedBrands.value.length > 1) {
			list = list.filter((p) => selectedBrands.value.includes(p.brand_id));
		}

		products.value = list;

		const pag = prodContainer?.pagination || res.data?.pagination;
		if (pag) {
			pagination.value = {
				page: pag.page,
				limit: pag.limit,
				total: pag.total,
				totalPage: pag.totalPage || 1,
			};
		}
	} catch (error) {
		console.error("Không thể tải danh sách sản phẩm:", error);
		toast.error(error.message || "Không thể tải danh sách sản phẩm!");
	} finally {
		isLoading.value = false;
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

watch(
	() => route.query,
	(newQuery) => {
		if (newQuery.category) {
			selectedCategory.value = newQuery.category;
		}
		if (newQuery.brand) {
			const matchedBrand = brands.value.find(
				(b) =>
					String(b.id) === String(newQuery.brand) || b.slug === newQuery.brand,
			);
			if (matchedBrand) {
				selectedBrands.value = [matchedBrand.id];
			}
		}
		if (newQuery.search) {
			searchQuery.value = newQuery.search;
		}
		fetchProducts();
	},
);

onMounted(async () => {
	await Promise.all([fetchCategories(), fetchBrands()]);

	if (route.query.category) {
		selectedCategory.value = route.query.category;
	}
	if (route.query.brand) {
		const matchedBrand = brands.value.find(
			(b) =>
				String(b.id) === String(route.query.brand) ||
				b.slug === route.query.brand,
		);
		if (matchedBrand) {
			selectedBrands.value = [matchedBrand.id];
		}
	}
	if (route.query.search) {
		searchQuery.value = route.query.search;
	}

	await fetchProducts();
});
</script>

<template>
	<div class="w-full space-y-6">
		<div class="space-y-3">
			<div
				class="flex items-center gap-2 text-xs text-brand-muted/70 flex-wrap"
			>
				<router-link to="/" class="hover:text-brand-cyan transition-colors">
					Trang chủ
				</router-link>
				<span>/</span>
				<router-link
					to="/products"
					class="hover:text-brand-cyan transition-colors"
				>
					Sản phẩm
				</router-link>
				<span v-if="selectedCategory !== 'all'">/</span>
				<span
					v-if="selectedCategory !== 'all'"
					class="text-brand-text font-medium"
				>
					{{ currentCategoryName }}
				</span>
			</div>

			<div
				class="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1"
			>
				<div class="flex items-center gap-3">
					<div class="w-1.5 h-8 bg-brand-red rounded-full shrink-0"></div>
					<h1
						class="text-2xl sm:text-3xl font-black font-display text-brand-text uppercase tracking-wider flex items-center gap-3"
					>
						<span>{{ currentCategoryName }}</span>
						<span
							class="text-xs font-bold font-sans px-2.5 py-0.5 rounded-full bg-brand-border text-brand-cyan border border-brand-border"
						>
							{{ totalProductsCount }} sản phẩm
						</span>
					</h1>
				</div>

				<div
					class="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar"
				>
					<button
						type="button"
						@click="selectCategoryFilter('all')"
						class="px-3.5 py-1.5 rounded-lg font-bold whitespace-nowrap transition-all cursor-pointer shadow-sm"
						:class="
							selectedCategory === 'all'
								? 'bg-brand-red text-white'
								: 'bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text'
						"
					>
						Tất cả
					</button>

					<button
						v-for="cat in categories"
						:key="cat.id"
						type="button"
						@click="selectCategoryFilter(cat.id)"
						class="px-3.5 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
						:class="
							String(selectedCategory) === String(cat.id) ||
							selectedCategory === cat.slug
								? 'bg-brand-red border-brand-red text-white shadow-sm'
								: 'bg-brand-card hover:bg-brand-card-hover border-brand-border text-brand-muted hover:text-brand-text'
						"
					>
						{{ cat.name }}
					</button>
				</div>
			</div>
		</div>

		<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
			<aside
				class="hidden lg:block lg:col-span-3 space-y-5 bg-brand-card border border-brand-border rounded-2xl p-5 shadow-lg"
			>
				<div
					class="flex items-center justify-between pb-3 border-b border-brand-border/60"
				>
					<div class="flex items-center gap-2">
						<SlidersHorizontal :size="16" class="text-brand-cyan" />
						<span
							class="font-bold text-sm text-brand-text uppercase font-display tracking-wider"
						>
							BỘ LỌC TÌM KIẾM
						</span>
					</div>
					<button
						type="button"
						@click="resetFilters"
						class="text-[11px] text-brand-red hover:underline font-semibold cursor-pointer"
					>
						Xóa tất cả
					</button>
				</div>

				<div class="space-y-3">
					<h4
						class="text-xs font-bold text-brand-text uppercase tracking-wider"
					>
						KHOẢNG GIÁ
					</h4>
					<div class="grid grid-cols-1 gap-2 text-xs">
						<button
							v-for="range in priceRanges"
							:key="range.id"
							type="button"
							@click="selectPriceRange(range.id)"
							class="p-2 rounded-lg border text-left font-medium transition-colors cursor-pointer"
							:class="
								selectedPrice === range.id
									? 'bg-brand-card-hover border-brand-red text-brand-red font-bold'
									: 'bg-brand-border/40 hover:bg-brand-card-hover border-brand-border text-brand-muted hover:text-brand-text'
							"
						>
							{{ range.label }}
						</button>
					</div>
				</div>

				<div
					v-if="brands.length > 0"
					class="space-y-3 pt-3 border-t border-brand-border/60"
				>
					<h4
						class="text-xs font-bold text-brand-text uppercase tracking-wider"
					>
						THƯƠNG HIỆU
					</h4>
					<div class="space-y-2 text-xs max-h-56 overflow-y-auto pr-1">
						<label
							v-for="b in brands"
							:key="b.id"
							@click.prevent="toggleBrand(b.id)"
							class="flex items-center justify-between cursor-pointer hover:text-brand-cyan transition-colors"
							:class="
								selectedBrands.includes(b.id)
									? 'text-brand-text font-semibold'
									: 'text-brand-muted'
							"
						>
							<span class="flex items-center gap-2">
								<span
									class="w-4 h-4 rounded border flex items-center justify-center transition-colors"
									:class="
										selectedBrands.includes(b.id)
											? 'bg-brand-red border-brand-red text-white'
											: 'border-brand-border bg-brand-card'
									"
								>
									<Check v-if="selectedBrands.includes(b.id)" :size="12" />
								</span>
								<span>{{ b.name }}</span>
							</span>
						</label>
					</div>
				</div>
			</aside>

			<main class="lg:col-span-9 space-y-6">
				<div
					class="bg-brand-card border border-brand-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md"
				>
					<div
						class="w-full flex items-center justify-between gap-2 text-xs flex-wrap"
					>
						<button
							type="button"
							@click="isMobileFilterOpen = true"
							class="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-red text-white font-bold text-xs"
						>
							<Filter :size="14" />
							<span>Bộ lọc</span>
						</button>

						<div
							class="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-auto"
						>
							<span
								class="text-brand-muted/70 font-semibold uppercase hidden sm:inline"
							>
								SẮP XẾP THEO:
							</span>
							<div class="flex items-center gap-1.5 flex-wrap">
								<button
									v-for="opt in sortOptions"
									:key="opt.id"
									type="button"
									@click="
										sortBy = opt.id;
										fetchProducts();
									"
									class="px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
									:class="
										sortBy === opt.id
											? 'bg-brand-red text-white font-bold shadow-sm'
											: 'bg-brand-border/40 hover:bg-brand-card-hover text-brand-muted hover:text-brand-text'
									"
								>
									{{ opt.label }}
								</button>
							</div>
						</div>
					</div>
				</div>

				<div
					v-if="isLoading"
					class="py-24 text-center space-y-3 bg-brand-card rounded-2xl border border-brand-border shadow-lg"
				>
					<Loader2 class="animate-spin text-brand-red mx-auto" :size="32" />
					<p class="text-xs text-brand-muted">Đang tải danh sách sản phẩm...</p>
				</div>

				<div
					v-else-if="products.length > 0"
					class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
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
									'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=600&auto=format&fit=crop'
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
						</router-link>

						<div class="p-4 flex flex-col justify-between flex-1">
							<div>
								<div
									class="flex items-center gap-1.5 text-xs text-brand-muted mb-1.5"
								>
									<span class="text-[10px] uppercase font-bold text-brand-cyan">
										{{ item.category_name }}
									</span>
									<span class="text-brand-muted/40">•</span>
									<span class="text-[11px] text-emerald-400 font-medium">
										Còn {{ item.stock_quantity }}
									</span>
								</div>

								<router-link
									:to="`/products/${item.slug}`"
									class="font-bold text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 min-h-10 leading-snug block"
								>
									{{ item.name }}
								</router-link>
							</div>

							<div
								class="flex items-end justify-between gap-2 pt-3 mt-3 border-t border-brand-border/50"
							>
								<div>
									<span
										v-if="Number(item.original_price) > Number(item.price)"
										class="text-xs text-brand-muted/40 line-through block"
									>
										{{ formatPrice(item.original_price) }}
									</span>
									<span
										class="text-xl font-black font-display text-brand-red tracking-tight"
									>
										{{ formatPrice(item.price) }}
									</span>
								</div>
								<button
									type="button"
									@click.stop.prevent="handleAddToCart(item)"
									class="w-9 h-9 rounded-xl bg-brand-border/60 hover:bg-brand-red text-brand-cyan hover:text-white border border-brand-border flex items-center justify-center transition-colors shadow cursor-pointer"
									title="Thêm vào giỏ"
								>
									<ShoppingCart :size="16" />
								</button>
							</div>
						</div>
					</div>
				</div>

				<div
					v-else
					class="py-20 text-center space-y-4 max-w-sm mx-auto bg-brand-card rounded-2xl border border-brand-border p-8"
				>
					<div
						class="w-20 h-20 mx-auto rounded-3xl bg-brand-border/40 flex items-center justify-center text-brand-muted/40 shadow-inner"
					>
						<PackageX :size="40" class="text-brand-muted/40" />
					</div>
					<div>
						<h3
							class="text-base font-bold font-display uppercase tracking-wider text-brand-text"
						>
							Không tìm thấy sản phẩm
						</h3>
						<p class="text-xs text-brand-muted mt-1">
							Không có sản phẩm nào phù hợp với bộ lọc hiện tại của bạn.
						</p>
					</div>
					<button
						type="button"
						@click="resetFilters"
						class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
					>
						<Sparkles :size="14" />
						<span>Xóa bộ lọc</span>
					</button>
				</div>

				<div
					v-if="pagination.totalPage > 1"
					class="flex items-center justify-center gap-2 pt-6"
				>
					<button
						type="button"
						@click="goToPage(pagination.page - 1)"
						:disabled="pagination.page <= 1"
						class="px-3.5 py-2 rounded-xl bg-brand-card hover:bg-brand-card-hover disabled:opacity-40 disabled:cursor-not-allowed border border-brand-border text-brand-muted hover:text-brand-text text-xs font-bold transition-colors cursor-pointer"
					>
						← Trước
					</button>

					<button
						v-for="p in pagination.totalPage"
						:key="p"
						type="button"
						@click="goToPage(p)"
						class="w-9 h-9 rounded-xl font-bold text-xs transition-colors cursor-pointer"
						:class="
							pagination.page === p
								? 'bg-brand-red text-white shadow-md'
								: 'bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text'
						"
					>
						{{ p }}
					</button>

					<button
						type="button"
						@click="goToPage(pagination.page + 1)"
						:disabled="pagination.page >= pagination.totalPage"
						class="px-3.5 py-2 rounded-xl bg-brand-card hover:bg-brand-card-hover disabled:opacity-40 disabled:cursor-not-allowed border border-brand-border text-brand-muted hover:text-brand-text text-xs font-bold transition-colors cursor-pointer"
					>
						Sau →
					</button>
				</div>
			</main>
		</div>

		<div
			v-if="isMobileFilterOpen"
			@click="isMobileFilterOpen = false"
			class="lg:hidden fixed inset-0 bg-black/60 z-50 backdrop-blur-xs"
		>
			<div
				@click.stop
				class="w-4/5 max-w-sm h-full bg-brand-card p-5 overflow-y-auto space-y-5 border-r border-brand-border"
			>
				<div
					class="flex items-center justify-between pb-3 border-b border-brand-border/60"
				>
					<div class="flex items-center gap-2">
						<span
							class="font-bold text-sm text-brand-text uppercase font-display tracking-wider"
						>
							BỘ LỌC TÌM KIẾM
						</span>
						<button
							type="button"
							@click="resetFilters"
							class="text-[11px] text-brand-red hover:underline font-semibold cursor-pointer ml-2"
						>
							Xóa tất cả
						</button>
					</div>
					<button
						type="button"
						@click="isMobileFilterOpen = false"
						class="text-brand-muted hover:text-white p-1"
					>
						<X :size="20" />
					</button>
				</div>

				<div class="space-y-3">
					<h4 class="text-xs font-bold text-brand-text uppercase">
						KHOẢNG GIÁ
					</h4>
					<div class="grid grid-cols-1 gap-2 text-xs">
						<button
							v-for="range in priceRanges"
							:key="range.id"
							type="button"
							@click="selectPriceRange(range.id)"
							class="p-2 rounded-lg border text-left font-medium"
							:class="
								selectedPrice === range.id
									? 'bg-brand-card-hover border-brand-red text-brand-red font-bold'
									: 'border-brand-border text-brand-muted'
							"
						>
							{{ range.label }}
						</button>
					</div>
				</div>

				<div
					v-if="brands.length > 0"
					class="space-y-3 pt-3 border-t border-brand-border/60"
				>
					<h4 class="text-xs font-bold text-brand-text uppercase">
						THƯƠNG HIỆU
					</h4>
					<div class="space-y-2 text-xs max-h-56 overflow-y-auto pr-1">
						<label
							v-for="b in brands"
							:key="b.id"
							@click.prevent="toggleBrand(b.id)"
							class="flex items-center justify-between cursor-pointer"
							:class="
								selectedBrands.includes(b.id)
									? 'text-brand-text font-bold'
									: 'text-brand-muted'
							"
						>
							<span class="flex items-center gap-2">
								<span
									class="w-4 h-4 rounded border flex items-center justify-center"
									:class="
										selectedBrands.includes(b.id)
											? 'bg-brand-red border-brand-red text-white'
											: 'border-brand-border'
									"
								>
									<Check v-if="selectedBrands.includes(b.id)" :size="12" />
								</span>
								<span>{{ b.name }}</span>
							</span>
						</label>
					</div>
				</div>

				<button
					type="button"
					@click="isMobileFilterOpen = false"
					class="w-full py-2.5 rounded-xl bg-brand-red text-white font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer"
				>
					Áp dụng bộ lọc
				</button>
			</div>
		</div>
	</div>
</template>
