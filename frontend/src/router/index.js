import { createRouter, createWebHistory } from "vue-router";
import ClientLayout from "../layouts/ClientLayout.vue";
import HomeView from "../views/client/HomeView.vue";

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
