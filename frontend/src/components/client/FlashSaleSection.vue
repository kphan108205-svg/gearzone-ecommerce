<template>
	<section class="w-full">
		<div
			class="bg-brand-card/60 border border-brand-border rounded-2xl p-4 sm:p-6 lg:p-8 shadow-2xl backdrop-blur-sm"
		>
			<div
				class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-brand-border/60"
			>
				<div class="flex items-center gap-3 sm:gap-4">
					<div
						class="w-12 h-12 rounded-2xl bg-brand-red flex items-center justify-center text-white shadow-lg shadow-brand-red/30 shrink-0"
					>
						<Flame :size="26" />
					</div>

					<div>
						<div class="flex items-center gap-2.5 flex-wrap">
							<h2
								class="text-2xl sm:text-3xl font-black font-display text-brand-text uppercase tracking-wider"
							>
								FLASH SALE
							</h2>
							<span
								class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-red/20 text-brand-red border border-brand-red/30 tracking-wider uppercase"
							>
								GIỜ VÀNG GIÁ SỐC
							</span>
						</div>
						<p class="text-xs text-brand-muted/70 mt-0.5">
							Ưu đãi kết thúc khi hết thời gian hoặc đủ số lượng suất bán
						</p>
					</div>
				</div>

				<div class="flex items-center gap-3 self-start md:self-auto">
					<span
						class="text-xs font-bold text-brand-muted/80 uppercase tracking-wider hidden sm:inline"
					>
						KẾT THÚC TRONG:
					</span>

					<div class="flex items-center gap-1.5 sm:gap-2">
						<div class="flex flex-col items-center">
							<div
								class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-border/80 border border-brand-border flex items-center justify-center font-display font-black text-base sm:text-xl text-brand-red shadow-inner"
							>
								{{ timeLeft.hours }}
							</div>
							<span
								class="text-[9px] font-bold text-brand-muted/60 mt-1 uppercase"
							>
								GIỜ
							</span>
						</div>

						<span class="font-black text-brand-red text-lg mb-4">:</span>

						<div class="flex flex-col items-center">
							<div
								class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-border/80 border border-brand-border flex items-center justify-center font-display font-black text-base sm:text-xl text-brand-red shadow-inner"
							>
								{{ timeLeft.minutes }}
							</div>
							<span
								class="text-[9px] font-bold text-brand-muted/60 mt-1 uppercase"
							>
								PHÚT
							</span>
						</div>

						<span class="font-black text-brand-red text-lg mb-4">:</span>

						<div class="flex flex-col items-center">
							<div
								class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-brand-border/80 border border-brand-border flex items-center justify-center font-display font-black text-base sm:text-xl text-brand-red shadow-inner"
							>
								{{ timeLeft.seconds }}
							</div>
							<span
								class="text-[9px] font-bold text-brand-muted/60 mt-1 uppercase"
							>
								GIÂY
							</span>
						</div>
					</div>
				</div>
			</div>

			<div
				class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 pt-6"
			>
				<div
					v-for="item in flashSaleProducts"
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
						<span
							class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
						>
							{{ item.discount }}
						</span>
						<span
							class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30 backdrop-blur-xs uppercase"
						>
							{{ item.specBadge }}
						</span>
					</div>

					<div class="p-4 flex flex-col justify-between flex-1">
						<div>
							<span
								class="text-[11px] font-bold text-brand-cyan uppercase tracking-wider block"
							>
								{{ item.category }}
							</span>

							<h3
								class="font-bold text-xs sm:text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 mt-1 min-h-[38px] leading-snug"
							>
								{{ item.name }}
							</h3>

							<div class="flex items-baseline gap-2 mt-3 mb-2">
								<span
									class="text-lg sm:text-xl font-black font-display text-brand-red tracking-tight"
								>
									{{ item.price }}
								</span>
								<span class="text-xs text-brand-muted/40 line-through">
									{{ item.originalPrice }}
								</span>
							</div>
						</div>

						<div>
							<div
								class="relative h-5 rounded-full bg-brand-border overflow-hidden flex items-center justify-center my-2"
							>
								<div
									class="absolute left-0 top-0 bottom-0 rounded-full transition-all duration-500"
									:class="
										item.isHot
											? 'bg-linear-to-r from-brand-amber to-brand-red'
											: 'bg-brand-amber'
									"
									:style="{ width: `${item.soldPercent}%` }"
								></div>
								<span
									class="relative z-10 text-[10px] font-bold text-white flex items-center gap-1 drop-shadow-sm uppercase"
								>
									<component
										:is="item.isHot ? Zap : Flame"
										:size="12"
										class="shrink-0"
									/>
									{{ item.soldLabel }}
								</span>
							</div>

							<button
								type="button"
								class="w-full py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-dark text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md shadow-brand-red/20 hover:shadow-brand-red/40 cursor-pointer mt-1"
							>
								<ShoppingCart :size="15" />
								<span>MUA NGAY</span>
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { Flame, Zap, ShoppingCart } from "@lucide/vue";

