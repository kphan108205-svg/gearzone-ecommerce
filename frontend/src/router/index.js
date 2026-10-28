import { createRouter, createWebHistory } from "vue-router";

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
			},
			{
				path: "orders",
				name: "orders",
				component: OrderHistoryView,
			},
			{
				path: "profile",
				name: "profile",
				component: ProfileView,
			},
			{
				path: "profile/addresses",
				name: "profile-addresses",
				component: AddressView,
			},
			{
				path: "addresses",
				redirect: "/profile/addresses",
			},
			{
				path: "wishlist",
				name: "wishlist",
				component: WishlistView,
			},
		],
	},
	{
		path: "/login",
		name: "login",
		component: ClientLoginView,
	},
	{
		path: "/register",
		name: "register",
		component: ClientRegisterView,
	},
	{
		path: "/forgot-password",
		name: "forgot-password",
		component: ForgotPasswordView,
	},
	{
		path: "/admin/login",
		name: "admin-login",
		component: AdminLoginView,
	},
	{
		path: "/admin",
		component: AdminLayout,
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

export default router;
