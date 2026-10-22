<script setup>
import {
	Flame,
	Gift,
	ShoppingBag,
	SlidersHorizontal,
	ArrowRight,
} from "@lucide/vue";

// ====================================================

const mainBanner = {
	tag: "FLAGSHIP EDITION",
	subTag: "GEFORCE RTX 4090 D-SERIES",
	title: "SIÊU PHẨM PC HI-END SỨC MẠNH VÔ SONG",
	desc: "Trang bị tản nhiệt nước Custom Loop ống đồng mạ niken, vi xử lý Intel Core i9-14900KS ép xung đỉnh cao và kiến trúc đồ họa Ada Lovelace 24GB VRAM.",
	price: "89.990.000đ",
	originalPrice: "112.500.000đ",
	gift: "Tặng màn hình Gaming OLED 240Hz",
	link: "/products",
	bgImage:
		"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=1200&auto=format&fit=crop",
};

const sideBanners = [
	{
		id: 1,
		tag: "ROG STRIX SCAR 18",
		discount: "GIẢM 12.000.000đ",
		title: "Quái Thú Esports Core i9 14th Gen",
		gift: "Tặng kèm Balo ROG Ranger & Chuột Gladius III",
		price: "72.990.000đ",
		originalPrice: "84.990.000đ",
		image:
			"https://images.unsplash.com/photo-1603302576837-37561b2e2302?q=80&w=600&auto=format&fit=crop",
		link: "/products",
	},
	{
		id: 2,
		tag: "TUẦN LỄ GEAR ESPORTS",
		subTag: "LOGITECH G & RAZER",
		title: "Mua Chuột & Bàn Phím Tặng Lót Chuột XL",
		gift: "Giảm thêm 15% khi mua theo Combo",
		pricePrefix: "Chỉ từ",
		price: "1.290.000đ",
		image:
			"https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=600&auto=format&fit=crop",
		link: "/products",
	},
];

// ====================================================

// ====================================================

// ====================================================

// ====================================================

// ====================================================
</script>

<template>
	<section class="w-full">
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
			<!-- Main Featured Banner -->
			<div
				class="lg:col-span-8 relative overflow-hidden rounded-2xl bg-brand-card border border-brand-border p-6 sm:p-8 lg:p-10 flex flex-col justify-between min-h-110 lg:min-h-125 shadow-2xl"
			>
				<img
					:src="mainBanner.bgImage"
					alt="Hero PC"
					class="absolute right-0 top-0 bottom-0 w-full sm:w-3/5 h-full object-cover object-center opacity-40 sm:opacity-75 pointer-events-none"
				/>

				<div
					class="absolute inset-0 bg-linear-to-t sm:bg-linear-to-r from-brand-card via-brand-card/90 to-transparent z-10 pointer-events-none"
				></div>

				<div class="relative z-20 flex flex-col items-start gap-4 max-w-xl">
					<div class="flex flex-wrap items-center gap-2">
						<span
							class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-brand-red/20 text-brand-red border border-brand-red/30 tracking-wider"
						>
							<Flame :size="13" />
							{{ mainBanner.tag }}
						</span>
						<span
							class="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-brand-border/80 text-brand-cyan border border-brand-border"
						>
							{{ mainBanner.subTag }}
						</span>
					</div>

					<div>
						<h1
							class="font-display font-black text-2xl sm:text-4xl lg:text-5xl text-brand-text uppercase leading-tight tracking-tight"
						>
							{{ mainBanner.title }}
						</h1>
						<p
							class="text-xs sm:text-sm text-brand-muted/80 leading-relaxed mt-3"
						>
							{{ mainBanner.desc }}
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
								{{ mainBanner.price }}
							</span>
							<span class="text-xs sm:text-sm text-brand-muted/40 line-through">
								{{ mainBanner.originalPrice }}
							</span>
							<span
								class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-border/80 text-brand-amber text-[11px] font-medium border border-brand-amber/30"
							>
								<Gift :size="13" />
								{{ mainBanner.gift }}
							</span>
						</div>
					</div>

					<div class="flex flex-wrap items-center gap-3 pt-3">
						<router-link
							:to="mainBanner.link"
							class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-all shadow-lg shadow-brand-red/20 hover:shadow-brand-red/40"
						>
							<ShoppingBag :size="16" />
							<span>XEM NGAY</span>
						</router-link>
						<router-link
							:to="mainBanner.link"
							class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-card-hover hover:bg-brand-border text-brand-text text-xs sm:text-sm font-bold uppercase tracking-wider border border-brand-border transition-colors"
						>
							<SlidersHorizontal :size="16" />
							<span>BUILD CẤU HÌNH NGAY</span>
						</router-link>
					</div>
				</div>
			</div>

			<!-- Side Promotion Cards -->
			<div class="lg:col-span-4 flex flex-col justify-between gap-4 lg:gap-6">
				<router-link
					v-for="item in sideBanners"
					:key="item.id"
					:to="item.link"
					class="flex-1 bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-cyan/40 rounded-2xl p-5 sm:p-6 transition-all duration-300 flex flex-col justify-between group shadow-lg"
				>
					<div class="flex items-center justify-between gap-2">
						<span
							class="text-[11px] font-bold text-brand-cyan uppercase tracking-wider"
						>
							{{ item.tag }}
						</span>
						<span
							v-if="item.discount"
							class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-brand-red/20 text-brand-red border border-brand-red/30 uppercase"
						>
							{{ item.discount }}
						</span>
						<span
							v-else-if="item.subTag"
							class="text-[10px] text-brand-muted/70 font-semibold uppercase"
						>
							{{ item.subTag }}
						</span>
					</div>

					<div class="my-3">
						<h2
							class="font-display font-bold text-base sm:text-lg text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 leading-snug"
						>
							{{ item.title }}
						</h2>
						<p class="text-xs text-brand-muted/70 mt-1 line-clamp-1">
							{{ item.gift }}
						</p>
					</div>

					<div
						class="flex items-center justify-between pt-3 border-t border-brand-border/60"
					>
						<div>
							<span
								v-if="item.originalPrice"
								class="text-xs text-brand-muted/40 line-through block"
							>
								{{ item.originalPrice }}
							</span>
							<span
								v-else-if="item.pricePrefix"
								class="text-[11px] text-brand-muted/60 block"
							>
								{{ item.pricePrefix }}
							</span>
							<span
								class="text-lg sm:text-xl font-black font-display tracking-tight"
								:class="item.discount ? 'text-brand-red' : 'text-brand-cyan'"
							>
								{{ item.price }}
							</span>
						</div>

						<div
							class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 relative bg-brand-border/40 border border-brand-border"
						>
							<img
								:src="item.image"
								:alt="item.title"
								class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
							/>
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
