<template>
	<header
		class="fixed top-0 left-0 w-full z-50 bg-brand-bg/95 backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.5)] border-b border-brand-border"
	>
		<!-- Topbar -->
		<div
			class="hidden md:flex bg-brand-border px-4 sm:px-8 text-brand-muted text-[11px] font-medium py-1.5 items-center justify-between"
		>
			<div class="flex items-center gap-2">
				<Flame :size="16" class="text-brand-red shrink-0" />
				<span
					class="font-bold text-brand-text uppercase tracking-wider font-display"
				>
					SIÊU HỘI GAMING GEAR THÁNG 10 - GIẢM ĐẾN 50%
				</span>
				<span class="text-brand-border hidden lg:inline">|</span>
				<span class="text-brand-cyan font-semibold hidden lg:inline">
					GIAO NHANH 2H NỘI THÀNH
				</span>
			</div>

			<div class="flex items-center gap-6">
				<a
					class="flex items-center gap-1 hover:text-brand-cyan transition-colors"
					href="tel:18006975"
				>
					<Phone :size="14" />
					<span>Hotline: 1800 6975 (08:00 - 21:30)</span>
				</a>
				<a
					class="hidden lg:flex items-center gap-1 hover:text-brand-cyan transition-colors"
					href="#"
				>
					<Store :size="14" />
					<span>Hệ thống Showroom (TP.HCM &amp; HN)</span>
				</a>
			</div>
		</div>

		<!-- Mainbar -->
		<div
			class="h-16 sm:h-20 px-3 sm:px-8 flex items-center justify-between gap-3 sm:gap-5 w-full"
		>
			<!-- Logo -->
			<router-link
				to="/"
				class="flex items-center gap-2 sm:gap-3 shrink-0 group"
			>
				<img
					src="/logo.png"
					alt="GEARZONE Gaming Logo"
					class="h-7 sm:h-9 w-auto object-contain"
				/>
				<span
					class="text-lg sm:text-2xl font-black tracking-wider uppercase text-brand-text font-display hidden sm:inline"
				>
					GEARZONE
				</span>
			</router-link>

			<!-- Search -->
			<div class="flex-1 max-w-2xl">
				<div class="relative flex items-center">
					<div
						class="absolute left-3 sm:left-3.5 flex items-center pointer-events-none text-brand-muted/60"
					>
						<Keyboard class="w-4.5 h-4.5 sm:w-5 sm:h-5" />
					</div>
					<input
						class="w-full bg-brand-card pl-9 sm:pl-11 pr-11 sm:pr-14 py-2 sm:py-2.5 rounded-lg text-brand-text text-xs sm:text-sm placeholder:text-brand-muted/50 focus:outline-none focus:bg-brand-card-hover border border-brand-border focus:border-brand-red/60 transition-all"
						placeholder="Tìm bàn phím cơ, chuột gaming..."
						type="text"
					/>
					<button
						class="absolute right-1 top-1 bottom-1 px-3 sm:px-4 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg flex items-center justify-center transition-colors cursor-pointer"
						type="button"
						title="Tìm kiếm"
					>
						<Search class="w-4.5 h-4.5 sm:w-5 sm:h-5" />
					</button>
				</div>
			</div>

			<!-- Actions -->
			<div class="flex items-center gap-3 sm:gap-6 shrink-0">
				<div class="hidden xl:flex items-center gap-2.5">
					<div
						class="w-9 h-9 rounded-lg bg-brand-border flex items-center justify-center text-brand-cyan"
					>
						<Headphones :size="20" />
					</div>
					<div class="flex flex-col">
						<span class="text-[11px] text-brand-muted leading-tight"
							>Tư vấn mua hàng</span
						>
						<span
							class="text-sm font-bold text-brand-text leading-tight font-display"
							>1800 6975</span
						>
					</div>
				</div>

				<router-link
					to="/orders"
					class="hidden lg:flex flex-col items-center gap-0.5 text-brand-muted hover:text-brand-text transition-colors"
				>
					<Truck :size="22" />
					<span class="text-[11px]">Tra cứu</span>
				</router-link>

				<router-link
					to="/"
					class="hidden sm:flex relative flex-col items-center gap-0.5 text-brand-muted hover:text-brand-text transition-colors"
					title="Yêu thích"
				>
					<div class="relative flex items-center justify-center">
						<Heart :size="22" />
						<span
							class="absolute -top-1.5 -right-2 bg-brand-red text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold"
						>
							2
						</span>
					</div>
					<span class="text-[11px]">Yêu thích</span>
				</router-link>

				<router-link
					to="/cart"
					class="relative flex flex-col items-center gap-0.5 text-brand-muted hover:text-brand-text transition-colors p-1"
					title="Giỏ hàng"
				>
					<div class="relative flex items-center justify-center">
						<ShoppingCart :size="22" />
						<span
							class="absolute -top-1.5 -right-2 bg-brand-red text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold"
						>
							3
						</span>
					</div>
					<span class="text-[10px] sm:text-[11px] hidden sm:inline"
						>Giỏ hàng</span
					>
				</router-link>

				<router-link
					to="/"
					class="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-card hover:bg-brand-card-hover border border-brand-border flex items-center justify-center text-brand-text transition shrink-0"
					title="Tài khoản"
				>
					<User class="w-4 h-4 sm:w-4.5 sm:h-4.5" />
				</router-link>
			</div>
		</div>

		<!-- Sub-nav -->
		<div
			class="bg-brand-card px-3 sm:px-8 py-2 border-t border-brand-border flex items-center justify-between md:justify-start gap-3 sm:gap-4"
		>
			<!-- Nút mở danh mục (Toggle trên Mobile) -->
			<button
				@click="isCategoryOpen = !isCategoryOpen"
				class="w-full md:w-auto flex items-center justify-between md:justify-start gap-2 bg-brand-red px-3 sm:px-4 py-1.5 rounded-lg text-white font-bold text-xs cursor-pointer hover:bg-brand-red-dark transition-colors shrink-0"
				type="button"
				:aria-expanded="isCategoryOpen"
			>
				<div class="flex items-center gap-2">
					<component
						:is="isCategoryOpen ? X : Menu"
						class="w-4.5 h-4.5 sm:w-5 sm:h-5 transition-transform"
					/>
					<span class="uppercase tracking-wide text-[11px] sm:text-xs"
						>DANH MỤC SẢN PHẨM</span
					>
				</div>
				<ChevronDown
					class="w-4 h-4 transition-transform duration-200 md:hidden"
					:class="{ 'rotate-180': isCategoryOpen }"
				/>
			</button>

			<!-- Menu danh mục Desktop -->
			<nav
				class="hidden md:flex items-center gap-1 text-xs shrink-0 overflow-x-auto no-scrollbar"
			>
				<router-link
					v-for="(cat, idx) in categories"
					:key="cat.name"
					:to="cat.path"
					class="px-3 py-1.5 whitespace-nowrap transition-colors rounded-lg font-medium"
					:class="
						idx === 0
							? 'bg-brand-card-hover text-brand-cyan font-bold'
							: 'text-brand-muted hover:text-brand-text'
					"
				>
					{{ cat.name }}
				</router-link>
			</nav>
		</div>

		<!-- Collapse -->
		<transition
			enter-active-class="transition-all duration-200 ease-out"
			enter-from-class="opacity-0 -translate-y-2 max-h-0"
			enter-to-class="opacity-100 translate-y-0 max-h-[500px]"
			leave-active-class="transition-all duration-150 ease-in"
			leave-from-class="opacity-100 translate-y-0 max-h-[500px]"
			leave-to-class="opacity-0 -translate-y-2 max-h-0"
		>
			<div
				v-if="isCategoryOpen"
				class="md:hidden bg-brand-card/98 backdrop-blur-xl border-t border-brand-border shadow-2xl overflow-hidden"
			>
				<!-- Lưới danh mục 2 cột -->
				<div class="p-3 grid grid-cols-2 gap-1.5">
					<router-link
						v-for="(cat, idx) in categories"
						:key="cat.name"
						:to="cat.path"
						@click="isCategoryOpen = false"
						class="flex items-center px-3 py-2 rounded-lg text-xs transition-colors"
						:class="
							idx === 0
								? 'bg-brand-card-hover text-brand-cyan font-bold'
								: 'text-brand-text hover:bg-brand-card-hover hover:text-brand-cyan font-medium'
						"
					>
						<span>{{ cat.name }}</span>
					</router-link>
				</div>

				<div
					class="px-4 py-2.5 bg-brand-border/40 border-t border-brand-border flex items-center justify-between text-[11px] text-brand-muted"
				>
					<a
						href="tel:18006975"
						class="flex items-center gap-1.5 hover:text-brand-cyan transition-colors"
					>
						<Phone :size="13" />
						<span>1800 6975</span>
					</a>
					<router-link
						to="/"
						@click="isCategoryOpen = false"
						class="flex items-center gap-1.5 hover:text-brand-cyan transition-colors"
					>
						<Truck :size="13" />
						<span>Tra cứu đơn</span>
					</router-link>
					<a
						href="#"
						class="flex items-center gap-1.5 hover:text-brand-cyan transition-colors"
					>
						<Store :size="13" />
						<span>Showroom</span>
					</a>
				</div>
			</div>
		</transition>

		<div
			v-if="isCategoryOpen"
			@click="isCategoryOpen = false"
			class="md:hidden fixed inset-0 bg-black/60 -z-10"
		/>
	</header>
</template>

<script setup>
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import {
	Flame,
	Phone,
	Store,
	Keyboard,
	Search,
	Headphones,
	Truck,
	Heart,
	ShoppingCart,
	User,
	Menu,
	X,
	ChevronDown,
} from "@lucide/vue";

const route = useRoute();
const isCategoryOpen = ref(false);

watch(
	() => route.path,
	() => {
		isCategoryOpen.value = false;
	},
);

const categories = [
	{ name: "PC Gaming", path: "/" },
	{ name: "Laptop Gaming", path: "/" },
	{ name: "Bàn Phím Cơ", path: "/" },
	{ name: "Chuột Gaming", path: "/" },
	{ name: "Màn Hình Máy Tính", path: "/" },
	{ name: "Linh Kiện PC", path: "/" },
	{ name: "Tai Nghe & Loa", path: "/" },
	{ name: "Ghế - Bàn Gaming", path: "/" },
];
</script>
