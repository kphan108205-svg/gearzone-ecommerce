<script setup>
import { ShieldCheck, Rocket, RotateCcw, Banknote } from "@lucide/vue";

// ====================================================

const features = [
	{
		id: 1,
		title: "100% Chính hãng",
		desc: "Phân phối ủy quyền, VAT đầy đủ",
		icon: ShieldCheck,
		color: "text-brand-cyan",
	},
	{
		id: 2,
		title: "HỎA TỐC 2 GIỜ",
		desc: "Giao nhanh nội thành HN & HCM",
		icon: Rocket,
		color: "text-brand-red",
	},
	{
		id: 3,
		title: "1 ĐỔI 1 TRONG 30 NGÀY",
		desc: "Lỗi phần cứng đổi máy mới ngay",
		icon: RotateCcw,
		color: "text-brand-amber",
	},
	{
		id: 4,
		title: "TRẢ GÓP LÃI SUẤT 0 %",
		desc: "Qua thẻ tín dụng & CCCD duyệt 5p",
		icon: Banknote,
		color: "text-brand-cyan",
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
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
			<div
				v-for="item in features"
				:key="item.id"
				class="bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-border/80 rounded-xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 transition-all duration-300 shadow-sm group cursor-pointer"
			>
				<div
					class="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-brand-border/60 border border-brand-border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
				>
					<component :is="item.icon" :size="22" :class="item.color" />
				</div>

				<div class="flex flex-col min-w-0">
					<h3
						class="font-display font-bold text-xs sm:text-sm text-brand-text uppercase tracking-tight leading-tight truncate"
					>
						{{ item.title }}
					</h3>
					<p
						class="text-[11px] sm:text-xs text-brand-muted/70 mt-1 leading-snug line-clamp-1"
					>
						{{ item.desc }}
					</p>
				</div>
			</div>
		</div>
	</section>
</template>
