import { createRouter, createWebHistory } from "vue-router";
import ClientLayout from "../layouts/ClientLayout.vue";
import HomeView from "../views/client/HomeView.vue";
import ProductListView from "../views/client/ProductListView.vue";
import ProductDetailView from "../views/client/ProductDetailView.vue";
import CartView from "../views/client/CartView.vue";
import CheckoutView from "../views/client/CheckoutView.vue";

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
