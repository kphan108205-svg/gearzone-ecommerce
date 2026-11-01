<script setup>
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useNotificationStore } from "../stores/notification.js";
import ToastContainer from "../components/common/ToastContainer.vue";
import NotificationBell from "../components/common/NotificationBell.vue";
import {
	LayoutDashboard,
	FolderTree,
	Boxes,
	Cpu,
	Truck,
	ClipboardList,
	ShoppingBag,
	Star,
	Ticket,
	Users,
	UserCog,
	ChevronRight,
	ChevronLeft,
	ExternalLink,
	User,
	MessageSquareText,
	LogOut,
} from "@lucide/vue";

const route = useRoute();
const router = useRouter();

const currentStaff = ref(JSON.parse(localStorage.getItem("gz_staff") || "{}"));
const isSidebarCollapsed = ref(false);

const allMenuItems = [
	{ label: "Tổng quan", path: "/admin", icon: LayoutDashboard },
	{ label: "Danh mục sản phẩm", path: "/admin/categories", icon: FolderTree },
	{ label: "Thương hiệu", path: "/admin/brands", icon: Boxes },
	{ label: "Sản phẩm", path: "/admin/products", icon: Cpu },
	{ label: "Nhà cung cấp", path: "/admin/suppliers", icon: Truck },
	{
		label: "Nhập kho sản phẩm",
		path: "/admin/inventory",
		icon: ClipboardList,
	},
	{ label: "Quản lý Đơn hàng", path: "/admin/orders", icon: ShoppingBag },
	{ label: "Đánh giá của khách", path: "/admin/reviews", icon: Star },
	{
		label: "Hỗ trợ trực tuyến",
		path: "/admin/chat",
		icon: MessageSquareText,
	},
	{ label: "Mã giảm giá", path: "/admin/coupons", icon: Ticket },
	{ label: "Khách hàng", path: "/admin/customers", icon: Users },
	{
		label: "Nhân viên & Phân quyền",
		path: "/admin/staffs",
		icon: UserCog,
		adminOnly: true,
	},
];

const menuItems = computed(() => {
	const role = currentStaff.value?.role_name;
	return allMenuItems.filter(
		(item) => !item.adminOnly || role === "admin" || role === "super_admin",
	);
});

const currentRouteTitle = computed(() => {
	const current = allMenuItems.find((item) => item.path === route.path);
	return current ? current.label : "Bảng điều khiển";
});

const notificationStore = useNotificationStore();

const handleLogout = () => {
	notificationStore.resetAdmin();
	localStorage.removeItem("gz_admin_token");
	localStorage.removeItem("gz_token");
	localStorage.removeItem("gz_staff");
	router.push("/admin/login");
};

onMounted(() => {
	const staff = JSON.parse(localStorage.getItem("gz_staff") || "null");
	const token =
		localStorage.getItem("gz_admin_token") || localStorage.getItem("gz_token");
	if (
		!staff ||
		!token ||
		!["staff", "admin", "super_admin"].includes(staff.role_name)
	) {
		localStorage.removeItem("gz_admin_token");
		localStorage.removeItem("gz_staff");
		router.replace("/");
	}
});
</script>

