<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useCartStore } from "../../stores/cart.js";
import { useWishlistStore } from "../../stores/wishlist.js";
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
	Package,
	ChevronLeft,
	ChevronRight,
} from "@lucide/vue";

const route = useRoute();
const router = useRouter();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

const products = ref([]);
const categories = ref([]);
const brands = ref([]);
const isLoading = ref(true);
const isMobileFilterOpen = ref(false);

const selectedCategory = ref("all");
const selectedBrands = ref([]);
const selectedPrice = ref("all");
const selectedSpecs = ref({});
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

const categorySpecsConfig = {
	"laptop-gaming": [
		{
			key: "gpu",
			title: "CARD ĐỒ HỌA (GPU)",
			options: ["RTX 4090", "RTX 4080", "RTX 4070"],
		},
		{
			key: "cpu",
			title: "VI XỬ LÝ (CPU)",
			options: ["Core i9", "Core i7", "Core Ultra 9"],
		},
		{
			key: "ram",
			title: "DUNG LƯỢNG RAM",
			options: ["64GB", "32GB", "16GB"],
		},
	],
	"ban-phim-co": [
		{
			key: "switch",
			title: "LOẠI SWITCH",
			options: ["Magnetic", "Linear", "Mechanical"],
		},
		{
			key: "layout",
			title: "LAYOUT PHÍM",
			options: ["60%", "75%", "Full-size"],
		},
		{
			key: "connection",
			title: "KẾT NỐI",
			options: ["Wireless", "Bluetooth", "Type-C"],
		},
	],
	"chuot-gaming": [
		{
			key: "weight",
			title: "TRỌNG LƯỢNG",
			options: ["54g", "60g"],
		},
		{
			key: "polling",
			title: "TẦN SỐ QUÉT",
			options: ["8000Hz", "1000Hz"],
		},
		{
			key: "sensor",
			title: "CẢM BIẾN",
			options: ["HERO 2", "Focus Pro", "AimPoint"],
		},
	],
	"man-hinh-gaming": [
		{
			key: "panel",
			title: "TẤM NỀN",
			options: ["QD-OLED", "OLED", "Mini LED", "IPS"],
		},
		{
			key: "refresh_rate",
			title: "TẦN SỐ QUÉT",
			options: ["360Hz", "240Hz", "165Hz"],
		},
		{
			key: "resolution",
			title: "ĐỘ PHÂN GIẢI",
			options: ["Dual QHD", "2K QHD", "4K UHD"],
		},
	],
	"tai-nghe-gaming": [
		{
			key: "features",
			title: "TÍNH NĂNG NỔI BẬT",
			options: ["Chống ồn ANC", "Hi-Res Audio", "Pin kép Hot-swap"],
		},
		{
			key: "connection",
			title: "KẾT NỐI",
			options: ["Wireless 2.4GHz", "Bluetooth", "Type-C"],
		},
	],
	"linh-kien-vga": [
		{
			key: "chip",
			title: "DÒNG CHIP GPU",
			options: ["RTX 4080 SUPER", "RTX 4070 Ti SUPER"],
		},
		{
			key: "vram",
			title: "BỘ NHỚ VRAM",
			options: ["16GB GDDR6X", "12GB", "8GB"],
		},
	],
};

const currentCategorySlug = computed(() => {
	if (selectedCategory.value === "all") return "all";
	const cat = categories.value.find(
		(c) =>
			String(c.id) === String(selectedCategory.value) ||
			c.slug === selectedCategory.value,
	);
	return cat ? cat.slug : selectedCategory.value;
});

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

const dynamicSpecsFilters = computed(() => {
	return categorySpecsConfig[currentCategorySlug.value] || [];
});

const totalProductsCount = computed(
	() => pagination.value.total || products.value.length,
);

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

const toggleSpec = (key, opt) => {
	if (!selectedSpecs.value[key]) {
		selectedSpecs.value[key] = [];
	}
	const index = selectedSpecs.value[key].indexOf(opt);
	if (index === -1) {
		selectedSpecs.value[key].push(opt);
	} else {
		selectedSpecs.value[key].splice(index, 1);
		if (selectedSpecs.value[key].length === 0) {
			delete selectedSpecs.value[key];
		}
	}
	pagination.value.page = 1;
	fetchProducts();
};

const isSpecSelected = (key, opt) => {
	return selectedSpecs.value[key]?.includes(opt) || false;
};

const selectCategoryFilter = async (catIdOrSlug) => {
	selectedCategory.value = catIdOrSlug;
	selectedBrands.value = [];
	selectedSpecs.value = {};
	pagination.value.page = 1;

	// Push route query
	if (catIdOrSlug === "all") {
		router.push({
			path: "/products",
			query: searchQuery.value ? { search: searchQuery.value } : {},
		});
	} else {
		router.push({
			path: "/products",
			query: {
				category: catIdOrSlug,
				...(searchQuery.value ? { search: searchQuery.value } : {}),
			},
		});
	}

	await fetchBrands();
	await fetchProducts();
};

const selectPriceRange = (rangeId) => {
	selectedPrice.value = rangeId;
	pagination.value.page = 1;
	fetchProducts();
};

