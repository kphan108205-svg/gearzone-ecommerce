<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.js";
import { useCartStore } from "../../stores/cart.js";
import { useWishlistStore } from "../../stores/wishlist.js";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	ShoppingCart,
	Heart,
	Star,
	ShieldCheck,
	RefreshCw,
	Truck,
	CreditCard,
	Headphones,
	FileText,
	Cpu,
	MessageSquare,
	Edit3,
	Loader2,
	PackageX,
	Package,
	Sparkles,
	CheckCircle2,
	LogIn,
	ChevronLeft,
	ChevronRight,
	AlertCircle,
} from "@lucide/vue";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();
const toast = useToastStore();

const product = ref(null);
const reviews = ref([]);
const reviewsStats = ref({ total_reviews: 0, average_rating: 5.0 });

const isLoading = ref(true);
const isReviewsLoading = ref(false);
const isSubmittingReview = ref(false);

const activeTab = ref("desc"); // 'desc' | 'specs' | 'reviews'
const currentImageIndex = ref(0);
const quantity = ref(1);
const isReviewFormOpen = ref(false);
const reviewEligibility = ref(null);
const isCheckingEligibility = ref(false);

const isWishlisted = computed(() => {
	if (!product.value) return false;
	return wishlistStore.isInWishlist(product.value.id);
});

const newReview = ref({
	rating: 5,
	content: "",
});

const currentImage = computed(() => {
	if (!product.value) return "";
	if (product.value.images && product.value.images.length > 0) {
		return (
			product.value.images[currentImageIndex.value]?.image_url ||
			product.value.images[0].image_url
		);
	}
	return product.value.thumbnail || "";
});

const formattedPrice = computed(() => {
	if (!product.value) return "0đ";
	return (
		(Number(product.value.price) * quantity.value).toLocaleString("vi-VN") + "đ"
	);
});

const formattedOriginalPrice = computed(() => {
	if (!product.value || !product.value.original_price) return "";
	return (
		(Number(product.value.original_price) * quantity.value).toLocaleString(
			"vi-VN",
		) + "đ"
	);
});

const savingsAmount = computed(() => {
	if (!product.value || !product.value.original_price) return null;
	const diff =
		(Number(product.value.original_price) - Number(product.value.price)) *
		quantity.value;
	return diff > 0 ? diff.toLocaleString("vi-VN") + "đ" : null;
});

const discountPercent = computed(() => {
	if (!product.value || !product.value.original_price) return 0;
	const op = Number(product.value.original_price);
	const p = Number(product.value.price);
	if (op <= p) return 0;
	return Math.round(((op - p) / op) * 100);
});

const parsedSpecifications = computed(() => {
	if (!product.value?.specifications) return {};
	if (typeof product.value.specifications === "string") {
		try {
			return JSON.parse(product.value.specifications || "{}");
		} catch {
			return {};
		}
	}
	return product.value.specifications || {};
});

const totalSpecsCount = computed(
	() => Object.keys(parsedSpecifications.value).length,
);

const quickSpecsList = computed(() => {
	const specs = parsedSpecifications.value;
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
			(!found.CPU || normK === "cpu" || normK === "vi xử lý")
		) {
			found.CPU = valStr.split("(")[0].trim();
		} else if (
			(normK === "ram" ||
				normK === "dung lượng ram" ||
				normK === "bộ nhớ ram") &&
			(!found.RAM || normK === "dung lượng ram")
		) {
			found.RAM = /^\d+$/.test(valStr) ? `${valStr}GB` : valStr;
		} else if (
			(normK === "vga" ||
				normK === "gpu" ||
				normK === "card đồ họa" ||
				normK === "card màn hình" ||
				normK === "chipset") &&
			!found.VGA
		) {
			found.VGA = valStr.split("(")[0].trim();
		} else if (
			(normK === "ổ cứng" ||
				normK === "ssd" ||
				normK === "dung lượng ssd" ||
				normK === "dung lượng ổ cứng" ||
				normK === "lưu trữ") &&
			!found["Ổ cứng"]
		) {
			found["Ổ cứng"] = /^\d+$/.test(valStr) ? `${valStr}GB` : valStr;
		} else if (
			(normK === "màn hình" ||
				normK === "kích thước màn hình" ||
				normK === "screen") &&
			(!found["Màn hình"] || normK === "màn hình")
		) {
			found["Màn hình"] = valStr.split("(")[0].trim();
		}
	}

	const order = ["CPU", "VGA", "RAM", "Ổ cứng", "Màn hình"];
	return order
		.filter((label) => found[label])
		.map((label) => ({ label, val: found[label] }));
});