<template>
	<div class="min-h-screen bg-[#070a11] text-brand-text flex font-sans">
		<!-- Sidebar -->
		<aside
			class="fixed inset-y-0 left-0 z-40 bg-brand-card border-r border-brand-border flex flex-col transition-all duration-300"
			:class="isSidebarCollapsed ? 'w-20' : 'w-64'"
		>
			<button
				type="button"
				@click="isSidebarCollapsed = !isSidebarCollapsed"
				class="absolute -right-3 top-5 w-6 h-6 rounded-full bg-brand-card border border-brand-border hover:border-brand-red text-brand-muted hover:text-white flex items-center justify-center shadow-lg transition-all cursor-pointer z-50"
				:title="isSidebarCollapsed ? 'Mở rộng' : 'Thu gọn'"
			>
				<ChevronRight
					v-if="isSidebarCollapsed"
					:size="14"
					class="text-brand-cyan"
				/>
				<ChevronLeft v-else :size="14" />
			</button>
			<div
				class="h-16 flex items-center border-b border-brand-border/80 shrink-0"
				:class="isSidebarCollapsed ? 'justify-center px-2' : 'px-5'"
			>
				<router-link
					to="/admin"
					class="flex items-center gap-3 overflow-hidden"
				>
					<div
						class="w-10 h-10 rounded-xl bg-linear-to-br from-brand-red to-orange-600 flex items-center justify-center font-black font-display text-white text-base tracking-tighter shrink-0 shadow-md"
					>
						GZ
					</div>
					<div
						v-if="!isSidebarCollapsed"
						class="font-display font-black text-sm tracking-wider text-brand-text uppercase truncate"
					>
						GEAR<span class="text-brand-red">ZONE</span>
					</div>
				</router-link>
			</div>

			<nav class="flex-1 overflow-y-auto p-3 space-y-1.5 no-scrollbar text-xs">
				<router-link
					v-for="item in menuItems"
					:key="item.path"
					:to="item.path"
					class="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all group"
					:class="[
						$route.path === item.path
							? 'bg-brand-red text-white shadow-md font-bold'
							: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40',
						isSidebarCollapsed ? 'justify-center px-0' : 'px-3',
					]"
					:title="isSidebarCollapsed ? item.label : ''"
				>
					<component :is="item.icon" :size="18" class="shrink-0" />
					<span v-if="!isSidebarCollapsed" class="truncate">
						{{ item.label }}
					</span>
				</router-link>
			</nav>

			<div class="p-3 border-t border-brand-border/80 shrink-0 space-y-2">
				<router-link
					to="/"
					target="_blank"
					class="flex items-center gap-3 py-2 rounded-xl bg-brand-border/30 hover:bg-brand-border/60 text-brand-cyan text-xs font-semibold transition-colors"
					:class="isSidebarCollapsed ? 'justify-center px-0' : 'px-3'"
					:title="isSidebarCollapsed ? 'Xem website bán hàng' : ''"
				>
					<ExternalLink :size="16" class="shrink-0" />
					<span v-if="!isSidebarCollapsed" class="truncate">
						Xem Website Bán Hàng
					</span>
				</router-link>
			</div>
		</aside>

		<!-- Main Content -->
		<div
			class="flex-1 flex flex-col min-w-0 transition-all duration-300"
			:class="isSidebarCollapsed ? 'ml-20' : 'ml-64'"
		>
			<header
				class="h-16 bg-brand-card/90 backdrop-blur-md border-b border-brand-border/80 px-6 flex items-center justify-between sticky top-0 z-30"
			>
				<div class="flex items-center gap-2 text-xs text-brand-muted">
					<span
						class="font-bold text-brand-text uppercase font-display text-sm"
					>
						Hệ thống Quản trị
					</span>
					<span>/</span>
					<span class="text-brand-cyan font-bold">
						{{ currentRouteTitle }}
					</span>
				</div>

				<div class="flex items-center gap-3">
					<NotificationBell target="admin" variant="admin" />

					<div class="flex items-center gap-2.5 text-xs">
						<div
							class="w-8 h-8 rounded-xl bg-brand-border/60 flex items-center justify-center text-brand-cyan font-bold"
						>
							<User :size="16" />
						</div>
						<div class="text-left hidden sm:block">
							<div class="font-bold text-brand-text leading-tight">
								{{ currentStaff.full_name || "Nhân viên" }}
							</div>
							<span
								class="text-[10px] uppercase font-mono font-bold tracking-wider"
								:class="
									currentStaff.role_name === 'super_admin'
										? 'text-amber-400'
										: currentStaff.role_name === 'admin'
											? 'text-purple-400'
											: 'text-brand-cyan'
								"
							>
								{{
									currentStaff.role_name === "super_admin"
										? "Super Admin"
										: currentStaff.role_name === "admin"
											? "Quản trị viên"
											: "Nhân viên"
								}}
							</span>
						</div>
					</div>

					<button
						type="button"
						@click="handleLogout"
						class="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
						title="Đăng xuất"
					>
						<LogOut :size="16" />
					</button>
				</div>
			</header>

			<main class="flex-1 p-6 overflow-y-auto">
				<router-view />
			</main>
		</div>

		<!-- Global Toast Notifications -->
		<ToastContainer />
	</div>
</template>