const resetFilters = async () => {
	selectedCategory.value = "all";
	selectedPrice.value = "all";
	selectedBrands.value = [];
	selectedSpecs.value = {};
	searchQuery.value = "";
	sortBy.value = "newest";
	pagination.value.page = 1;
	router.push({ path: "/products" });
	await fetchBrands();
	await fetchProducts();
};

const goToPage = (page) => {
	if (page >= 1 && page <= pagination.value.totalPage) {
		pagination.value.page = page;
		fetchProducts();
		window.scrollTo({ top: 0, behavior: "smooth" });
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
			image_url: product.thumbnail || product.images?.[0]?.image_url || "",
		},
		1,
	);

	toast.success(`Đã thêm "${product.name}" vào giỏ hàng!`);
};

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
		let url = "/brands";
		if (selectedCategory.value && selectedCategory.value !== "all") {
			const activeCat = categories.value.find(
				(c) =>
					String(c.id) === String(selectedCategory.value) ||
					c.slug === selectedCategory.value,
			);
			if (activeCat) {
				url = `/brands/category/${activeCat.id}`;
			}
		}

		const res = await api.get(url);
		brands.value = (res.data?.brands || []).filter((b) => b.status === 1);
	} catch (error) {
		console.error("Không thể tải thương hiệu theo danh mục:", error);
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

		// Multi-brand filter
		if (selectedBrands.value.length > 1) {
			list = list.filter((p) => selectedBrands.value.includes(p.brand_id));
		}

		// Technical specifications filter
		const activeSpecKeys = Object.keys(selectedSpecs.value);
		if (activeSpecKeys.length > 0) {
			list = list.filter((p) => {
				const specJson = p.specifications
					? JSON.stringify(p.specifications)
					: "";
				const fullText = (
					specJson +
					" " +
					(p.description || "") +
					" " +
					(p.name || "")
				).toLowerCase();
				return activeSpecKeys.every((key) => {
					const opts = selectedSpecs.value[key] || [];
					if (opts.length === 0) return true;
					return opts.some((opt) => {
						const cleanOpt = opt
							.toLowerCase()
							.replace(/\(.*?\)/g, "")
							.trim();
						return fullText.includes(cleanOpt);
					});
				});
			});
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
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

watch(
	() => route.query,
	async (newQuery) => {
		if (newQuery.category) {
			selectedCategory.value = newQuery.category;
			selectedBrands.value = [];
			selectedSpecs.value = {};
			await fetchBrands();
		} else if (!newQuery.category && selectedCategory.value !== "all") {
			selectedCategory.value = "all";
			selectedBrands.value = [];
			selectedSpecs.value = {};
			await fetchBrands();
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

		if (newQuery.search !== undefined) {
			searchQuery.value = newQuery.search || "";
		}

		fetchProducts();
	},
);

onMounted(async () => {
	await fetchCategories();

	if (route.query.category) {
		selectedCategory.value = route.query.category;
	}

	await fetchBrands();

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
						DANH MỤC
					</h4>
					<div class="space-y-1 text-xs">
						<button
							type="button"
							@click="selectCategoryFilter('all')"
							class="w-full px-2.5 py-1.5 rounded-lg text-left transition-colors flex items-center justify-between cursor-pointer"
							:class="
								selectedCategory === 'all'
									? 'bg-brand-card-hover text-brand-cyan font-bold border border-brand-cyan/20'
									: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/30'
							"
						>
							<span>Tất cả sản phẩm</span>
						</button>
						<button
							v-for="cat in categories"
							:key="cat.id"
							type="button"
							@click="selectCategoryFilter(cat.slug)"
							class="w-full px-2.5 py-1.5 rounded-lg text-left transition-colors flex items-center justify-between cursor-pointer"
							:class="
								selectedCategory === cat.slug ||
								String(selectedCategory) === String(cat.id)
									? 'bg-brand-card-hover text-brand-cyan font-bold border border-brand-cyan/20'
									: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/30'
							"
						>
							<span>{{ cat.name }}</span>
						</button>
					</div>
				</div>

				<div class="space-y-3 pt-3 border-t border-brand-border/60">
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

				<div
					v-for="specGroup in dynamicSpecsFilters"
					:key="specGroup.key"
					class="space-y-3 pt-3 border-t border-brand-border/60"
				>
					<h4
						class="text-xs font-bold text-brand-text uppercase tracking-wider"
					>
						{{ specGroup.title }}
					</h4>
					<div class="space-y-2 text-xs">
						<label
							v-for="opt in specGroup.options"
							:key="opt"
							@click.prevent="toggleSpec(specGroup.key, opt)"
							class="flex items-center justify-between cursor-pointer hover:text-brand-cyan transition-colors"
							:class="
								isSpecSelected(specGroup.key, opt)
									? 'text-brand-text font-semibold'
									: 'text-brand-muted'
							"
						>
							<span class="flex items-center gap-2">
								<span
									class="w-4 h-4 rounded border flex items-center justify-center transition-colors"
									:class="
										isSpecSelected(specGroup.key, opt)
											? 'bg-brand-red border-brand-red text-white'
											: 'border-brand-border bg-brand-card'
									"
								>
									<Check v-if="isSpecSelected(specGroup.key, opt)" :size="12" />
								</span>
								<span>{{ opt }}</span>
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
								<span class="text-[10px] font-medium uppercase tracking-wider"
									>Chưa có ảnh</span
								>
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
								<span
									v-if="item.brand_name"
									class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shadow-sm bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30"
								>
									{{ item.brand_name }}
								</span>
							</div>

							<button
								type="button"
								@click.prevent.stop="wishlistStore.toggleWishlist(item)"
								class="w-8 h-8 rounded-full bg-black/50 hover:bg-brand-red backdrop-blur-xs text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer absolute top-2.5 right-2.5"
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
									class="flex items-center gap-1.5 text-xs text-brand-muted mb-1.5"
								>
									<span class="text-[10px] uppercase font-bold text-brand-cyan">
										{{ item.category_name }}
									</span>
									<span
										class="w-1 h-1 rounded-full bg-brand-muted/40 inline-block"
									></span>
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
								class="flex items-end justify-between gap-2 pt-3 mt-3 border-t border-brand-border/60"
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
										class="text-lg font-black font-display text-brand-red tracking-tight"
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

				<div
					v-else
					class="py-20 text-center space-y-4 bg-brand-card rounded-2xl border border-brand-border p-6 shadow-lg"
				>
					<div
						class="w-16 h-16 mx-auto rounded-2xl bg-brand-border/40 flex items-center justify-center text-brand-muted/40 shadow-inner"
					>
						<PackageX :size="32" />
					</div>
					<div class="space-y-1">
						<h3 class="font-bold text-base text-brand-text">
							Không tìm thấy sản phẩm phù hợp
						</h3>
						<p class="text-xs text-brand-muted max-w-sm mx-auto">
							Vui lòng thử điều chỉnh lại bộ lọc thương hiệu, thông số hoặc mức
							giá tìm kiếm của bạn.
						</p>
					</div>
					<button
						type="button"
						@click="resetFilters"
						class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white text-xs font-bold transition-all shadow-md cursor-pointer"
					>
						<Sparkles :size="14" />
						<span>Xóa bộ lọc &amp; Xem tất cả</span>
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
						class="w-9 h-9 rounded-xl text-xs font-bold transition-colors cursor-pointer"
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
					<h4 class="text-xs font-bold text-brand-text uppercase">DANH MỤC</h4>
					<div class="space-y-1 text-xs">
						<button
							type="button"
							@click="selectCategoryFilter('all')"
							class="w-full px-2.5 py-1.5 rounded-lg text-left transition-colors flex items-center justify-between cursor-pointer"
							:class="
								selectedCategory === 'all'
									? 'bg-brand-card-hover text-brand-cyan font-bold border border-brand-cyan/20'
									: 'text-brand-muted hover:text-brand-text'
							"
						>
							<span>Tất cả sản phẩm</span>
						</button>
						<button
							v-for="cat in categories"
							:key="cat.id"
							type="button"
							@click="selectCategoryFilter(cat.slug)"
							class="w-full px-2.5 py-1.5 rounded-lg text-left transition-colors flex items-center justify-between cursor-pointer"
							:class="
								selectedCategory === cat.slug ||
								String(selectedCategory) === String(cat.id)
									? 'bg-brand-card-hover text-brand-cyan font-bold border border-brand-cyan/20'
									: 'text-brand-muted hover:text-brand-text'
							"
						>
							<span>{{ cat.name }}</span>
						</button>
					</div>
				</div>

				<div class="space-y-3 pt-3 border-t border-brand-border/60">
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

				<div
					v-for="specGroup in dynamicSpecsFilters"
					:key="specGroup.key"
					class="space-y-3 pt-3 border-t border-brand-border/60"
				>
					<h4 class="text-xs font-bold text-brand-text uppercase">
						{{ specGroup.title }}
					</h4>
					<div class="space-y-2 text-xs">
						<label
							v-for="opt in specGroup.options"
							:key="opt"
							@click.prevent="toggleSpec(specGroup.key, opt)"
							class="flex items-center justify-between cursor-pointer"
							:class="
								isSpecSelected(specGroup.key, opt)
									? 'text-brand-text font-bold'
									: 'text-brand-muted'
							"
						>
							<span class="flex items-center gap-2">
								<span
									class="w-4 h-4 rounded border flex items-center justify-center"
									:class="
										isSpecSelected(specGroup.key, opt)
											? 'bg-brand-red border-brand-red text-white'
											: 'border-brand-border'
									"
								>
									<Check v-if="isSpecSelected(specGroup.key, opt)" :size="12" />
								</span>
								<span>{{ opt }}</span>
							</span>
						</label>
					</div>
				</div>

				<button
					type="button"
					@click="isMobileFilterOpen = false"
					class="w-full py-2.5 rounded-xl bg-brand-red text-white font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer mt-4"
				>
					Áp dụng bộ lọc
				</button>
			</div>
		</div>
	</div>
</template>
