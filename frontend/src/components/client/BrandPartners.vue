<script setup>
import { ref, onMounted } from "vue";
import { ShieldCheck, Loader2 } from "@lucide/vue";
import api from "../../services/api.js";

// ====================================================

const brands = ref([]);
const isLoading = ref(true);

// ====================================================

// ====================================================

// ====================================================

// ====================================================

const fetchBrands = async () => {
	isLoading.value = true;
	try {
		const res = await api.get("/brands");
		const list = res.data?.brands || [];
		brands.value = list.filter((b) => b.status === 1);
	} catch (error) {
		console.error("Không thể tải danh sách thương hiệu:", error);
	} finally {
		isLoading.value = false;
	}
};

// ====================================================

onMounted(() => {
	fetchBrands();
});
</script>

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

		<!-- Loading State -->
		<div
			v-if="isLoading"
			class="flex items-center justify-center py-8 text-brand-muted gap-2 text-xs"
		>
			<Loader2 class="animate-spin text-brand-cyan" :size="18" />
			<span>Đang tải danh sách thương hiệu...</span>
		</div>

		<!-- Brands Grid -->
		<div
			v-else-if="brands.length > 0"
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
