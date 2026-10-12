<template>
	<section class="w-full">
		<div class="flex items-start gap-3 mb-6">
			<div class="w-1.5 h-7 bg-brand-red rounded-full shrink-0 mt-0.5"></div>
			<div>
				<h2
					class="text-xl sm:text-2xl font-black font-display text-brand-text uppercase tracking-wider"
				>
					SẢN PHẨM BÁN CHẠY &amp; MỚI NHẤT
				</h2>
				<p class="text-xs sm:text-sm text-brand-muted/70 mt-1">
					Các sản phẩm phần cứng được cộng đồng game thủ và chuyên gia tin chọn
				</p>
			</div>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
			<div
				v-for="item in products"
				:key="item.id"
				class="bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-border/80 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-lg group"
			>
				<div
					class="relative aspect-4/3 w-full bg-brand-border/40 overflow-hidden flex items-center justify-center shrink-0"
				>
					<img
						:src="item.image"
						:alt="item.name"
						class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
					/>

					<div
						class="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start"
					>
						<span
							class="px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
						>
							{{ item.discount }}
						</span>
						<span
							v-if="item.tag"
							class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shadow-sm"
							:class="
								item.tag === 'NEW'
									? 'bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30'
									: 'bg-brand-amber/20 text-brand-amber border border-brand-amber/30'
							"
						>
							{{ item.tag }}
						</span>
					</div>

					<button
						type="button"
						class="w-8 h-8 rounded-full bg-black/50 hover:bg-brand-red backdrop-blur-xs text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer absolute top-2.5 right-2.5"
						title="Yêu thích"
					>
						<Heart :size="15" />
					</button>
				</div>

				<div class="p-4 flex flex-col justify-between flex-1">
					<div>
						<div
							class="flex items-center gap-1.5 text-xs text-brand-muted/80 mb-1.5"
						>
							<Star :size="13" class="text-brand-amber fill-brand-amber" />
							<span class="font-bold text-brand-text">{{ item.rating }}</span>
							<span class="text-brand-muted/60">
								({{ item.reviews }} đánh giá)
							</span>
						</div>

						<h3
							class="font-bold text-xs sm:text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 min-h-9.5 leading-snug"
						>
							{{ item.name }}
						</h3>

						<p class="text-[11px] text-brand-cyan mt-1.5 line-clamp-1">
							{{ item.specs }}
						</p>
					</div>

					<div
						class="flex items-end justify-between gap-2 pt-3 mt-2 border-t border-brand-border/50"
					>
						<div>
							<span class="text-xs text-brand-muted/40 line-through block">
								{{ item.originalPrice }}
							</span>
							<span
								class="text-lg sm:text-xl font-black font-display text-brand-red tracking-tight"
							>
								{{ item.price }}
							</span>
						</div>

						<button
							type="button"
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
			<button
				type="button"
				class="px-6 py-3 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-cyan/40 text-brand-text text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-md"
			>
				<span>XEM THÊM 520+ SẢN PHẨM KHÁC</span>
				<ChevronDown :size="16" />
			</button>
		</div>
	</section>
</template>

<script setup>
import { Star, Heart, ShoppingCart, ChevronDown } from "@lucide/vue";

const products = [
	{
		id: 1,
		name: "PC GEARZONE Valkyrie i7-14700K / 32GB RGB / RTX 4070Ti Super / 1T...",
		specs: "Socket LGA1700 • DDR5 8000MHz",
		price: "44.990.000đ",
		originalPrice: "52.900.000đ",
		discount: "-15%",
		tag: "HOT",
		rating: 4.9,
		reviews: 142,
		image:
			"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 2,
		name: "Mainboard ASUS ROG MAXIMUS Z790 DARK HERO (Wi-Fi 7 / DDR5)",
		specs: "Wi-Fi 7 Intel • 5x M.2 PCIe 5.0",
		price: "15.990.000đ",
		originalPrice: "19.500.000đ",
		discount: "-18%",
		tag: "NEW",
		rating: 5.0,
		reviews: 68,
		image:
			"https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 3,
		name: "Chuột Gaming Logitech G PRO X SUPERLIGHT 2 DEX Wireless",
		specs: "Hero 2 Sensor • 44.000 DPI",
		price: "3.290.000đ",
		originalPrice: "4.390.000đ",
		discount: "-25%",
		tag: null,
		rating: 4.8,
		reviews: 310,
		image:
			"https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 4,
		name: "RAM Corsair Dominator Titanium RGB 64GB (2x32GB) DDR5 6600MHz",
		specs: "Intel XMP 3.0 • iCUE Compatible",
		price: "7.890.000đ",
		originalPrice: "9.890.000đ",
		discount: "-20%",
		tag: "HOT",
		rating: 4.9,
		reviews: 95,
		image:
			"https://images.unsplash.com/photo-1562976540-1502c2145186?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 5,
		name: "Tai Nghe Không Dây SteelSeries Arctis Nova Pro Wireless ANC",
		specs: "Hi-Res Certified • Pin kép Hot-swap",
		price: "8.790.000đ",
		originalPrice: "9.990.000đ",
		discount: "-12%",
		tag: null,
		rating: 4.9,
		reviews: 184,
		image:
			"https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 6,
		name: "Card màn hình MSI GeForce RTX 4080 SUPER 16G GAMING X SLIM",
		specs: "TORX FAN 5.0 • 16GB GDDR6X",
		price: "27.990.000đ",
		originalPrice: "35.990.000đ",
		discount: "-22%",
		tag: "HOT",
		rating: 4.9,
		reviews: 73,
		image:
			"https://images.unsplash.com/photo-1591488320449-011701bb6704?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 7,
		name: "Màn hình Gaming Alienware AW2725DF 27 inch 2K QD-OLED...",
		specs: "0.03ms GtG • 99.3% DCI-P3",
		price: "20.490.000đ",
		originalPrice: "24.500.000đ",
		discount: "-16%",
		tag: null,
		rating: 4.8,
		reviews: 51,
		image:
			"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 8,
		name: "Bàn Phím Cơ Wooting 60HE+ Rapid Trigger Hall Effect Magnetic Switch",
		specs: "Rapid Trigger 0.1mm • Lekker Switch",
		price: "4.890.000đ",
		originalPrice: "7.200.000đ",
		discount: "-32%",
		tag: "BESTSELLER",
		rating: 5.0,
		reviews: 428,
		image:
			"https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?q=80&w=500&auto=format&fit=crop",
	},
];
</script>
