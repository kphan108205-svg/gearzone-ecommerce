<script setup>
import { ref, watch, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.js";
import { useToastStore } from "../../stores/toast.js";
import { useCartStore } from "../../stores/cart.js";
import { useWishlistStore } from "../../stores/wishlist.js";
import api from "../../services/api.js";
import NotificationBell from "./NotificationBell.vue";
import {
	Flame,
	Phone,
	Store,
	Keyboard,
	Search,
	Headphones,
	Heart,
	ShoppingCart,
	User,
	Menu,
	X,
	ChevronDown,
	ChevronRight,
	Lock,
	LogIn,
	UserPlus,
	Package,
	UserCheck,
	MapPin,
	LogOut,
} from "@lucide/vue";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toast = useToastStore();
const cartStore = useCartStore();
const wishlistStore = useWishlistStore();

const isCategoryOpen = ref(false);
const isUserMenuOpen = ref(false);
const userMenuRef = ref(null);
const searchKeyword = ref("");

const categories = ref([]);
const isCategoriesLoading = ref(false);

const getUserInitials = (name) => {
	if (!name) return "GZ";
	const parts = name.trim().split(" ");
	if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
	return parts[0][0] + parts[parts.length - 1][0].toUpperCase();
};

const handleClickOutside = (e) => {
	if (userMenuRef.value && !userMenuRef.value.contains(e.target)) {
		isUserMenuOpen.value = false;
	}
};

const handleSearch = () => {
	const q = searchKeyword.value.trim();
	if (q) {
		router.push({ path: "/products", query: { search: q } });
	} else {
		router.push("/products");
	}
};

const handleLogout = () => {
	authStore.logout();
	isUserMenuOpen.value = false;
	toast.info("Bạn đã đăng xuất tài khoản!");
	router.push("/");
};

const fetchCategories = async () => {
	isCategoriesLoading.value = true;
	try {
		const res = await api.get("/categories");
		const list = res.data?.categories || [];
		categories.value = list.filter((c) => c.status === 1);
	} catch (error) {
		console.error("Không thể tải danh mục sản phẩm ở navbar:", error);
	} finally {
		isCategoriesLoading.value = false;
	}
};

watch(
	() => route.path,
	() => {
		isCategoryOpen.value = false;
		isUserMenuOpen.value = false;
	},
);

watch(
	() => route.query.search,
	(newSearch) => {
		if (newSearch !== undefined) {
			searchKeyword.value = newSearch || "";
		}
	},
	{ immediate: true },
);

onMounted(() => {
	document.addEventListener("click", handleClickOutside);
	fetchCategories();
	wishlistStore.fetchWishlist();
});

onUnmounted(() => {
	document.removeEventListener("click", handleClickOutside);
});
</script>

<template>
	<header
		class="fixed top-0 left-0 w-full z-50 bg-brand-bg/95 backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.5)] border-b border-brand-border"
	>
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

		<div
			class="h-16 sm:h-20 px-3 sm:px-8 flex items-center justify-between gap-3 sm:gap-5 w-full"
		>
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

			<div class="flex-1 max-w-2xl">
				<div class="relative flex items-center">
					<div
						class="absolute left-3 sm:left-3.5 flex items-center pointer-events-none text-brand-muted/60"
					>
						<Keyboard class="w-4.5 h-4.5 sm:w-5 sm:h-5" />
					</div>
					<input
						v-model="searchKeyword"
						@keydown.enter="handleSearch"
						class="w-full bg-brand-card pl-9 sm:pl-11 pr-11 sm:pr-14 py-2 sm:py-2.5 rounded-lg text-brand-text text-xs sm:text-sm placeholder:text-brand-muted/50 focus:outline-none focus:bg-brand-card-hover border border-brand-border focus:border-brand-red/60 transition-all"
						placeholder="Tìm bàn phím cơ, chuột gaming, laptop..."
						type="text"
					/>
					<button
						@click="handleSearch"
						class="absolute right-1 top-1 bottom-1 px-3 sm:px-4 bg-brand-red hover:bg-brand-red-dark text-white rounded-lg flex items-center justify-center transition-colors cursor-pointer"
						type="button"
						title="Tìm kiếm"
					>
						<Search class="w-4.5 h-4.5 sm:w-5 sm:h-5" />
					</button>
				</div>
			</div>

			<div class="flex items-center gap-3 sm:gap-6 shrink-0">
				<div class="hidden xl:flex items-center gap-2.5">
					<div
						class="w-9 h-9 rounded-lg bg-brand-border flex items-center justify-center text-brand-cyan"
					>
						<Headphones :size="20" />
					</div>
					<div class="flex flex-col">
						<span class="text-[11px] text-brand-muted leading-tight">
							Tư vấn mua hàng
						</span>
						<span
							class="text-sm font-bold text-brand-text leading-tight font-display"
						>
							1800 6975
						</span>
					</div>
				</div>

				<router-link
					to="/wishlist"
					class="hidden sm:flex relative flex-col items-center gap-0.5 text-brand-muted hover:text-brand-text transition-colors p-1"
					title="Sản phẩm yêu thích"
				>
					<div class="relative flex items-center justify-center">
						<Heart :size="22" />
						<span
							v-if="wishlistStore.count > 0"
							class="absolute -top-1.5 -right-2 bg-pink-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold"
						>
							{{ wishlistStore.count > 99 ? "99+" : wishlistStore.count }}
						</span>
					</div>
					<span class="text-[10px] sm:text-[11px] hidden sm:inline">
						Yêu thích
					</span>
				</router-link>

				<router-link
					to="/cart"
					class="relative flex flex-col items-center gap-0.5 text-brand-muted hover:text-brand-text transition-colors p-1"
					title="Giỏ hàng"
				>
					<div class="relative flex items-center justify-center">
						<ShoppingCart :size="22" />
						<span
							v-if="cartStore.totalItemsCount > 0"
							class="absolute -top-1.5 -right-2 bg-brand-red text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold"
						>
							{{
								cartStore.totalItemsCount > 99
									? "99+"
									: cartStore.totalItemsCount
							}}
						</span>
					</div>
					<span class="text-[10px] sm:text-[11px] hidden sm:inline">
						Giỏ hàng
					</span>
				</router-link>

				<NotificationBell target="user" variant="client" />

				<div class="relative" ref="userMenuRef">
					<button
						v-if="!authStore.isAuthenticated"
						type="button"
						@click="isUserMenuOpen = !isUserMenuOpen"
						class="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-text transition-all cursor-pointer"
					>
						<div
							class="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-brand-border/60 flex items-center justify-center text-brand-muted"
						>
							<User :size="16" />
						</div>
						<div class="hidden sm:block text-left text-xs">
							<div class="text-[10px] text-brand-muted leading-none">
								Tài khoản
							</div>
							<div
								class="font-bold text-brand-text leading-tight mt-0.5 flex items-center gap-1"
							>
								<span>Đăng nhập</span>
								<ChevronDown :size="12" class="text-brand-muted" />
							</div>
						</div>
					</button>

					<button
						v-else
						type="button"
						@click="isUserMenuOpen = !isUserMenuOpen"
						class="flex items-center gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border transition-all cursor-pointer"
					>
						<div class="relative">
							<div
								class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-linear-to-br from-brand-red to-purple-600 flex items-center justify-center font-bold text-white text-xs uppercase shadow-sm"
							>
								{{ getUserInitials(authStore.user?.name) }}
							</div>
							<div
								class="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-brand-card"
							></div>
						</div>
						<div class="hidden sm:block text-left">
							<div class="flex items-center gap-1">
								<span
									class="text-xs font-bold text-brand-text max-w-26.25 truncate"
								>
									{{ authStore.user?.name || "Tài khoản" }}
								</span>
								<ChevronDown :size="12" class="text-brand-muted" />
							</div>
						</div>
					</button>

					<transition
						enter-active-class="transition-all duration-150 ease-out"
						enter-from-class="opacity-0 -translate-y-2 scale-95"
						enter-to-class="opacity-100 translate-y-0 scale-100"
						leave-active-class="transition-all duration-100 ease-in"
						leave-from-class="opacity-100 translate-y-0 scale-100"
						leave-to-class="opacity-0 -translate-y-2 scale-95"
					>
						<div
							v-if="isUserMenuOpen"
							class="absolute right-0 mt-2.5 w-68 sm:w-72 rounded-2xl bg-brand-card border border-brand-border shadow-2xl p-2 z-50 text-xs"
						>
							<div v-if="!authStore.isAuthenticated" class="space-y-3 p-2">
								<div class="text-center py-2 space-y-1">
									<div
										class="w-11 h-11 mx-auto rounded-2xl bg-brand-border/60 flex items-center justify-center text-brand-cyan mb-2"
									>
										<Lock :size="20" />
									</div>
									<h4 class="font-bold text-sm text-brand-text">
										Yêu cầu đăng nhập
									</h4>
									<p class="text-[11px] text-brand-muted leading-relaxed">
										Đăng nhập để xem giỏ hàng, đặt hàng và theo dõi đơn mua tại
										GearZone.
									</p>
								</div>
								<div class="space-y-2 pt-1">
									<router-link
										to="/login"
										@click="isUserMenuOpen = false"
										class="w-full py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
									>
										<LogIn :size="15" />
										<span>Đăng nhập</span>
									</router-link>
									<router-link
										to="/register"
										@click="isUserMenuOpen = false"
										class="w-full py-2.5 rounded-xl bg-brand-border/60 hover:bg-brand-border text-brand-text font-bold text-xs uppercase tracking-wider transition-all border border-brand-border flex items-center justify-center gap-2 cursor-pointer"
									>
										<UserPlus :size="15" />
										<span>Tạo tài khoản mới</span>
									</router-link>
								</div>
							</div>

							<div v-else class="space-y-1">
								<div
									class="p-3 rounded-xl bg-linear-to-r from-brand-border/80 to-brand-border/30 border border-brand-border/60 mb-1.5"
								>
									<div class="flex items-center gap-3">
										<div
											class="w-9 h-9 rounded-xl bg-linear-to-br from-brand-red to-purple-600 flex items-center justify-center font-black font-display text-white text-xs uppercase shadow"
										>
											{{ getUserInitials(authStore.user?.name) }}
										</div>
										<div class="flex-1 overflow-hidden">
											<h4 class="font-bold text-brand-text truncate text-xs">
												{{ authStore.user?.name }}
											</h4>
											<p class="text-[11px] text-brand-muted truncate mt-0.5">
												{{ authStore.user?.email }}
											</p>
										</div>
									</div>
								</div>

								<router-link
									to="/orders"
									@click="isUserMenuOpen = false"
									class="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-brand-border/60 text-brand-text transition-colors group"
								>
									<div class="flex items-center gap-2.5">
										<div
											class="w-7 h-7 rounded-lg bg-brand-red/10 text-brand-red flex items-center justify-center group-hover:bg-brand-red/20 transition-colors"
										>
											<Package :size="15" />
										</div>
										<span class="font-bold">Đơn mua của tôi</span>
									</div>
									<span
										class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-red/15 text-brand-red border border-brand-red/30"
									>
										Xem đơn
									</span>
								</router-link>

								<router-link
									to="/profile"
									@click="isUserMenuOpen = false"
									class="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-brand-border/60 text-brand-text transition-colors group"
								>
									<div class="flex items-center gap-2.5">
										<div
											class="w-7 h-7 rounded-lg bg-brand-cyan/10 text-brand-cyan flex items-center justify-center group-hover:bg-brand-cyan/20 transition-colors"
										>
											<UserCheck :size="15" />
										</div>
										<span class="font-medium">Thông tin tài khoản</span>
									</div>
									<ChevronRight
										:size="14"
										class="text-brand-muted group-hover:text-brand-cyan transition-colors"
									/>
								</router-link>

								<router-link
									to="/wishlist"
									@click="isUserMenuOpen = false"
									class="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-brand-border/60 text-brand-text transition-colors group"
								>
									<div class="flex items-center gap-2.5">
										<div
											class="w-7 h-7 rounded-lg bg-pink-500/10 text-pink-400 flex items-center justify-center group-hover:bg-pink-500/20 transition-colors"
										>
											<Heart :size="15" />
										</div>
										<span class="font-medium">Sản phẩm yêu thích</span>
									</div>
									<span
										v-if="wishlistStore.count > 0"
										class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-400 border border-pink-500/30"
									>
										{{ wishlistStore.count }}
									</span>
									<ChevronRight
										v-else
										:size="14"
										class="text-brand-muted group-hover:text-pink-400 transition-colors"
									/>
								</router-link>

								<router-link
									to="/profile/addresses"
									@click="isUserMenuOpen = false"
									class="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-brand-border/60 text-brand-text transition-colors group"
								>
									<div class="flex items-center gap-2.5">
										<div
											class="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors"
										>
											<MapPin :size="15" />
										</div>
										<span class="font-medium">Sổ địa chỉ nhận hàng</span>
									</div>
									<ChevronRight
										:size="14"
										class="text-brand-muted group-hover:text-amber-400 transition-colors"
									/>
								</router-link>

								<div class="my-1 border-t border-brand-border/80"></div>
								<button
									type="button"
									@click="handleLogout"
									class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-brand-red/15 text-brand-red transition-colors cursor-pointer group text-left"
								>
									<div
										class="w-7 h-7 rounded-lg bg-brand-red/10 flex items-center justify-center text-brand-red group-hover:bg-brand-red/20 transition-colors"
									>
										<LogOut :size="15" />
									</div>
									<span class="font-bold">Đăng xuất</span>
								</button>
							</div>
						</div>
					</transition>
				</div>
			</div>
		</div>

		<div class="bg-brand-card px-3 sm:px-8 py-2 border-t border-brand-border">
			<button
				@click="isCategoryOpen = !isCategoryOpen"
				class="w-full md:hidden flex items-center justify-between gap-2 bg-brand-red px-3 sm:px-4 py-2 rounded-lg text-white font-bold text-xs cursor-pointer hover:bg-brand-red-dark transition-colors"
				type="button"
				:aria-expanded="isCategoryOpen"
			>
				<div class="flex items-center gap-2">
					<component
						:is="isCategoryOpen ? X : Menu"
						class="w-4.5 h-4.5 transition-transform"
					/>
					<span class="uppercase tracking-wide text-[11px] font-bold">
						DANH MỤC SẢN PHẨM
					</span>
				</div>
				<ChevronDown
					class="w-4 h-4 transition-transform duration-200"
					:class="{ 'rotate-180': isCategoryOpen }"
				/>
			</button>

			<nav
				class="hidden md:flex items-center justify-center gap-1.5 lg:gap-2.5 text-xs overflow-x-auto no-scrollbar py-0.5 w-full"
			>
				<router-link
					v-for="cat in categories"
					:key="cat.id"
					:to="`/products?category=${cat.slug}`"
					class="px-3.5 py-1.5 whitespace-nowrap transition-all rounded-lg font-medium text-xs tracking-wide"
					:class="
						route.query.category === cat.slug
							? 'bg-brand-card-hover text-brand-cyan font-bold border border-brand-cyan/30 shadow-xs'
							: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
					"
				>
					{{ cat.name }}
				</router-link>
			</nav>
		</div>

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
				<div class="p-3 grid grid-cols-2 gap-1.5 max-h-80 overflow-y-auto">
					<router-link
						to="/products"
						@click="isCategoryOpen = false"
						class="flex items-center px-3 py-2 rounded-lg text-xs transition-colors"
						:class="
							route.path === '/products' && !route.query.category
								? 'bg-brand-card-hover text-brand-cyan font-bold'
								: 'text-brand-text hover:bg-brand-card-hover hover:text-brand-cyan font-medium'
						"
					>
						<span>Tất cả sản phẩm</span>
					</router-link>

					<router-link
						v-for="cat in categories"
						:key="cat.id"
						:to="`/products?category=${cat.slug}`"
						@click="isCategoryOpen = false"
						class="flex items-center px-3 py-2 rounded-lg text-xs transition-colors"
						:class="
							route.query.category === cat.slug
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