const highlightedSpecs = computed(() => {
	const entries = Object.entries(parsedSpecifications.value).filter(
		([k, v]) => k && v !== undefined && v !== null && String(v).trim() !== "",
	);
	if (entries.length <= 6) return entries;

	// Ưu tiên chọn tối đa 6 thông số cốt lõi, tránh trùng lặp khi bảng thông số có 20+ dòng
	const priorityPatterns = [
		{ group: "cpu", regex: /^(cpu|vi xử lý|bộ vi xử lý)$/i },
		{ group: "ram", regex: /^(dung lượng ram|ram|bộ nhớ ram)$/i },
		{
			group: "vga",
			regex: /^(card đồ họa|vga|gpu|card màn hình|chipset)$/i,
		},
		{
			group: "ssd",
			regex: /^(ổ cứng|dung lượng ssd|ssd|dung lượng ổ cứng|lưu trữ)$/i,
		},
		{ group: "screen", regex: /^(màn hình|kích thước màn hình|screen)$/i },
		{ group: "refresh", regex: /^(tần số quét|refresh_rate)$/i },
		{ group: "panel", regex: /^(tấm nền|panel|độ phân giải|resolution)$/i },
		{ group: "switch", regex: /^(switch|loại switch|layout|layout phím)$/i },
		{ group: "conn", regex: /^(kết nối|chuẩn kết nối|connection)$/i },
		{ group: "sensor", regex: /^(cảm biến|sensor|dpi|độ nhạy)$/i },
		{ group: "warranty", regex: /^(bảo hành|warranty)$/i },
	];

	const selected = [];
	const usedKeys = new Set();
	const usedGroups = new Set();

	for (const pat of priorityPatterns) {
		if (selected.length >= 6) break;
		if (usedGroups.has(pat.group)) continue;
		const match = entries.find(
			([k]) => !usedKeys.has(k) && pat.regex.test(k.trim()),
		);
		if (match) {
			selected.push(match);
			usedKeys.add(match[0]);
			usedGroups.add(pat.group);
		}
	}

	for (const entry of entries) {
		if (selected.length >= 6) break;
		if (!usedKeys.has(entry[0])) {
			selected.push(entry);
			usedKeys.add(entry[0]);
		}
	}

	return selected;
});

const detailsTabsRef = ref(null);

const scrollToFullSpecs = () => {
	activeTab.value = "specs";
	if (detailsTabsRef.value) {
		detailsTabsRef.value.scrollIntoView({ behavior: "smooth", block: "start" });
	}
};

const ratingLabel = computed(() => {
	const labels = [
		"Rất tệ (1 sao)",
		"Tệ (2 sao)",
		"Bình thường (3 sao)",
		"Tốt (4 sao)",
		"Tuyệt vời (5 sao)",
	];
	return labels[newReview.value.rating - 1] || "";
});

const formatPrice = (value) => {
	if (!value && value !== 0) return "0đ";
	return Number(value).toLocaleString("vi-VN") + "đ";
};

