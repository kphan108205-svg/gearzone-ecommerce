import { createRouter, createWebHistory } from "vue-router";
import { useToastStore } from "../stores/toast.js";

import ClientLayout from "../layouts/ClientLayout.vue";
import HomeView from "../views/client/HomeView.vue";
import ProductListView from "../views/client/ProductListView.vue";
import ProductDetailView from "../views/client/ProductDetailView.vue";
import CartView from "../views/client/CartView.vue";
import CheckoutView from "../views/client/CheckoutView.vue";
import OrderHistoryView from "../views/client/OrderHistoryView.vue";
import AddressView from "../views/client/AddressView.vue";
import ProfileView from "../views/client/ProfileView.vue";
import WishlistView from "../views/client/WishlistView.vue";
import ClientLoginView from "../views/client/LoginView.vue";
import ClientRegisterView from "../views/client/RegisterView.vue";
import ForgotPasswordView from "../views/client/ForgotPasswordView.vue";

import AdminLayout from "../layouts/AdminLayout.vue";
import DashboardView from "../views/admin/DashboardView.vue";
import CategoryView from "../views/admin/CategoryView.vue";
import BrandView from "../views/admin/BrandView.vue";
import SupplierView from "../views/admin/SupplierView.vue";
import ProductView from "../views/admin/ProductView.vue";
import InventoryView from "../views/admin/InventoryView.vue";
import OrderView from "../views/admin/OrderView.vue";
import CouponView from "../views/admin/CouponView.vue";
import CustomerView from "../views/admin/CustomerView.vue";
import StaffView from "../views/admin/StaffView.vue";
import ChatView from "../views/admin/ChatView.vue";
import ReviewView from "../views/admin/ReviewView.vue";
import AdminLoginView from "../views/admin/LoginView.vue";

const routes = [
	{
		path: "/",
		component: ClientLayout,
		children: [
			{
				path: "",
				name: "home",
				component: HomeView,
			},
			{
				path: "products",
				name: "products",
				component: ProductListView,
			},
			{
				path: "products/:slug",
				name: "product-detail",
				component: ProductDetailView,
			},
			{
				path: "cart",
				name: "cart",
				component: CartView,
			},
			{
				path: "checkout",
				name: "checkout",
				component: CheckoutView,
				meta: { requiresCustomer: true },
			},
			{
				path: "orders",
				name: "orders",
				component: OrderHistoryView,
				meta: { requiresCustomer: true },
			},
			{
				path: "profile",
				name: "profile",
				component: ProfileView,
				meta: { requiresCustomer: true },
			},
			{
				path: "profile/addresses",
				name: "profile-addresses",
				component: AddressView,
				meta: { requiresCustomer: true },
			},
			{
				path: "addresses",
				redirect: "/profile/addresses",
			},
			{
				path: "wishlist",
				name: "wishlist",
				component: WishlistView,
				meta: { requiresCustomer: true },
			},
		],
	},
	{
		path: "/login",
		name: "login",
		component: ClientLoginView,
		meta: { guestOnly: true },
	},
	{
		path: "/register",
		name: "register",
		component: ClientRegisterView,
		meta: { guestOnly: true },
	},
	{
		path: "/forgot-password",
		name: "forgot-password",
		component: ForgotPasswordView,
		meta: { guestOnly: true },
	},
	{
		path: "/admin/login",
		name: "admin-login",
		component: AdminLoginView,
		meta: { adminGuestOnly: true },
	},
	{
		path: "/admin",
		component: AdminLayout,
		meta: { requiresStaff: true },
		children: [
			{
				path: "",
				name: "admin-dashboard",
				component: DashboardView,
			},
			{
				path: "categories",
				name: "admin-categories",
				component: CategoryView,
			},
			{
				path: "brands",
				name: "admin-brands",
				component: BrandView,
			},
			{
				path: "suppliers",
				name: "admin-suppliers",
				component: SupplierView,
			},
			{
				path: "products",
				name: "admin-products",
				component: ProductView,
			},
			{
				path: "inventory",
				name: "admin-inventory",
				component: InventoryView,
			},
			{
				path: "orders",
				name: "admin-orders",
				component: OrderView,
			},
			{
				path: "reviews",
				name: "admin-reviews",
				component: ReviewView,
			},
			{
				path: "coupons",
				name: "admin-coupons",
				component: CouponView,
			},
			{
				path: "customers",
				name: "admin-customers",
				component: CustomerView,
			},
			{
				path: "staffs",
				name: "admin-staffs",
				component: StaffView,
				meta: { roles: ["admin", "super_admin"] },
			},
			{
				path: "chat",
				name: "admin-chat",
				component: ChatView,
			},
		],
	},
];

const router = createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	routes,
	scrollBehavior() {
		return { top: 0 };
	},
});

router.beforeEach((to, from, next) => {
	let toast = null;
	try {
		toast = useToastStore();
	} catch {
		toast = null;
	}

	const adminToken =
		localStorage.getItem("gz_admin_token") || localStorage.getItem("gz_token");
	let staffData = null;
	try {
		staffData = JSON.parse(localStorage.getItem("gz_staff") || "null");
	} catch {
		staffData = null;
	}
	const isStaffAuth =
		!!adminToken &&
		!!staffData?.id &&
		["staff", "admin", "super_admin"].includes(staffData?.role_name);

	const clientToken =
		localStorage.getItem("gz_client_token") || localStorage.getItem("gz_token");
	let userData = null;
	try {
		userData = JSON.parse(localStorage.getItem("gz_user") || "null");
	} catch {
		userData = null;
	}
	const isCustomerAuth = !!clientToken && !!userData?.id;

	//* Nhóm Route Admin
	if (to.matched.some((record) => record.meta.requiresStaff)) {
		if (!isStaffAuth) {
			return next({ path: "/" });
		}

		const requiredRoles = to.meta.roles;
		if (requiredRoles && !requiredRoles.includes(staffData.role_name)) {
			return next({ path: "/admin" });
		}

		return next();
	}

	//* Trang đăng nhập Quản Trị
	if (to.matched.some((record) => record.meta.adminGuestOnly)) {
		if (isStaffAuth) {
			return next({ path: "/admin" });
		}
		return next();
	}

	//*  Nhóm Route Khách Hàng yêu cầu đăng nhập
	if (to.matched.some((record) => record.meta.requiresCustomer)) {
		if (!isCustomerAuth) {
			toast?.warning("Vui lòng đăng nhập để tiếp tục!");
			return next({
				path: "/login",
				query: { redirect: to.fullPath },
			});
		}
		return next();
	}

	//* Trang đăng nhập / đăng ký Khách hàng
	if (to.matched.some((record) => record.meta.guestOnly)) {
		if (isCustomerAuth) {
			return next({ path: "/" });
		}
		return next();
	}

	return next();
});

export default router;
