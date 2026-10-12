<template>
	<section class="w-full">
		<div
			class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4"
		>
			<span
				class="text-[11px] sm:text-xs font-bold text-brand-muted/70 uppercase tracking-widest"
			>
				ĐỐI TÁC THƯƠNG HIỆU CHIẾN LƯỢC TOÀN CẦU
			</span>
			<div
				class="flex items-center gap-1.5 text-xs text-brand-cyan font-semibold"
			>
				<ShieldCheck :size="15" />
				<span>100% Bảo hành chính hãng</span>
			</div>
		</div>

		<div
			class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3"
		>
			<router-link
				v-for="brand in brands"
				:key="brand.id"
				:to="`/products?brand=${brand.slug}`"
				class="bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-cyan/40 rounded-xl px-3 py-3.5 text-center transition-all duration-300 shadow-sm flex items-center justify-center group"
			>
				<span
					class="text-xs font-bold text-brand-muted group-hover:text-brand-text transition-colors tracking-wider font-display uppercase truncate"
				>
					{{ brand.name }}
				</span>
			</router-link>
		</div>
	</section>
</template>
<script setup>
import { ShieldCheck } from "@lucide/vue";

const brands = [
	{ id: 1, name: "ASUS ROG", slug: "asus-rog" },
	{ id: 2, name: "MSI GAMING", slug: "msi-gaming" },
	{ id: 3, name: "CORSAIR", slug: "corsair" },
	{ id: 4, name: "LOGITECH G", slug: "logitech-g" },
	{ id: 5, name: "RAZER", slug: "razer" },
	{ id: 6, name: "GIGABYTE AORUS", slug: "gigabyte-aorus" },
	{ id: 7, name: "KINGSTON FURY", slug: "kingston-fury" },
	{ id: 8, name: "STEELSERIES", slug: "steelseries" },
];
</script>