const timeLeft = ref({
	hours: "02",
	minutes: "37",
	seconds: "17",
});

let timer = null;

const endTime = new Date();
endTime.setHours(endTime.getHours() + 2);
endTime.setMinutes(endTime.getMinutes() + 37);
endTime.setSeconds(endTime.getSeconds() + 17);

const updateCountdown = () => {
	const now = new Date();
	const diff = Math.max(0, endTime - now);

	const h = Math.floor(diff / (1000 * 60 * 60));
	const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
	const s = Math.floor((diff % (1000 * 60)) / 1000);

	timeLeft.value = {
		hours: String(h).padStart(2, "0"),
		minutes: String(m).padStart(2, "0"),
		seconds: String(s).padStart(2, "0"),
	};
};

onMounted(() => {
	updateCountdown();
	timer = setInterval(updateCountdown, 1000);
});

onUnmounted(() => {
	if (timer) clearInterval(timer);
});

const flashSaleProducts = [
	{
		id: 1,
		discount: "-22%",
		specBadge: "16GB OC",
		category: "VGA / CARD ĐỒ HỌA",
		name: "ASUS ROG Strix GeForce RTX 4070 Ti SUPER OC 16GB GDDR6X",
		price: "25.990.000đ",
		originalPrice: "33.500.000đ",
		soldPercent: 85,
		soldLabel: "Đã bán 85%",
		isHot: false,
		image:
			"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 2,
		discount: "-35%",
		specBadge: "WIRELESS",
		category: "BÀN PHÍM CƠ CUSTOM",
		name: "Bàn Phím Cơ IQUNIX F97 Hitchhiker Wireless RGB TTC Gold Pink",
		price: "3.490.000đ",
		originalPrice: "5.390.000đ",
		soldPercent: 92,
		soldLabel: "Đã bán 92% - Sắp hết!",
		isHot: true,
		image:
			"https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 3,
		discount: "-28%",
		specBadge: "54 GRAM",
		category: "CHUỘT GAMING ESPORTS",
		name: "Chuột Razer Viper V3 Pro Ultra-lightweight 8000Hz Wireless",
		price: "3.190.000đ",
		originalPrice: "4.450.000đ",
		soldPercent: 78,
		soldLabel: "Đã bán 78%",
		isHot: false,
		image:
			"https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=500&auto=format&fit=crop",
	},
	{
		id: 4,
		discount: "-30%",
		specBadge: "240HZ 0.03MS",
		category: "MÀN HÌNH GAMING",
		name: "Màn hình Samsung Odyssey OLED G9 49 inch Dual QHD 240Hz",
		price: "27.990.000đ",
		originalPrice: "39.990.000đ",
		soldPercent: 65,
		soldLabel: "Đã bán 65%",
		isHot: false,
		image:
			"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?q=80&w=500&auto=format&fit=crop",
	},
];
</script>