const formatDate = (dateStr) => {
	if (!dateStr) return "--";
	const d = new Date(dateStr);
	return d.toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

const thumbnailStripRef = ref(null);

const switchImage = (index) => {
	currentImageIndex.value = index;
};

const prevImage = () => {
	if (!product.value?.images || product.value.images.length <= 1) return;
	currentImageIndex.value =
		(currentImageIndex.value - 1 + product.value.images.length) %
		product.value.images.length;
};

const nextImage = () => {
	if (!product.value?.images || product.value.images.length <= 1) return;
	currentImageIndex.value =
		(currentImageIndex.value + 1) % product.value.images.length;
};

const changeQty = (diff) => {
	const maxStock = Number(product.value?.stock_quantity ?? 0);
	if (maxStock <= 0) {
		quantity.value = 0;
		return;
	}
	const newQty = quantity.value + diff;
	if (newQty >= 1 && newQty <= maxStock) {
		quantity.value = newQty;
	}
};

const toggleWishlist = () => {
	if (product.value) {
		wishlistStore.toggleWishlist(product.value);
	}
};

const toggleReviewForm = () => {
	isReviewFormOpen.value = !isReviewFormOpen.value;
};

const setRating = (stars) => {
	newReview.value.rating = stars;
};

const fetchProduct = async () => {
	const slug = route.params.slug;
	if (!slug) return;

	isLoading.value = true;
	try {
		const res = await api.get(`/products/${slug}`);
		product.value = res.data?.product || null;
		currentImageIndex.value = 0;
		quantity.value = Number(product.value?.stock_quantity || 0) > 0 ? 1 : 0;

		if (product.value?.id) {
			await Promise.all([
				fetchReviews(product.value.id),
				checkReviewEligibility(product.value.id),
			]);
		}
	} catch (error) {
		console.error("Không thể tải thông tin sản phẩm:", error);
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const checkReviewEligibility = async (productId) => {
	if (!authStore.isAuthenticated || !productId) {
		reviewEligibility.value = null;
		return;
	}
	isCheckingEligibility.value = true;
	try {
		const res = await api.get(`/reviews/check-eligibility/${productId}`);
		reviewEligibility.value = res.data;
	} catch (error) {
		reviewEligibility.value = null;
	} finally {
		isCheckingEligibility.value = false;
	}
};

const fetchReviews = async (productId) => {
	isReviewsLoading.value = true;
	try {
		const res = await api.get(`/reviews/product/${productId}`);
		reviews.value = res.data?.reviews || [];
		reviewsStats.value = {
			total_reviews: res.data?.total_reviews || 0,
			average_rating: Number(res.data?.average_rating || 5.0),
		};
	} catch (error) {
		console.error("Không thể tải đánh giá sản phẩm:", error);
	} finally {
		isReviewsLoading.value = false;
	}
};

const submitReview = async () => {
	if (!authStore.isAuthenticated) {
		toast.error("Vui lòng đăng nhập để gửi đánh giá sản phẩm!");
		router.push({ path: "/login", query: { redirect: route.fullPath } });
		return;
	}

	if (!newReview.value.rating) {
		toast.error("Vui lòng chọn số sao đánh giá!");
		return;
	}

	isSubmittingReview.value = true;
	try {
		const payload = {
			product_id: product.value.id,
			rating: newReview.value.rating,
			content: newReview.value.content.trim(),
		};

		const res = await api.post("/reviews", payload);
		toast.success(res.message);
		newReview.value = { rating: 5, content: "" };
		isReviewFormOpen.value = false;
		await Promise.all([
			fetchReviews(product.value.id),
			checkReviewEligibility(product.value.id),
		]);
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmittingReview.value = false;
	}
};

const addToCart = () => {
	if (!product.value) return;
	if (Number(product.value.stock_quantity || 0) <= 0) {
		toast.error("Sản phẩm hiện đang tạm hết hàng!");
		return;
	}
	cartStore.addItem(product.value, quantity.value);
	toast.success(`Đã thêm ${quantity.value} sản phẩm vào giỏ hàng thành công!`);
};

const buyNow = () => {
	if (!product.value) return;
	if (Number(product.value.stock_quantity || 0) <= 0) {
		toast.error("Sản phẩm hiện đang tạm hết hàng!");
		return;
	}
	cartStore.addItem(product.value, quantity.value);
	router.push("/checkout");
};

watch(
	() => route.params.slug,
	(newSlug) => {
		if (newSlug) {
			fetchProduct();
		}
	},
);

watch(
	() => authStore.isAuthenticated,
	(isAuth) => {
		if (isAuth && product.value?.id) {
			checkReviewEligibility(product.value.id);
		} else {
			reviewEligibility.value = null;
		}
	},
);

onMounted(() => {
	fetchProduct();
});
</script>

<template>
	<div v-if="isLoading" class="py-32 text-center space-y-4 max-w-md mx-auto">
		<Loader2 class="animate-spin text-brand-red mx-auto" :size="36" />
		<p class="text-xs text-brand-muted uppercase font-bold tracking-wider">
			Đang tải thông tin sản phẩm...
		</p>
	</div>

	<div
		v-else-if="!product"
		class="py-24 text-center space-y-4 max-w-sm mx-auto bg-brand-card rounded-2xl border border-brand-border p-8"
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
				Sản phẩm này có thể đã ngừng kinh doanh hoặc đường dẫn không đúng.
			</p>
		</div>
		<router-link
			to="/products"
			class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md cursor-pointer"
		>
			<Sparkles :size="14" />
			<span>Xem sản phẩm khác</span>
		</router-link>
	</div>

	<div v-else class="w-full space-y-8 pb-16 lg:pb-8">
		<nav class="flex items-center gap-2 text-xs text-brand-muted/70 flex-wrap">
			<router-link to="/" class="hover:text-brand-cyan transition-colors">
				Trang chủ
			</router-link>
			<span>/</span>
			<router-link
				to="/products"
				class="hover:text-brand-cyan transition-colors"
			>
				{{ product.category_name || "Sản phẩm" }}
			</router-link>
			<span>/</span>
			<span class="text-brand-text font-medium truncate max-w-xs sm:max-w-md">
				{{ product.name }}
			</span>
		</nav>

		<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
			<div class="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
				<div
					class="relative aspect-4/3 sm:aspect-square rounded-2xl bg-[#0f1422] border border-brand-border overflow-hidden group flex items-center justify-center p-4 sm:p-6 shadow-xl"
				>
					<img
						v-if="currentImage"
						:src="currentImage"
						:alt="product.name"
						class="w-full h-full object-contain p-2 transition-all duration-300 group-hover:scale-105"
					/>
					<div
						v-else
						class="w-full h-full flex flex-col items-center justify-center bg-brand-border/20 text-brand-muted/40 gap-2"
					>
						<Package :size="48" />
						<span class="text-xs font-semibold uppercase tracking-wider"
							>Chưa có ảnh sản phẩm</span
						>
					</div>

					<button
						v-if="product.images && product.images.length > 1"
						type="button"
						@click.stop="prevImage"
						class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-brand-red text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer shadow-lg backdrop-blur-sm opacity-80 hover:opacity-100 hover:scale-110 z-10"
						title="Ảnh trước"
					>
						<ChevronLeft :size="20" />
					</button>

					<button
						v-if="product.images && product.images.length > 1"
						type="button"
						@click.stop="nextImage"
						class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-brand-red text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer shadow-lg backdrop-blur-sm opacity-80 hover:opacity-100 hover:scale-110 z-10"
						title="Ảnh kế tiếp"
					>
						<ChevronRight :size="20" />
					</button>

					<div
						class="absolute top-4 left-4 flex flex-col gap-1.5 items-start pointer-events-none z-10"
					>
						<span
							v-if="discountPercent > 0"
							class="px-2.5 py-1 rounded-lg text-xs font-black bg-brand-red text-white shadow-lg tracking-wider"
						>
							-{{ discountPercent }}% GIẢM SỐC
						</span>
						<span
							v-if="product.brand_name"
							class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30 backdrop-blur-md"
						>
							{{ product.brand_name }}
						</span>
					</div>

					<button
						type="button"
						@click="toggleWishlist"
						class="absolute top-4 right-4 w-9 h-9 rounded-xl bg-black/60 backdrop-blur-sm border border-brand-border flex items-center justify-center transition-all cursor-pointer shadow-md z-10"
						:class="
							isWishlisted
								? 'text-brand-red border-brand-red'
								: 'text-white/80 hover:text-brand-red'
						"
					>
						<Heart :size="18" :class="isWishlisted ? 'fill-brand-red' : ''" />
					</button>
				</div>

				<div
					v-if="product.images && product.images.length > 1"
					class="relative flex items-center gap-2"
				>
					<button
						type="button"
						@click="prevImage"
						class="shrink-0 w-8 h-8 rounded-lg bg-brand-card hover:bg-brand-border border border-brand-border text-brand-muted hover:text-white flex items-center justify-center transition-colors cursor-pointer"
						title="Ảnh trước"
					>
						<ChevronLeft :size="16" />
					</button>

					<div
						ref="thumbnailStripRef"
						class="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar scroll-smooth flex-1"
					>
						<button
							v-for="(img, idx) in product.images"
							:key="img.id || idx"
							type="button"
							@click="switchImage(idx)"
							class="shrink-0 w-18 h-18 rounded-xl overflow-hidden border-2 bg-[#0b0f19] p-1 transition-all cursor-pointer flex items-center justify-center"
							:class="
								currentImageIndex === idx
									? 'border-brand-red ring-2 ring-brand-red/30'
									: 'border-brand-border hover:border-brand-muted opacity-70 hover:opacity-100'
							"
						>
							<img
								:src="img.image_url"
								:alt="product.name"
								class="max-w-full max-h-full object-contain"
							/>
						</button>
					</div>

					<button
						type="button"
						@click="nextImage"
						class="shrink-0 w-8 h-8 rounded-lg bg-brand-card hover:bg-brand-border border border-brand-border text-brand-muted hover:text-white flex items-center justify-center transition-colors cursor-pointer"
						title="Ảnh tiếp theo"
					>
						<ChevronRight :size="16" />
					</button>
				</div>

				<div class="grid grid-cols-2 gap-3 pt-2 text-xs">
					<div
						class="p-3 rounded-xl bg-brand-card border border-brand-border flex items-center gap-2.5"
					>
						<ShieldCheck :size="20" class="text-brand-cyan shrink-0" />
						<div>
							<p class="font-bold text-brand-text">Bảo hành chính hãng</p>
							<p class="text-brand-muted text-[11px]">Hỗ trợ kỹ thuật 24/7</p>
						</div>
					</div>

					<div
						class="p-3 rounded-xl bg-brand-card border border-brand-border flex items-center gap-2.5"
					>
						<RefreshCw :size="20" class="text-brand-red shrink-0" />
						<div>
							<p class="font-bold text-brand-text">1 Đổi 1 trong 30N</p>
							<p class="text-brand-muted text-[11px]">Nếu phát sinh lỗi</p>
						</div>
					</div>
				</div>
			</div>

			<div class="lg:col-span-4 space-y-6">
				<div class="space-y-2">
					<div class="flex items-center gap-2">
						<span
							v-if="product.brand_name"
							class="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-brand-border text-brand-cyan border border-brand-border"
						>
							{{ product.brand_name }}
						</span>
						<span
							v-if="product.category_name"
							class="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-brand-border/60 text-brand-muted"
						>
							{{ product.category_name }}
						</span>
					</div>

					<h1
						class="text-xl sm:text-2xl font-black font-display text-brand-text leading-snug uppercase tracking-wide"
					>
						{{ product.name }}
					</h1>

					<div
						v-if="quickSpecsList.length > 0"
						class="flex items-center gap-1.5 flex-wrap pt-1"
					>
						<span
							v-for="spec in quickSpecsList"
							:key="spec.label"
							class="px-2.5 py-1 rounded-lg bg-[#0b0f19] border border-brand-border text-brand-cyan text-xs font-medium flex items-center gap-1.5 shadow-xs"
						>
							<span class="text-brand-muted text-[10px] font-bold uppercase">{{ spec.label }}:</span>
							<span class="text-brand-text font-bold">{{ spec.val }}</span>
						</span>
					</div>

					<div class="flex items-center gap-4 text-xs pt-1 flex-wrap">
						<div class="flex items-center gap-1.5">
							<div class="flex items-center text-brand-amber">
								<Star
									v-for="s in 5"
									:key="s"
									:size="14"
									:class="
										s <= Math.round(reviewsStats.average_rating)
											? 'fill-brand-amber text-brand-amber'
											: 'text-brand-muted'
									"
								/>
							</div>
							<span class="font-black text-brand-text">
								{{ reviewsStats.average_rating }}
							</span>
							<span class="text-brand-muted">
								({{ reviewsStats.total_reviews }} đánh giá)
							</span>
						</div>
						<span class="text-brand-border">|</span>
						<span
							v-if="product.stock_quantity > 0"
							class="text-emerald-400 font-bold flex items-center gap-1.5"
						>
							<span
								class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
							></span>
							Còn {{ product.stock_quantity }} sản phẩm trong kho
						</span>
						<span v-else class="text-brand-red font-bold flex items-center gap-1.5">
							<span class="w-2 h-2 rounded-full bg-brand-red"></span>
							Tạm hết hàng (Tồn kho: 0)
						</span>
					</div>
				</div>

				<div
					class="p-4 rounded-2xl bg-brand-card border border-brand-border space-y-2"
				>
					<div class="flex items-baseline gap-3 flex-wrap">
						<span
							class="text-2xl sm:text-3xl font-black font-display text-brand-red tracking-tight"
						>
							{{ formattedPrice }}
						</span>
						<span
							v-if="formattedOriginalPrice"
							class="text-sm sm:text-base text-brand-muted/50 line-through"
						>
							{{ formattedOriginalPrice }}
						</span>
						<span
							v-if="savingsAmount"
							class="px-2 py-0.5 rounded text-xs font-bold bg-brand-red/20 text-brand-red border border-brand-red/30"
						>
							Tiết kiệm {{ savingsAmount }}
						</span>
					</div>
					<p class="text-xs text-brand-muted">
						* Giá đã bao gồm thuế VAT và miễn phí kiểm tra trước khi nhận hàng.
					</p>
				</div>

				<div
					v-if="highlightedSpecs.length > 0"
					class="p-4 rounded-2xl bg-brand-card border border-brand-border space-y-3"
				>
					<div
						class="flex items-center justify-between text-xs pb-2 border-b border-brand-border/60"
					>
						<span
							class="font-bold text-brand-text uppercase tracking-wider flex items-center gap-1.5"
						>
							<Cpu :size="16" class="text-brand-cyan" />
							<span>CẤU HÌNH NỔI BẬT</span>
						</span>
						<button
							v-if="totalSpecsCount > 6"
							type="button"
							@click="scrollToFullSpecs"
							class="text-[11px] font-bold text-brand-cyan hover:text-brand-red transition-colors cursor-pointer flex items-center gap-0.5"
						>
							<span>Xem tất cả ({{ totalSpecsCount }})</span>
							<ChevronRight :size="13" />
						</button>
					</div>
					<div class="grid grid-cols-2 gap-2 text-xs">
						<div
							v-for="[key, val] in highlightedSpecs"
							:key="key"
							class="p-2.5 rounded-xl bg-brand-border/30 border border-brand-border/60 overflow-hidden"
						>
							<span
								class="text-brand-muted text-[10px] uppercase block font-semibold truncate"
							>
								{{ key }}
							</span>
							<span class="text-brand-text font-bold truncate block">
								{{ val }}
							</span>
						</div>
					</div>
				</div>

				<div class="space-y-4 pt-2">
					<div v-if="product.stock_quantity > 0" class="flex items-center gap-3">
						<div
							class="flex items-center rounded-xl bg-brand-card border border-brand-border p-1"
						>
							<button
								type="button"
								@click="changeQty(-1)"
								:disabled="quantity <= 1"
								class="w-9 h-9 rounded-lg hover:bg-brand-card-hover text-brand-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
							>
								-
							</button>
							<span
								class="w-10 text-center font-bold text-sm text-brand-text select-none"
							>
								{{ quantity }}
							</span>
							<button
								type="button"
								@click="changeQty(1)"
								:disabled="quantity >= product.stock_quantity"
								class="w-9 h-9 rounded-lg hover:bg-brand-card-hover text-brand-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
							>
								+
							</button>
						</div>

						<span class="text-xs text-brand-muted">
							(Tối đa: {{ product.stock_quantity }} sản phẩm)
						</span>
					</div>

					<div
						v-else
						class="p-3.5 rounded-xl bg-brand-red/10 border border-brand-red/30 flex items-center gap-2.5 text-brand-red"
					>
						<AlertCircle :size="18" class="shrink-0" />
						<span class="font-bold text-xs uppercase tracking-wide">
							Sản phẩm hiện đang tạm hết hàng
						</span>
					</div>

					<div class="grid grid-cols-2 gap-3 pt-1">
						<button
							type="button"
							@click="addToCart"
							:disabled="product.stock_quantity <= 0"
							class="w-full py-3.5 rounded-xl border font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md"
							:class="
								product.stock_quantity > 0
									? 'bg-brand-border hover:bg-brand-border/80 border-brand-border text-brand-cyan hover:text-white cursor-pointer'
									: 'bg-brand-border/40 border-brand-border/40 text-brand-muted/50 cursor-not-allowed opacity-50'
							"
						>
							<ShoppingCart :size="16" />
							<span>{{ product.stock_quantity > 0 ? "Thêm vào giỏ" : "Hết hàng" }}</span>
						</button>

						<button
							type="button"
							@click="buyNow"
							:disabled="product.stock_quantity <= 0"
							class="w-full py-3.5 rounded-xl font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
							:class="
								product.stock_quantity > 0
									? 'bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white cursor-pointer'
									: 'bg-brand-border/30 text-brand-muted/40 cursor-not-allowed opacity-50'
							"
						>
							<span>{{ product.stock_quantity > 0 ? "MUA NGAY" : "TẠM HẾT HÀNG" }}</span>
						</button>
					</div>
				</div>
			</div>

			<div class="lg:col-span-3 space-y-4">
				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-4 text-xs shadow-lg"
				>
					<h3
						class="font-display font-black text-brand-text text-sm uppercase tracking-wider border-b border-brand-border/60 pb-3"
					>
						CHÍNH SÁCH BÁN HÀNG
					</h3>

					<div class="space-y-3.5 text-brand-muted">
						<div class="flex items-start gap-2.5">
							<Truck :size="18" class="text-brand-cyan shrink-0 mt-0.5" />
							<div>
								<h5 class="font-bold text-brand-text text-xs">
									Miễn phí giao hàng
								</h5>
								<p class="text-[11px]">Cho đơn hàng từ 5.000.000₫</p>
							</div>
						</div>

						<div class="flex items-start gap-2.5">
							<ShieldCheck
								:size="18"
								class="text-emerald-400 shrink-0 mt-0.5"
							/>
							<div>
								<h5 class="font-bold text-brand-text text-xs">
									Cam kết chính hãng
								</h5>
								<p class="text-[11px]">Đảm bảo 100% linh kiện chính ngạch</p>
							</div>
						</div>

						<div class="flex items-start gap-2.5">
							<CreditCard :size="18" class="text-brand-amber shrink-0 mt-0.5" />
							<div>
								<h5 class="font-bold text-brand-text text-xs">
									Thanh toán linh hoạt
								</h5>
								<p class="text-[11px]">COD, VNPAY, MoMo, VietQR</p>
							</div>
						</div>

						<div class="flex items-start gap-2.5">
							<Headphones :size="18" class="text-purple-400 shrink-0 mt-0.5" />
							<div>
								<h5 class="font-bold text-brand-text text-xs">
									Hotline CSKH & Kỹ thuật
								</h5>
								<p class="text-[11px] text-brand-cyan font-bold">
									1900 8888 (8h - 21h)
								</p>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>

		<div ref="detailsTabsRef" class="space-y-6 pt-6">
			<div
				class="flex items-center gap-2 border-b border-brand-border/60 overflow-x-auto no-scrollbar"
			>
				<button
					type="button"
					@click="activeTab = 'desc'"
					class="px-5 py-3 font-display font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer flex items-center gap-2 shrink-0"
					:class="
						activeTab === 'desc'
							? 'border-brand-red text-brand-red'
							: 'border-transparent text-brand-muted hover:text-brand-text'
					"
				>
					<FileText :size="16" />
					<span>MÔ TẢ SẢN PHẨM</span>
				</button>

				<button
					type="button"
					@click="activeTab = 'specs'"
					class="px-5 py-3 font-display font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer flex items-center gap-2 shrink-0"
					:class="
						activeTab === 'specs'
							? 'border-brand-red text-brand-red'
							: 'border-transparent text-brand-muted hover:text-brand-text'
					"
				>
					<Cpu :size="16" />
					<span>THÔNG SỐ KỸ THUẬT ({{ totalSpecsCount }})</span>
				</button>

				<button
					type="button"
					@click="activeTab = 'reviews'"
					class="px-5 py-3 font-display font-bold text-xs uppercase tracking-wider transition-all border-b-2 cursor-pointer flex items-center gap-2 shrink-0"
					:class="
						activeTab === 'reviews'
							? 'border-brand-red text-brand-red'
							: 'border-transparent text-brand-muted hover:text-brand-text'
					"
				>
					<MessageSquare :size="16" />
					<span>ĐÁNH GIÁ ({{ reviewsStats.total_reviews }})</span>
				</button>
			</div>

			<div v-show="activeTab === 'desc'" class="max-w-4xl space-y-6">
				<div
					class="p-6 sm:p-8 rounded-2xl bg-brand-card border border-brand-border space-y-5 shadow-lg"
				>
					<div
						v-if="product.description"
						v-html="product.description"
						class="text-sm leading-relaxed text-brand-muted space-y-3"
					></div>
					<p v-else class="text-xs text-brand-muted py-4 text-center">
						Chưa có bài viết mô tả chi tiết cho sản phẩm này.
					</p>
				</div>
			</div>

			<div v-show="activeTab === 'specs'" class="max-w-4xl space-y-4">
				<div
					class="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-lg"
				>
					<h3
						class="font-display font-black text-sm text-brand-text uppercase tracking-wider border-b border-brand-border/60 pb-3"
					>
						BẢNG CẤU HÌNH CHI TIẾT
					</h3>
					<div
						v-if="totalSpecsCount > 0"
						class="divide-y divide-brand-border/60 text-xs"
					>
						<div
							v-for="(val, key) in parsedSpecifications"
							:key="key"
							class="grid grid-cols-1 sm:grid-cols-3 py-3"
						>
							<span class="font-bold text-brand-muted uppercase">
								{{ key }}
							</span>
							<span class="sm:col-span-2 text-brand-text font-medium">
								{{ val }}
							</span>
						</div>
					</div>
					<p v-else class="text-xs text-brand-muted py-4 text-center">
						Chưa có bảng thông số kỹ thuật chi tiết cho sản phẩm này.
					</p>
				</div>
			</div>

			<div v-show="activeTab === 'reviews'" class="max-w-4xl space-y-6">
				<div
					class="p-6 rounded-2xl bg-brand-card border border-brand-border grid grid-cols-1 md:grid-cols-12 gap-6 items-center shadow-lg"
				>
					<div
						class="md:col-span-4 text-center md:border-r md:border-brand-border/60 pr-4"
					>
						<span class="text-5xl font-black font-display text-brand-text">
							{{ reviewsStats.average_rating }}
						</span>
						<div class="flex justify-center text-brand-amber my-2">
							<Star
								v-for="s in 5"
								:key="s"
								:size="16"
								:class="
									s <= Math.round(reviewsStats.average_rating)
										? 'fill-brand-amber text-brand-amber'
										: 'text-brand-muted'
								"
							/>
						</div>
						<p class="text-xs text-brand-muted">
							{{ reviewsStats.total_reviews }} khách hàng đã đánh giá
						</p>
					</div>

					<div
						class="md:col-span-8 flex flex-col justify-center text-xs space-y-2"
					>
						<p class="text-brand-muted leading-relaxed">
							Tất cả đánh giá đều đến từ khách hàng thật của GearZone. Ý kiến
							của bạn giúp chúng tôi hoàn thiện chất lượng dịch vụ tốt hơn mỗi
							ngày.
						</p>
					</div>
				</div>

				<div
					v-if="!authStore.isAuthenticated"
					class="p-6 rounded-2xl bg-brand-card border border-brand-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg"
				>
					<div class="flex items-center gap-3">
						<div
							class="w-10 h-10 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red shrink-0"
						>
							<MessageSquare :size="20" />
						</div>
						<div>
							<h4 class="font-bold text-sm text-brand-text">
								Bạn đã mua và sử dụng sản phẩm này?
							</h4>
							<p class="text-xs text-brand-muted">
								Đăng nhập tài khoản đã mua hàng để chia sẻ trải nghiệm thực tế
								với cộng đồng GearZone.
							</p>
						</div>
					</div>
					<button
						type="button"
						@click="
							router.push({
								path: '/login',
								query: { redirect: route.fullPath },
							})
						"
						class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shrink-0 shadow-md"
					>
						<LogIn :size="15" />
						<span>Đăng nhập để đánh giá</span>
					</button>
				</div>

				<div
					v-else-if="isCheckingEligibility && !reviewEligibility"
					class="p-5 rounded-2xl bg-brand-card/50 border border-brand-border flex items-center justify-center gap-2 text-xs text-brand-muted"
				>
					<Loader2 class="animate-spin text-brand-red" :size="16" />
					<span>Đang kiểm tra thông tin mua hàng...</span>
				</div>

				<div
					v-else-if="reviewEligibility && !reviewEligibility.hasPurchased"
					class="p-5 rounded-2xl bg-brand-surface/40 border border-brand-border flex items-start sm:items-center gap-3.5 shadow-sm"
				>
					<div
						class="w-9 h-9 rounded-xl bg-brand-cyan/10 border border-brand-cyan/30 flex items-center justify-center text-brand-cyan shrink-0"
					>
						<ShieldCheck :size="20" />
					</div>
					<div class="flex-1 text-xs">
						<p class="font-bold text-brand-text text-[13px] mb-0.5">
							Chỉ khách hàng đã mua mới có thể gửi đánh giá
						</p>
					</div>
				</div>

				<div
					v-else-if="reviewEligibility?.alreadyReviewed"
					class="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
				>
					<div class="flex items-start gap-3">
						<div
							class="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0"
						>
							<CheckCircle2 :size="18" />
						</div>
						<div>
							<div class="flex items-center gap-2 mb-1">
								<p class="font-bold text-white text-xs">
									Bạn đã đánh giá sản phẩm này
								</p>
								<div class="flex items-center text-brand-amber">
									<Star
										v-for="s in 5"
										:key="s"
										:size="13"
										:class="
											s <= (reviewEligibility.existingReview?.rating || 5)
												? 'fill-brand-amber text-brand-amber'
												: 'text-brand-muted'
										"
									/>
								</div>
							</div>
							<p
								v-if="reviewEligibility.existingReview?.content"
								class="text-xs text-brand-muted italic line-clamp-2"
							>
								"{{ reviewEligibility.existingReview.content }}"
							</p>
							<p v-else class="text-[11px] text-brand-muted">
								Cảm ơn bạn đã đóng góp đánh giá quý báu cho GearZone!
							</p>
						</div>
					</div>
					<button
						type="button"
						@click="router.push('/orders')"
						class="px-3.5 py-1.5 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-text hover:text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
					>
						Xem trong Đơn mua
					</button>
				</div>

				<div
					v-else-if="reviewEligibility?.canReview"
					class="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-lg"
				>
					<div class="flex items-center justify-between">
						<div>
							<div class="flex items-center gap-2 mb-1">
								<span
									class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
								>
									<CheckCircle2 :size="11" />
									Đã mua hàng
								</span>
								<h4 class="font-bold text-sm text-brand-text">
									Bạn đã dùng sản phẩm này?
								</h4>
							</div>
							<p class="text-xs text-brand-muted">
								Chia sẻ trải nghiệm thực tế để giúp cộng đồng GearZone có góc
								nhìn tốt nhất.
							</p>
						</div>
						<button
							type="button"
							@click="toggleReviewForm"
							class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shadow-md shrink-0"
						>
							<Edit3 :size="16" />
							<span>
								{{ isReviewFormOpen ? "Thu gọn" : "Viết đánh giá ngay" }}
							</span>
						</button>
					</div>

					<div
						v-if="isReviewFormOpen"
						class="pt-4 border-t border-brand-border/60 space-y-4"
					>
						<div>
							<label class="block text-xs font-bold text-brand-text mb-1.5">
								Đánh giá chất lượng sản phẩm *:
							</label>
							<div class="flex items-center gap-2">
								<button
									v-for="star in 5"
									:key="star"
									type="button"
									@click="setRating(star)"
									class="hover:text-brand-amber transition-colors cursor-pointer"
								>
									<Star
										:size="24"
										:class="
											star <= newReview.rating
												? 'fill-brand-amber text-brand-amber'
												: 'text-brand-muted'
										"
									/>
								</button>
								<span class="text-xs text-brand-amber font-bold ml-2">
									{{ ratingLabel }}
								</span>
							</div>
						</div>

						<div class="text-xs">
							<label class="block font-bold text-brand-text mb-1">
								Cảm nhận chi tiết của bạn về sản phẩm:
							</label>
							<textarea
								rows="3"
								v-model="newReview.content"
								placeholder="Chia sẻ cảm nhận về hiệu năng, thiết kế, nhiệt độ, đóng gói giao hàng..."
								class="w-full p-3 rounded-xl bg-brand-border/40 border border-brand-border text-brand-text placeholder-brand-muted/50 focus:outline-none focus:border-brand-red"
							></textarea>
						</div>

						<div class="flex items-center justify-end gap-3 pt-2">
							<button
								type="button"
								@click="toggleReviewForm"
								:disabled="isSubmittingReview"
								class="px-4 py-2 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-muted hover:text-brand-text text-xs font-bold transition-colors cursor-pointer"
							>
								Hủy bỏ
							</button>
							<button
								type="button"
								@click="submitReview"
								:disabled="isSubmittingReview"
								class="px-5 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-md flex items-center gap-2"
							>
								<Loader2
									v-if="isSubmittingReview"
									class="animate-spin"
									:size="14"
								/>
								<span>
									{{ isSubmittingReview ? "Đang gửi..." : "Gửi đánh giá" }}
								</span>
							</button>
						</div>
					</div>
				</div>

				<div
					v-if="isReviewsLoading"
					class="py-12 text-center text-xs text-brand-muted"
				>
					<Loader2
						class="animate-spin text-brand-red mx-auto mb-2"
						:size="24"
					/>
					<span>Đang tải đánh giá...</span>
				</div>

				<div v-else-if="reviews.length > 0" class="space-y-4">
					<div
						v-for="r in reviews"
						:key="r.id"
						class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-3"
					>
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-3">
								<div
									class="w-10 h-10 rounded-full bg-linear-to-tr from-brand-red to-orange-500 font-bold flex items-center justify-center text-white text-sm"
								>
									{{ r.user_name ? r.user_name.charAt(0).toUpperCase() : "K" }}
								</div>
								<div>
									<h5
										class="font-bold text-xs text-brand-text flex items-center gap-2"
									>
										{{ r.user_name || "Khách hàng GearZone" }}
										<span
											class="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30"
										>
											Đã mua hàng tại GearZone
										</span>
									</h5>
									<div
										class="flex items-center gap-1 text-brand-amber text-[10px] mt-0.5"
									>
										<Star
											v-for="s in r.rating"
											:key="s"
											:size="12"
											class="fill-brand-amber text-brand-amber"
										/>
										<span class="text-brand-muted ml-2">
											{{ formatDate(r.created_at) }}
										</span>
									</div>
								</div>
							</div>
						</div>
						<p class="text-xs text-brand-text/90 leading-relaxed">
							{{ r.content || "Khách hàng không để lại nhận xét." }}
						</p>
					</div>
				</div>

				<div
					v-else
					class="py-12 text-center text-xs text-brand-muted bg-brand-card rounded-2xl border border-brand-border p-6"
				>
					<span>
						Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ
						cảm nhận nhé!
					</span>
				</div>
			</div>
		</div>

		<div
			class="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-brand-card/95 backdrop-blur-md border-t border-brand-border px-4 py-2.5 flex items-center justify-between gap-3 shadow-2xl"
		>
			<div>
				<span class="text-[10px] text-brand-muted block">Tổng thanh toán:</span>
				<span class="text-base font-black font-display text-brand-red">
					{{ formattedPrice }}
				</span>
			</div>
			<div class="flex items-center gap-2">
				<button
					type="button"
					@click="addToCart"
					:disabled="product.stock_quantity <= 0"
					class="w-10 h-10 rounded-xl border border-brand-border flex items-center justify-center transition-colors"
					:class="
						product.stock_quantity > 0
							? 'bg-brand-border/60 text-brand-cyan hover:bg-brand-red hover:text-white cursor-pointer'
							: 'bg-brand-border/20 text-brand-muted/40 cursor-not-allowed opacity-40'
					"
					:title="product.stock_quantity > 0 ? 'Thêm vào giỏ' : 'Hết hàng'"
				>
					<ShoppingCart :size="18" />
				</button>
				<button
					type="button"
					@click="buyNow"
					:disabled="product.stock_quantity <= 0"
					class="px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider shadow-md transition-colors"
					:class="
						product.stock_quantity > 0
							? 'bg-linear-to-r from-brand-red to-orange-600 text-white cursor-pointer'
							: 'bg-brand-border/30 text-brand-muted/40 cursor-not-allowed opacity-50'
					"
				>
					{{ product.stock_quantity > 0 ? "MUA NGAY" : "HẾT HÀNG" }}
				</button>
			</div>
		</div>
	</div>
</template>
