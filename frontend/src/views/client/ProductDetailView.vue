<script setup>
import { ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.js";
import { useCartStore } from "../../stores/cart.js";
import { useToastStore } from "../../stores/toast.js";
import {
	ShoppingCart,
	Heart,
	Star,
	ShieldCheck,
	RefreshCw,
	Truck,
	Wrench,
	CreditCard,
	Headphones,
	MapPin,
	FileText,
	Cpu,
	MessageSquare,
	Edit3,
	BadgeCheck,
} from "@lucide/vue";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const cartStore = useCartStore();
const toast = useToastStore();

// ====================================================

const activeTab = ref("desc"); // 'desc' | 'specs' | 'reviews'
const currentImageIndex = ref(0);
const quantity = ref(1);
const isWishlisted = ref(false);
const isReviewFormOpen = ref(false);

const newReview = ref({
	rating: 5,
	content: "",
});

const product = ref({
	id: 1,
	name: "PC GEARZONE Apex Valkyrie Core i9-14900KS / RTX 4090 D / 64GB DDR5 RGB",
	slug: "pc-gearzone-apex-valkyrie",
	price: 89990000,
	original_price: 112500000,
	stock_quantity: 3,
	category_name: "PC Gaming & Đồ Họa",
	brand_name: "ASUS ROG",
	rating: 5.0,
	reviews_count: 84,
	images: [
		{
			id: 1,
			image_url:
				"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=1000&auto=format&fit=crop",
			is_primary: 1,
		},
		{
			id: 2,
			image_url:
				"https://images.unsplash.com/photo-1591488320449-011701bb6704?q=80&w=1000&auto=format&fit=crop",
			is_primary: 0,
		},
		{
			id: 3,
			image_url:
				"https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=1000&auto=format&fit=crop",
			is_primary: 0,
		},
		{
			id: 4,
			image_url:
				"https://images.unsplash.com/photo-1547082299-de196ea013d6?q=80&w=1000&auto=format&fit=crop",
			is_primary: 0,
		},
		{
			id: 5,
			image_url:
				"https://images.unsplash.com/photo-1526738549149-8e07eca6c147?q=80&w=1000&auto=format&fit=crop",
			is_primary: 0,
		},
	],
	specifications: {
		cpu: "Intel Core i9-14900KS (24 Nhân 32 Luồng, Up to 6.2GHz, 36MB Cache)",
		vga: "ASUS ROG Strix GeForce RTX 4090 D 24GB GDDR6X Gaming OC",
		mainboard: "ASUS ROG MAXIMUS Z790 DARK HERO (Wi-Fi 7, Thunderbolt 4)",
		ram: "64GB (2x32GB) Corsair Dominator Titanium DDR5 6000MHz RGB",
		ssd: "2TB Samsung 990 PRO PCIe 4.0 NVMe (Read 7450MB/s, Write 6900MB/s)",
		psu: "ASUS ROG Thor 1200W Platinum II (OLED Display, PCIe 5.0 Ready)",
		cooling: "Custom Water Cooling Loop EKWB Quantum Reflection² D-RGB",
		case: "Lian Li O11 Dynamic EVO RGB Black Edition (Dual Chamber)",
		os: "Windows 11 Pro 64-bit Bản Quyền Vĩnh Viễn",
	},
	description: `
		<h2 class="text-xl sm:text-2xl font-bold text-brand-text mb-3">
			Khám phá sức mạnh tối thượng trên PC GEARZONE Apex Valkyrie Core i9-14900KS
		</h2>
		<p class="leading-relaxed text-brand-muted mb-4">
			PC GEARZONE Apex Valkyrie tập trung vào khả năng xử lý đồ họa cực đại và vận hành bền bỉ liên tục 24/7 để người dùng thỏa sức sáng tạo và chinh phục mọi tựa game đỉnh cao. Từ vi xử lý Core i9 thế hệ mới nhất, card đồ họa đầu bảng RTX 4090 D cho đến hệ thống làm mát bằng chất lỏng đều được tinh chỉnh riêng biệt, kết hợp hoàn hảo cùng bộ nguồn chuẩn Platinum để tạo nên một cỗ máy PC Gaming cao cấp phù hợp cho cả góc giải trí lẫn studio chuyên nghiệp.
		</p>
		<h3 class="text-base sm:text-lg font-bold text-brand-text mb-2 pt-2">
			Thiết kế tản nhiệt chất lỏng Custom Loop cho cảm giác êm ái tuyệt đối
		</h3>
		<p class="leading-relaxed text-brand-muted mb-4">
			Toàn bộ hệ thống ống tản nhiệt nước của Apex Valkyrie đều sử dụng ống đồng mạ niken cùng dung dịch làm mát chuyên dụng từ EKWB, tạo bề mặt tiếp xúc trực tiếp và giải nhiệt siêu tốc thay vì sử dụng các cụm tản khí truyền thống. Cấu trúc này đặc biệt phù hợp với những người làm việc render video 4K/8K trong nhiều giờ hoặc livestream cường độ cao.
		</p>
		<p class="leading-relaxed text-brand-muted mb-4">
			Không chỉ tập trung vào khả năng làm mát, vỏ case kính cường lực tràn viền còn kết hợp với hệ thống đèn ARGB đồng bộ đa sắc màu, cho phép người dùng tùy biến phong cách ánh sáng theo góc làm việc. Cách thiết kế này tạo thành một hệ thống liền mạch, thẩm mỹ cao thay vì chỉ đơn thuần là một thùng máy khô khan.
		</p>
		<h3 class="text-base sm:text-lg font-bold text-brand-text mb-2 pt-2">
			Tối ưu hóa phần cứng sẵn sàng cho kỷ nguyên AI & Đồ Họa 3D
		</h3>
		<p class="leading-relaxed text-brand-muted mb-4">
			Trang bị bộ nhớ RAM 64GB DDR5 bus 6000MHz cùng 24GB VRAM tốc độ cao, máy cho phép bạn mở hàng chục ứng dụng nặng cùng lúc mà không xảy ra hiện tượng tràn RAM. Tùy theo nhu cầu chơi game hay dựng hình 3D, hệ thống sẽ tự động cân đối điện năng và xung nhịp để duy trì hiệu suất mượt mà nhất.
		</p>
	`,
});

const reviews = ref([
	{
		id: 1,
		author: "Trần Nhật Minh",
		avatarText: "TN",
		isVerified: true,
		rating: 5,
		date: "Đánh giá 3 ngày trước",
		content:
			"Máy đẹp kinh khủng, tản custom loop đi ống đồng cực kỳ tỉ mỉ. Mình kéo thử Cyberpunk 4K Ray Tracing Overdrive mượt re re hơn 120FPS. Shop giao tận nhà ở Q7 chỉ sau 2 tiếng đặt cọc, kỹ thuật viên hỗ trợ test bench rất nhiệt tình. 10/10!",
	},
	{
		id: 2,
		author: "Lê Hoàng (Studio 3D Art)",
		avatarText: "LH",
		isVerified: true,
		rating: 5,
		date: "Đánh giá 1 tuần trước",
		content:
			"Mua về làm trạm render Blender và chạy mô hình AI cục bộ. 24GB VRAM của 4090 D render scene nặng không bị tràn bộ nhớ. Máy chạy êm ru, nhiệt độ CPU chỉ loanh quanh 68 độ khi full load. Xứng đáng từng xu!",
	},
]);

// ====================================================

const currentImage = computed(() => {
	return (
		product.value.images[currentImageIndex.value]?.image_url ||
		product.value.images[0]?.image_url ||
		""
	);
});

const formattedPrice = computed(() => {
	return (product.value.price * quantity.value).toLocaleString("vi-VN") + "đ";
});

const formattedOriginalPrice = computed(() => {
	return (
		(product.value.original_price * quantity.value).toLocaleString("vi-VN") +
		"đ"
	);
});

const savingsAmount = computed(() => {
	const saving =
		(product.value.original_price - product.value.price) * quantity.value;
	return saving.toLocaleString("vi-VN") + "đ";
});

const discountPercent = computed(() => {
	if (!product.value.original_price) return 0;
	return Math.round(
		(1 - product.value.price / product.value.original_price) * 100,
	);
});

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

// ====================================================

const switchImage = (index) => {
	currentImageIndex.value = index;
};

const changeQty = (diff) => {
	const newQty = quantity.value + diff;
	if (newQty >= 1 && newQty <= product.value.stock_quantity) {
		quantity.value = newQty;
	}
};

const toggleWishlist = () => {
	isWishlisted.value = !isWishlisted.value;
};

const toggleReviewForm = () => {
	isReviewFormOpen.value = !isReviewFormOpen.value;
};

const setRating = (stars) => {
	newReview.value.rating = stars;
};

// ====================================================

const submitReview = () => {
	if (!newReview.value.rating) {
		toast.error("Vui lòng chọn số sao đánh giá!");
		return;
	}

	reviews.value.unshift({
		id: Date.now(),
		author: authStore.user?.name || "Khách hàng GearZone",
		avatarText: authStore.user?.name
			? authStore.user.name.charAt(0).toUpperCase()
			: "KH",
		isVerified: true,
		rating: newReview.value.rating,
		date: "Vừa xong",
		content:
			newReview.value.content.trim() || "Khách hàng không để lại nhận xét.",
	});

	newReview.value = { rating: 5, content: "" };
	isReviewFormOpen.value = false;
	toast.success("Cảm ơn bạn! Đánh giá đã được đăng thành công.");
};

const addToCart = () => {
	cartStore.addItem(product.value, quantity.value);
	toast.success(`Đã thêm ${quantity.value} sản phẩm vào giỏ hàng thành công!`);
};

const buyNow = () => {
	cartStore.addItem(product.value, quantity.value);
	router.push("/checkout");
};
</script>

<template>
	<div class="w-full space-y-8 pb-16 lg:pb-8">
		<nav class="flex items-center gap-2 text-xs text-brand-muted/70 flex-wrap">
			<router-link to="/" class="hover:text-brand-cyan transition-colors">
				Trang chủ
			</router-link>
			<span>/</span>
			<router-link
				to="/products"
				class="hover:text-brand-cyan transition-colors"
			>
				{{ product.category_name }}
			</router-link>
			<span>/</span>
			<span class="text-brand-text font-medium truncate max-w-xs sm:max-w-md">
				{{ product.name }}
			</span>
		</nav>

		<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
			<div class="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
				<div
					class="relative aspect-4/3 sm:aspect-square rounded-2xl bg-brand-card border border-brand-border overflow-hidden group flex items-center justify-center p-3 shadow-xl"
				>
					<img
						:src="currentImage"
						:alt="product.name"
						class="w-full h-full object-cover rounded-xl transition-all duration-500 group-hover:scale-105"
					/>

					<div
						class="absolute top-4 left-4 flex flex-col gap-1.5 items-start pointer-events-none"
					>
						<span
							class="px-2.5 py-1 rounded-lg text-xs font-black bg-brand-red text-white shadow-lg tracking-wider"
						>
							-{{ discountPercent }}% GIẢM SỐC
						</span>
						<span
							class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase bg-brand-red/20 text-brand-red border border-brand-red/30 backdrop-blur-md"
						>
							FLAGSHIP 2026
						</span>
					</div>

					<button
						@click="toggleWishlist"
						class="absolute top-4 right-4 w-9 h-9 rounded-xl bg-black/60 backdrop-blur-sm border border-brand-border flex items-center justify-center transition-all cursor-pointer shadow-md"
						:class="
							isWishlisted
								? 'text-brand-red border-brand-red'
								: 'text-white/80 hover:text-brand-red'
						"
					>
						<Heart :size="18" :class="isWishlisted ? 'fill-brand-red' : ''" />
					</button>
				</div>

				<div class="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
					<button
						v-for="(img, idx) in product.images"
						:key="img.id"
						@click="switchImage(idx)"
						class="shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 bg-brand-card p-1 transition-all cursor-pointer"
						:class="
							currentImageIndex === idx
								? 'border-brand-red'
								: 'border-brand-border hover:border-brand-muted'
						"
					>
						<img
							:src="img.image_url"
							:alt="product.name"
							class="w-full h-full object-cover"
						/>
					</button>
				</div>

				<div class="grid grid-cols-2 gap-3 pt-2 text-xs">
					<div
						class="p-3 rounded-xl bg-brand-card border border-brand-border flex items-center gap-2.5"
					>
						<ShieldCheck :size="20" class="text-brand-cyan shrink-0" />
						<div>
							<p class="font-bold text-brand-text">Bảo hành 36T</p>
							<p class="text-brand-muted text-[11px]">Chính hãng tận nhà</p>
						</div>
					</div>

					<div
						class="p-3 rounded-xl bg-brand-card border border-brand-border flex items-center gap-2.5"
					>
						<RefreshCw :size="20" class="text-brand-red shrink-0" />
						<div>
							<p class="font-bold text-brand-text">1 Đổi 1 trong 30N</p>
							<p class="text-brand-muted text-[11px]">Lỗi là đổi mới</p>
						</div>
					</div>
				</div>
			</div>

			<div class="lg:col-span-4 space-y-6">
				<div class="space-y-2">
					<div class="flex items-center gap-2">
						<span
							class="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-brand-border text-brand-cyan border border-brand-border"
						>
							{{ product.brand_name }}
						</span>
					</div>

					<h1
						class="text-xl sm:text-2xl font-black font-display text-brand-text leading-snug uppercase tracking-wide"
					>
						{{ product.name }}
					</h1>

					<div class="flex items-center gap-4 text-xs pt-1 flex-wrap">
						<div class="flex items-center gap-1.5">
							<div class="flex items-center text-brand-amber">
								<Star
									v-for="s in 5"
									:key="s"
									:size="14"
									class="fill-brand-amber text-brand-amber"
								/>
							</div>
							<span class="font-black text-brand-text">
								{{ product.rating }}
							</span>
							<span class="text-brand-muted">
								({{ product.reviews_count }} đánh giá)
							</span>
						</div>
						<span class="text-brand-border">|</span>
						<span
							v-if="product.stock_quantity > 0"
							class="text-emerald-400 font-bold flex items-center gap-1"
						>
							<span
								class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
							></span>
							Còn {{ product.stock_quantity }} máy trong kho
						</span>
						<span v-else class="text-brand-red font-bold">Tạm hết hàng</span>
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
						<span class="text-sm sm:text-base text-brand-muted/50 line-through">
							{{ formattedOriginalPrice }}
						</span>
						<span
							class="px-2 py-0.5 rounded text-xs font-bold bg-brand-red/20 text-brand-red border border-brand-red/30"
						>
							Tiết kiệm {{ savingsAmount }}
						</span>
					</div>
					<p class="text-xs text-brand-muted">
						* Giá đã bao gồm thuế VAT và miễn phí công lắp đặt trọn gói.
					</p>
				</div>

				<div
					class="p-4 rounded-2xl bg-brand-card border border-brand-border space-y-3"
				>
					<div
						class="flex items-center justify-between text-xs pb-2 border-b border-brand-border/60"
					>
						<span
							class="font-bold text-brand-text uppercase tracking-wider flex items-center gap-1.5"
						>
							<Cpu :size="16" class="text-brand-cyan" />
							<span>CẤU HÌNH PHẦN CỨNG CHI TIẾT</span>
						</span>
					</div>
					<div class="grid grid-cols-2 gap-2 text-xs">
						<div
							class="p-2.5 rounded-xl bg-brand-border/30 border border-brand-border/60"
						>
							<span
								class="text-brand-muted text-[10px] uppercase block font-semibold"
							>
								Vi xử lý (CPU)
							</span>
							<span class="text-brand-text font-bold truncate block">
								{{ product.specifications.cpu }}
							</span>
						</div>
						<div
							class="p-2.5 rounded-xl bg-brand-border/30 border border-brand-border/60"
						>
							<span
								class="text-brand-muted text-[10px] uppercase block font-semibold"
							>
								Card đồ họa (VGA)
							</span>
							<span class="text-brand-text font-bold truncate block">
								{{ product.specifications.vga }}
							</span>
						</div>
						<div
							class="p-2.5 rounded-xl bg-brand-border/30 border border-brand-border/60"
						>
							<span
								class="text-brand-muted text-[10px] uppercase block font-semibold"
							>
								Bộ nhớ (RAM)
							</span>
							<span class="text-brand-text font-bold truncate block">
								{{ product.specifications.ram }}
							</span>
						</div>
						<div
							class="p-2.5 rounded-xl bg-brand-border/30 border border-brand-border/60"
						>
							<span
								class="text-brand-muted text-[10px] uppercase block font-semibold"
							>
								Lưu trữ (SSD)
							</span>
							<span class="text-brand-text font-bold truncate block">
								{{ product.specifications.ssd }}
							</span>
						</div>
					</div>
				</div>

				<div class="space-y-3 pt-2">
					<div class="flex items-center gap-3">
						<div
							class="flex items-center rounded-xl bg-brand-card border border-brand-border p-1"
						>
							<button
								type="button"
								@click="changeQty(-1)"
								class="w-9 h-9 rounded-lg hover:bg-brand-card-hover text-brand-muted hover:text-white flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
							>
								-
							</button>
							<span
								class="w-12 text-center text-sm font-bold text-brand-text select-none"
							>
								{{ quantity }}
							</span>
							<button
								type="button"
								@click="changeQty(1)"
								class="w-9 h-9 rounded-lg hover:bg-brand-card-hover text-brand-muted hover:text-white flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
							>
								+
							</button>
						</div>

						<button
							type="button"
							@click="addToCart"
							class="flex-1 py-3 px-4 rounded-xl bg-brand-card hover:bg-brand-red border border-brand-red text-brand-red hover:text-white font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
						>
							<ShoppingCart :size="16" /><span>Thêm vào giỏ</span>
						</button>
					</div>

					<button
						type="button"
						@click="buyNow"
						class="w-full py-4 rounded-xl bg-linear-to-r from-brand-red to-orange-600 hover:from-brand-red-hover hover:to-orange-500 text-white font-display font-black text-sm uppercase tracking-wider flex flex-col items-center justify-center shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
					>
						<span>MUA NGAY - GIAO SIÊU TỐC 2 GIỜ</span>
						<span class="text-[11px] font-sans font-normal opacity-90">
							Hỗ trợ trả góp 0% lãi suất • Kiểm tra hàng trước khi thanh toán
						</span>
					</button>
				</div>
			</div>

			<div class="lg:col-span-3 space-y-5">
				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-lg"
				>
					<h3
						class="font-display font-bold text-xs text-brand-text uppercase tracking-wider border-b border-brand-border/60 pb-3 flex items-center gap-2"
					>
						<BadgeCheck :size="16" class="text-brand-cyan" />
						<span>CHÍNH SÁCH GEARZONE</span>
					</h3>
					<ul class="space-y-3.5 text-xs">
						<li class="flex items-start gap-3">
							<div
								class="w-7 h-7 rounded-lg bg-brand-border/60 flex items-center justify-center text-brand-cyan shrink-0"
							>
								<Truck :size="16" />
							</div>
							<div>
								<p class="font-bold text-brand-text">Giao hàng miễn phí</p>
								<p class="text-brand-muted text-[11px]">
									Toàn quốc, nội thành hỏa tốc 2H
								</p>
							</div>
						</li>
						<li class="flex items-start gap-3">
							<div
								class="w-7 h-7 rounded-lg bg-brand-border/60 flex items-center justify-center text-brand-red shrink-0"
							>
								<Wrench :size="16" />
							</div>
							<div>
								<p class="font-bold text-brand-text">
									Lắp đặt &amp; Test tận nơi
								</p>
								<p class="text-brand-muted text-[11px]">
									Kỹ thuật viên bàn giao tại nhà
								</p>
							</div>
						</li>
						<li class="flex items-start gap-3">
							<div
								class="w-7 h-7 rounded-lg bg-brand-border/60 flex items-center justify-center text-brand-amber shrink-0"
							>
								<CreditCard :size="16" />
							</div>
							<div>
								<p class="font-bold text-brand-text">Trả góp 0% tiện lợi</p>
								<p class="text-brand-muted text-[11px]">
									Qua thẻ tín dụng hoặc CCCD
								</p>
							</div>
						</li>
						<li class="flex items-start gap-3">
							<div
								class="w-7 h-7 rounded-lg bg-brand-border/60 flex items-center justify-center text-emerald-400 shrink-0"
							>
								<Headphones :size="16" />
							</div>
							<div>
								<p class="font-bold text-brand-text">Hỗ trợ kỹ thuật 24/7</p>
								<p class="text-brand-muted text-[11px]">
									Hotline: 1900 8888 (Miễn phí)
								</p>
							</div>
						</li>
					</ul>
				</div>
				<div
					class="p-5 rounded-2xl bg-brand-card border border-brand-border space-y-3"
				>
					<div
						class="flex items-center gap-2 text-xs font-bold text-brand-text uppercase tracking-wider"
					>
						<MapPin :size="16" class="text-brand-red" />
						<span>SHOWROOM TRẢI NGHIỆM</span>
					</div>
					<div class="space-y-2 text-xs text-brand-muted">
						<p class="p-2.5 rounded-xl bg-brand-border/40">
							📍 <b class="text-brand-text">Hồ Chí Minh:</b> 78-80 Hoàng Hoa
							Thám, Tân Bình
						</p>
						<p class="p-2.5 rounded-xl bg-brand-border/40">
							📍 <b class="text-brand-text">Hà Nội:</b> 108 Thái Hà, Đống Đa, Hà
							Nội
						</p>
					</div>
				</div>
			</div>
		</div>

		<div class="pt-8 border-t border-brand-border/60 space-y-6">
			<div
				class="flex items-center gap-2 sm:gap-4 border-b border-brand-border overflow-x-auto no-scrollbar text-sm font-display font-bold uppercase tracking-wider"
			>
				<button
					type="button"
					@click="activeTab = 'desc'"
					class="py-3.5 px-4 sm:px-6 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
					:class="
						activeTab === 'desc'
							? 'border-brand-red text-brand-red'
							: 'border-transparent text-brand-muted hover:text-brand-text'
					"
				>
					<FileText :size="16" />
					<span>MÔ TẢ &amp; ĐÁNH GIÁ THỰC TẾ</span>
				</button>
				<button
					type="button"
					@click="activeTab = 'specs'"
					class="py-3.5 px-4 sm:px-6 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
					:class="
						activeTab === 'specs'
							? 'border-brand-red text-brand-red'
							: 'border-transparent text-brand-muted hover:text-brand-text'
					"
				>
					<Cpu :size="16" />
					<span>THÔNG SỐ KỸ THUẬT</span>
				</button>
				<button
					type="button"
					@click="activeTab = 'reviews'"
					class="py-3.5 px-4 sm:px-6 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
					:class="
						activeTab === 'reviews'
							? 'border-brand-red text-brand-red'
							: 'border-transparent text-brand-muted hover:text-brand-text'
					"
				>
					<MessageSquare :size="16" />
					<span>ĐÁNH GIÁ TỪ KHÁCH HÀNG ({{ reviews.length }})</span>
				</button>
			</div>

			<div
				v-show="activeTab === 'desc'"
				class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
			>
				<div class="lg:col-span-8 space-y-6">
					<div
						class="p-6 sm:p-8 rounded-2xl bg-brand-card border border-brand-border space-y-4"
					>
						<div
							v-html="product.description"
							class="text-sm leading-relaxed"
						></div>
						<div
							class="rounded-2xl overflow-hidden border border-brand-border/80 my-4 shadow-xl"
						>
							<img
								src="https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=1200&auto=format&fit=crop"
								alt="PC GEARZONE Apex Valkyrie"
								class="w-full h-auto max-h-125 object-cover"
							/>
							<div
								class="p-3 bg-brand-border/40 text-center text-xs text-brand-muted"
							>
								Không gian trải nghiệm thực tế với góc máy GearZone tối giản,
								hiện đại
							</div>
						</div>
					</div>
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
					<div class="divide-y divide-brand-border/60 text-xs">
						<div
							v-for="(val, key) in product.specifications"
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
							{{ product.rating }}
						</span>
						<div class="flex justify-center text-brand-amber my-2">
							<Star
								v-for="s in 5"
								:key="s"
								:size="16"
								class="fill-brand-amber text-brand-amber"
							/>
						</div>
						<p class="text-xs text-brand-muted">
							{{ reviews.length }} khách hàng đã đánh giá
						</p>
					</div>

					<div class="md:col-span-8 space-y-2 text-xs">
						<div class="flex items-center gap-2">
							<span class="w-10">5 sao</span>
							<div
								class="flex-1 h-2 rounded-full bg-brand-border overflow-hidden"
							>
								<div
									class="h-full bg-brand-amber rounded-full"
									style="width: 95%"
								></div>
							</div>
							<span class="w-8 text-right font-bold text-brand-muted">95%</span>
						</div>
						<div class="flex items-center gap-2">
							<span class="w-10">4 sao</span>
							<div
								class="flex-1 h-2 rounded-full bg-brand-border overflow-hidden"
							>
								<div
									class="h-full bg-brand-amber rounded-full"
									style="width: 5%"
								></div>
							</div>
							<span class="w-8 text-right font-bold text-brand-muted">5%</span>
						</div>
					</div>
				</div>

				<div
					class="p-6 rounded-2xl bg-brand-card border border-brand-border space-y-4 shadow-lg"
				>
					<div class="flex items-center justify-between">
						<div>
							<h4 class="font-bold text-sm text-brand-text">
								Bạn đã dùng sản phẩm này?
							</h4>
							<p class="text-xs text-brand-muted">
								Chia sẻ trải nghiệm thực tế để giúp cộng đồng GearZone có góc
								nhìn tốt nhất.
							</p>
						</div>
						<button
							type="button"
							@click="toggleReviewForm"
							class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shadow-md"
						>
							<Edit3 :size="16" />
							<span>Viết đánh giá ngay</span>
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
								Cảm nhận chi tiết của bạn về sản phẩm (Không bắt buộc):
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
								class="px-4 py-2 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-muted text-xs font-bold transition-colors cursor-pointer"
							>
								Hủy bỏ
							</button>
							<button
								type="button"
								@click="submitReview"
								class="px-5 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-md"
							>
								Gửi đánh giá
							</button>
						</div>
					</div>
				</div>

				<div class="space-y-4">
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
									{{ r.avatarText }}
								</div>
								<div>
									<h5
										class="font-bold text-xs text-brand-text flex items-center gap-2"
									>
										{{ r.author }}
										<span
											v-if="r.isVerified"
											class="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30"
										>
											✓ Đã mua hàng tại GearZone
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
										<span class="text-brand-muted ml-2">{{ r.date }}</span>
									</div>
								</div>
							</div>
						</div>
						<p class="text-xs text-brand-text/90 leading-relaxed">
							{{ r.content }}
						</p>
					</div>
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
					class="w-10 h-10 rounded-xl bg-brand-border/60 border border-brand-border text-brand-cyan flex items-center justify-center cursor-pointer"
				>
					<ShoppingCart :size="18" />
				</button>
				<button
					type="button"
					@click="buyNow"
					class="px-5 py-2.5 rounded-xl bg-linear-to-r from-brand-red to-orange-600 text-white font-bold text-xs uppercase tracking-wider shadow-md cursor-pointer"
				>
					MUA NGAY
				</button>
			</div>
		</div>
	</div>
</template>
