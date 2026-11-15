<script setup>
import { Flame, ShoppingBag, Zap, CheckCircle2 } from "@lucide/vue";
</script>

<template>
	<section class="w-full">
		<div
			class="relative w-full rounded-3xl overflow-hidden border border-brand-border/80 shadow-2xl min-h-115 sm:min-h-125 lg:min-h-135 flex items-center p-6 sm:p-10 lg:p-14"
		>
			<img
				src="/hero-banner.jpg"
				alt="GearZone Gaming Banner"
				class="absolute inset-0 w-full h-full object-cover object-center"
			/>

			<div
				class="absolute inset-0 bg-linear-to-r from-[#070a12]/95 via-[#070a12]/85 to-[#070a12]/30 sm:to-transparent z-10 pointer-events-none"
			></div>
			<div
				class="absolute inset-0 bg-linear-to-t from-[#070a12]/90 via-transparent to-transparent z-10 pointer-events-none"
			></div>

			<div class="relative z-20 max-w-2xl space-y-6 text-left">
				<div class="space-y-3">
					<h1
						class="font-display font-black text-3xl sm:text-5xl lg:text-6xl text-brand-text uppercase leading-[1.12] tracking-tight drop-shadow-md"
					>
						NÂNG TẦM TRẢI NGHIỆM
						<span
							class="block bg-linear-to-r from-brand-red via-orange-400 to-amber-300 bg-clip-text text-transparent"
						>
							GAMING &amp; CÔNG NGHỆ
						</span>
						ĐỈNH CAO
					</h1>

					<p
						class="text-xs sm:text-sm md:text-base text-brand-muted/90 leading-relaxed max-w-xl"
					>
						Hệ thống phân phối Laptop Gaming, PC Đồ Họa, Linh kiện máy tính
						&amp; Gaming Gear cao cấp. Cam kết 100% chính hãng, bảo hành uy tín,
						giá tốt nhất thị trường.
					</p>
				</div>

				<div
					class="flex flex-wrap items-center gap-4 sm:gap-6 pt-3 border-t border-brand-border/60 text-[11px] sm:text-xs text-brand-muted/80 font-medium"
				>
					<div class="flex items-center gap-1.5">
						<CheckCircle2 :size="14" class="text-emerald-400 shrink-0" />
						<span>100% Hàng chính hãng</span>
					</div>
					<div class="flex items-center gap-1.5">
						<CheckCircle2 :size="14" class="text-emerald-400 shrink-0" />
						<span>Đổi mới 30 ngày nếu lỗi</span>
					</div>
					<div class="flex items-center gap-1.5">
						<CheckCircle2 :size="14" class="text-emerald-400 shrink-0" />
						<span>Giao hàng nhanh 2h</span>
					</div>
				</div>
			</div>
		</div>
	</section>
</template>
