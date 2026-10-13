<template>
	<div class="w-full space-y-6">
		<div class="space-y-3">
			<div class="flex items-center gap-2 text-xs text-brand-muted/70">
				<router-link to="/" class="hover:text-brand-cyan transition-colors">
					Trang chủ
				</router-link>
				<span>/</span>
				<span>Danh mục</span>
				<span>/</span>
				<span class="text-brand-text font-medium">PC Gaming &amp; Đồ Họa</span>
			</div>

			<div
				class="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1"
			>
				<div class="flex items-center gap-3">
					<div class="w-1.5 h-8 bg-brand-red rounded-full shrink-0"></div>
					<h1
						class="text-2xl sm:text-3xl font-black font-display text-brand-text uppercase tracking-wider flex items-center gap-3"
					>
						PC GAMING &amp; ĐỒ HỌA
						<span
							class="text-xs font-bold font-sans px-2.5 py-0.5 rounded-full bg-brand-border text-brand-cyan border border-brand-border"
						>
							524 sản phẩm
						</span>
					</h1>
				</div>

				<div
					class="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar"
				>
					<button
						class="px-3 py-1.5 rounded-lg bg-brand-red text-white font-bold whitespace-nowrap shadow-sm"
					>
						Tất cả
					</button>
					<button
						class="px-3 py-1.5 rounded-lg bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text whitespace-nowrap transition-colors"
					>
						RTX 4090 D
					</button>
					<button
						class="px-3 py-1.5 rounded-lg bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text whitespace-nowrap transition-colors"
					>
						Core i9 14th Gen
					</button>
					<button
						class="px-3 py-1.5 rounded-lg bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text whitespace-nowrap transition-colors"
					>
						Dưới 25 triệu
					</button>
				</div>
			</div>
		</div>

		<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
			<aside
				class="hidden lg:block lg:col-span-3 space-y-5 bg-brand-card border border-brand-border rounded-2xl p-5 shadow-lg"
			>
				<div
					class="flex items-center justify-between pb-3 border-b border-brand-border/60"
				>
					<div class="flex items-center gap-2">
						<SlidersHorizontal :size="16" class="text-brand-cyan" />
						<span
							class="font-bold text-sm text-brand-text uppercase font-display tracking-wider"
						>
							BỘ LỌC TÌM KIẾM
						</span>
					</div>
					<button
						@click="resetFilters"
						class="text-[11px] text-brand-red hover:underline font-semibold cursor-pointer"
					>
						Xóa tất cả
					</button>
				</div>

				<div class="space-y-3">
					<h4
						class="text-xs font-bold text-brand-text uppercase tracking-wider"
					>
						KHOẢNG GIÁ
					</h4>
					<div class="grid grid-cols-2 gap-2 text-xs">
						<button
							v-for="range in priceRanges"
							:key="range.id"
							@click="selectedPrice = range.id"
							class="p-2 rounded-lg border text-center font-medium transition-colors cursor-pointer"
							:class="
								selectedPrice === range.id
									? 'bg-brand-card-hover border-brand-red text-brand-red font-bold'
									: 'bg-brand-border/40 hover:bg-brand-card-hover border-brand-border text-brand-muted hover:text-brand-text'
							"
						>
							{{ range.label }}
						</button>
					</div>
				</div>

				<div class="space-y-3 pt-3 border-t border-brand-border/60">
					<h4
						class="text-xs font-bold text-brand-text uppercase tracking-wider"
					>
						THƯƠNG HIỆU
					</h4>
					<div class="space-y-2 text-xs">
						<label
							v-for="b in brands"
							:key="b.id"
							@click.prevent="toggleBrand(b.id)"
							class="flex items-center justify-between cursor-pointer hover:text-brand-cyan transition-colors"
							:class="
								selectedBrands.includes(b.id)
									? 'text-brand-text font-semibold'
									: 'text-brand-muted'
							"
						>
							<span class="flex items-center gap-2">
								<span
									class="w-4 h-4 rounded border flex items-center justify-center transition-colors"
									:class="
										selectedBrands.includes(b.id)
											? 'bg-brand-red border-brand-red text-white'
											: 'border-brand-border bg-brand-card'
									"
								>
									<Check v-if="selectedBrands.includes(b.id)" :size="12" />
								</span>
								<span>{{ b.name }}</span>
							</span>
							<span class="text-brand-muted/50 text-[11px]">{{ b.count }}</span>
						</label>
					</div>
				</div>

				<div
					v-for="group in dynamicFilters"
					:key="group.key"
					class="space-y-3 pt-3 border-t border-brand-border/60"
				>
					<h4
						class="text-xs font-bold text-brand-text uppercase tracking-normal"
					>
						{{ group.title }}
					</h4>
					<div class="grid grid-cols-2 gap-1.5 text-xs">
						<button
							v-for="opt in group.options"
							:key="opt"
							type="button"
							@click="toggleSpec(group.key, opt)"
							class="px-2 py-1.5 rounded border text-center font-medium transition-colors cursor-pointer"
							:class="
								isSpecSelected(group.key, opt)
									? 'bg-brand-card-hover border-brand-red text-brand-red font-bold'
									: 'bg-brand-border/60 hover:bg-brand-card-hover border-brand-border text-brand-muted hover:text-brand-text'
							"
						>
							{{ opt }}
						</button>
					</div>
				</div>
			</aside>

			<main class="lg:col-span-9 space-y-6">
				<div
					class="bg-brand-card border border-brand-border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md"
				>
					<div
						class="w-full flex items-center justify-between gap-2 text-xs flex-wrap"
					>
						<button
							@click="isMobileFilterOpen = true"
							class="lg:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-red text-white font-bold text-xs"
						>
							<Filter :size="14" />
							<span>Bộ lọc</span>
						</button>

						<div class="flex items-center justify-center gap-3">
							<span
								class="text-brand-muted/70 font-semibold uppercase hidden sm:inline"
							>
								SẮP XẾP THEO:
							</span>
							<div class="flex items-center gap-1.5 flex-wrap">
								<button
									v-for="opt in sortOptions"
									:key="opt.id"
									@click="sortBy = opt.id"
									class="px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
									:class="
										sortBy === opt.id
											? 'bg-brand-red text-white font-bold shadow-sm'
											: 'bg-brand-border/40 hover:bg-brand-card-hover text-brand-muted hover:text-brand-text'
									"
								>
									{{ opt.label }}
								</button>
							</div>
						</div>
					</div>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
					<div
						v-for="item in products"
						:key="item.id"
						class="bg-brand-card hover:bg-brand-card-hover border border-brand-border hover:border-brand-border/80 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-lg group"
					>
						<div
							class="relative aspect-4/3 w-full bg-brand-border/40 overflow-hidden flex items-center justify-center shrink-0"
						>
							<img
								:src="item.image"
								:alt="item.name"
								class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
							/>
							<div
								class="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start"
							>
								<span
									class="px-2 py-0.5 rounded-md text-[11px] font-black bg-brand-red text-white shadow-md"
								>
									{{ item.discount }}
								</span>
								<span
									v-if="item.tag"
									class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shadow-sm"
									:class="
										item.tag === 'FLAGSHIP'
											? 'bg-brand-red/20 text-brand-red border border-brand-red/30'
											: 'bg-brand-amber/20 text-brand-amber border border-brand-amber/30'
									"
								>
									{{ item.tag }}
								</span>
							</div>
							<button
								class="w-8 h-8 rounded-full bg-black/50 hover:bg-brand-red text-white/80 hover:text-white flex items-center justify-center transition-colors absolute top-2.5 right-2.5 cursor-pointer"
							>
								<Heart :size="15" />
							</button>
						</div>

						<div class="p-4 flex flex-col justify-between flex-1">
							<div>
								<div
									class="flex items-center gap-1.5 text-xs text-brand-muted mb-1.5"
								>
									<Star :size="13" class="text-brand-amber fill-brand-amber" />
									<span class="font-bold text-brand-text">
										{{ item.rating }}
									</span>
									<span class="text-brand-muted/60">
										({{ item.reviews }}) đánh giá
									</span>
								</div>

								<h3
									class="font-bold text-sm text-brand-text group-hover:text-brand-cyan transition-colors line-clamp-2 min-h-10 leading-snug"
								>
									{{ item.name }}
								</h3>

								<p class="text-[11px] text-brand-cyan mt-1.5 line-clamp-1">
									{{ item.specs }}
								</p>
							</div>

							<div
								class="flex items-end justify-between gap-2 pt-3 mt-3 border-t border-brand-border/50"
							>
								<div>
									<span class="text-xs text-brand-muted/40 line-through block">
										{{ item.originalPrice }}
									</span>
									<span
										class="text-xl font-black font-display text-brand-red tracking-tight"
									>
										{{ item.price }}
									</span>
								</div>
								<button
									class="w-9 h-9 rounded-xl bg-brand-border/60 hover:bg-brand-red text-brand-cyan hover:text-white border border-brand-border flex items-center justify-center transition-colors shadow cursor-pointer"
								>
									<ShoppingCart :size="16" />
								</button>
							</div>
						</div>
					</div>
				</div>

				<div class="flex items-center justify-center gap-2 pt-6">
					<button
						class="px-3.5 py-2 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text text-xs font-bold transition-colors cursor-pointer"
					>
						← Trước
					</button>
					<button
						class="w-9 h-9 rounded-xl bg-brand-red text-white font-bold text-xs shadow-md"
					>
						1
					</button>
					<button
						class="w-9 h-9 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text font-bold text-xs transition-colors cursor-pointer"
					>
						2
					</button>
					<button
						class="w-9 h-9 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text font-bold text-xs transition-colors cursor-pointer"
					>
						3
					</button>
					<span class="text-brand-muted/50 px-1">...</span>
					<button
						class="w-9 h-9 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text font-bold text-xs transition-colors cursor-pointer"
					>
						18
					</button>
					<button
						class="px-3.5 py-2 rounded-xl bg-brand-card hover:bg-brand-card-hover border border-brand-border text-brand-muted hover:text-brand-text text-xs font-bold transition-colors cursor-pointer"
					>
						Sau →
					</button>
				</div>
			</main>
		</div>

		<div
			v-if="isMobileFilterOpen"
			@click="isMobileFilterOpen = false"
			class="lg:hidden fixed inset-0 bg-black/60 z-50 backdrop-blur-xs"
		>
			<div
				@click.stop
				class="w-4/5 max-w-sm h-full bg-brand-card p-5 overflow-y-auto space-y-5 border-r border-brand-border"
			>
				<div
					class="flex items-center justify-between pb-3 border-b border-brand-border/60"
				>
					<div class="flex items-center gap-2">
						<span
							class="font-bold text-sm text-brand-text uppercase font-display tracking-wider"
							>BỘ LỌC TÌM KIẾM</span
						>
						<button
							@click="resetFilters"
							class="text-[11px] text-brand-red hover:underline font-semibold cursor-pointer ml-2"
						>
							Xóa tất cả
						</button>
					</div>
					<button
						@click="isMobileFilterOpen = false"
						class="text-brand-muted hover:text-white p-1"
					>
						<X :size="20" />
					</button>
				</div>

				<div class="space-y-3">
					<h4 class="text-xs font-bold text-brand-text uppercase">
						KHOẢNG GIÁ
					</h4>
					<div class="grid grid-cols-2 gap-2 text-xs">
						<button
							v-for="range in priceRanges"
							:key="range.id"
							@click="selectedPrice = range.id"
							class="p-2 rounded-lg border text-center font-medium"
							:class="
								selectedPrice === range.id
									? 'bg-brand-card-hover border-brand-red text-brand-red font-bold'
									: 'border-brand-border text-brand-muted'
							"
						>
							{{ range.label }}
						</button>
					</div>
				</div>

				<div class="space-y-3 pt-3 border-t border-brand-border/60">
					<h4 class="text-xs font-bold text-brand-text uppercase">
						THƯƠNG HIỆU
					</h4>
					<div class="space-y-2 text-xs">
						<label
							v-for="b in brands"
							:key="b.id"
							@click.prevent="toggleBrand(b.id)"
							class="flex items-center justify-between"
							:class="
								selectedBrands.includes(b.id)
									? 'text-brand-text font-bold'
									: 'text-brand-muted'
							"
						>
							<span class="flex items-center gap-2">
								<span
									class="w-4 h-4 rounded border flex items-center justify-center"
									:class="
										selectedBrands.includes(b.id)
											? 'bg-brand-red border-brand-red text-white'
											: 'border-brand-border'
									"
								>
									<Check v-if="selectedBrands.includes(b.id)" :size="12" />
								</span>
								<span>{{ b.name }}</span>
							</span>
							<span class="text-brand-muted/50 text-[11px]">{{ b.count }}</span>
						</label>
					</div>
				</div>

				<div
					v-for="group in dynamicFilters"
					:key="group.key"
					class="space-y-3 pt-3 border-t border-brand-border/60"
				>
					<h4 class="text-xs font-bold text-brand-text uppercase">
						{{ group.title }}
					</h4>
					<div class="grid grid-cols-2 gap-1.5 text-xs">
						<button
							v-for="opt in group.options"
							:key="opt"
							type="button"
							@click="toggleSpec(group.key, opt)"
							class="px-2 py-1.5 rounded border text-center font-medium transition-colors cursor-pointer"
							:class="
								isSpecSelected(group.key, opt)
									? 'bg-brand-card-hover border-brand-red text-brand-red font-bold'
									: 'bg-brand-border/60 hover:bg-brand-card-hover border-brand-border text-brand-muted hover:text-brand-text'
							"
						>
							{{ opt }}
						</button>
					</div>
				</div>

				<button
					@click="isMobileFilterOpen = false"
					class="w-full py-2.5 rounded-xl bg-brand-red text-white font-bold text-xs uppercase tracking-wider"
				>
					Áp dụng bộ lọc
				</button>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import {
	Filter,
	Heart,
	Star,
	ShoppingCart,
	SlidersHorizontal,
	X,
	Check,
} from "@lucide/vue";

const currentCategory = ref("ram");
const isMobileFilterOpen = ref(false);
const sortBy = ref("featured");
const selectedPrice = ref("all");
const selectedBrands = ref(["asus"]);
const selectedSpecs = ref({});

const priceRanges = [
	{ id: "all", label: "Tất cả mức giá" },
	{ id: "under-20", label: "Dưới 20 triệu" },
	{ id: "20-40", label: "20 - 40 triệu" },
	{ id: "40-70", label: "40 - 70 triệu" },
	{ id: "over-70", label: "Trên 70 triệu" },
];

const sortOptions = [
	{ id: "featured", label: "Nổi bật nhất" },
	{ id: "newest", label: "Mới nhất" },
	{ id: "bestseller", label: "Bán chạy" },
	{ id: "price-asc", label: "Giá thấp → cao" },
	{ id: "price-desc", label: "Giá cao → thấp" },
];

const categoryBrandsConfig = {
	pc: [
		{ id: "asus", name: "ASUS ROG", count: 142 },
		{ id: "msi", name: "MSI Gaming", count: 98 },
		{ id: "gigabyte", name: "GIGABYTE Aorus", count: 76 },
		{ id: "corsair", name: "Corsair iCUE", count: 54 },
	],
	ram: [
		{ id: "kingston", name: "Kingston Fury", count: 88 },
		{ id: "corsair", name: "Corsair Vengeance", count: 65 },
		{ id: "gskill", name: "G.Skill Trident Z", count: 42 },
		{ id: "teamgroup", name: "TeamGroup T-Force", count: 31 },
	],
	keyboard: [
		{ id: "akko", name: "Akko Gear", count: 75 },
		{ id: "keychron", name: "Keychron", count: 52 },
		{ id: "logitech", name: "Logitech G", count: 46 },
		{ id: "razer", name: "Razer", count: 39 },
	],
};

const categoryFilterConfigs = {
	pc: [
		{
			key: "vga",
			title: "CARD ĐỒ HỌA (VGA)",
			options: ["RTX 4090", "RTX 4080 Super", "RTX 4070 Ti", "RTX 4060 Ti"],
		},
		{
			key: "usage",
			title: "NHU CẦU SỬ DỤNG",
			options: [
				"Gaming 2K / 4K Esports",
				"Thiết kế Đồ họa & Render 3D",
				"Livestream & Sáng tạo",
			],
		},
	],
	keyboard: [
		{
			key: "switch",
			title: "LOẠI SWITCH",
			options: [
				"Switch Cơ (Mechanical)",
				"Switch Từ Tính (Magnetic/Rapid Trigger)",
			],
		},
		{
			key: "connection",
			title: "KẾT NỐI",
			options: ["Wireless 2.4Ghz", "Bluetooth", "Có dây Type-C"],
		},
	],
	ram: [
		{
			key: "type",
			title: "CHUẨN RAM",
			options: ["DDR5", "DDR4"],
		},
		{
			key: "capacity",
			title: "DUNG LƯỢNG",
			options: ["16GB (2x8GB)", "32GB (2x16GB)", "64GB (2x32GB)"],
		},
	],
};

const brands = computed(() => {
	return categoryBrandsConfig[currentCategory.value] || [];
});

const dynamicFilters = computed(() => {
	return categoryFilterConfigs[currentCategory.value] || [];
});

watch(currentCategory, () => {
	selectedBrands.value = [];
	selectedSpecs.value = {};
});

const products = [
	{
		id: 1,
		name: "PC GEARZONE Apex Valkyrie Core i9-14900KS / 64GB RGB / RTX 4090 D",
		specs: "Custom Loop Ống Đồng • Tản EKWB",
		price: "89.990.000đ",
		originalPrice: "112.500.000đ",
		discount: "-20%",
		tag: "FLAGSHIP",
		rating: 5.0,
		reviews: 84,
		image:
			"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=600&auto=format&fit=crop",
	},
	{
		id: 2,
		name: "PC GEARZONE Phantom i7-14700K / 32GB RGB / RTX 4070 Ti Super",
		specs: "Tản nước AIO 360 ARGB • Nguồn 850W Gold",
		price: "44.990.000đ",
		originalPrice: "52.900.000đ",
		discount: "-15%",
		tag: "HOT",
		rating: 4.9,
		reviews: 142,
		image:
			"https://images.unsplash.com/photo-1591488320449-011701bb6704?q=80&w=600&auto=format&fit=crop",
	},
	{
		id: 3,
		name: "PC GEARZONE CyberCore i5-14600K / 32GB DDR5 / RTX 4070",
		specs: "Tối ưu chuẩn Esports • 240FPS Max Setting",
		price: "31.990.000đ",
		originalPrice: "35.900.000đ",
		discount: "-11%",
		tag: "NEW",
		rating: 4.8,
		reviews: 56,
		image:
			"https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=600&auto=format&fit=crop",
	},
	{
		id: 4,
		name: "PC GEARZONE Titan Threadripper 7970X 32 Nhân / 128GB ECC / Dual RTX 4090",
		specs: "Trạm đồ họa AI • Deep Learning",
		price: "145.000.000đ",
		originalPrice: "168.000.000đ",
		discount: "-14%",
		tag: "WORKSTATION",
		rating: 5.0,
		reviews: 31,
		image:
			"https://images.unsplash.com/photo-1547082299-de196ea013d6?q=80&w=600&auto=format&fit=crop",
	},
	{
		id: 5,
		name: "PC GEARZONE Stealth i5-14400F / 16GB RGB / RTX 4060 8GB",
		specs: "Quốc Dân Giá Tốt • Chiến Mượt Mọi Game",
		price: "19.990.000đ",
		originalPrice: "22.900.000đ",
		discount: "-13%",
		tag: "BESTSELLER",
		rating: 4.9,
		reviews: 210,
		image:
			"https://images.unsplash.com/photo-1526738549149-8e07eca6c147?q=80&w=600&auto=format&fit=crop",
	},
	{
		id: 6,
		name: "PC GEARZONE Apex Ryzen 7 7800X3D / 32GB DDR5 / Radeon RX 7900 XTX",
		specs: "Trùm Gaming CPU 3D V-Cache • 24GB VRAM",
		price: "58.990.000đ",
		originalPrice: "66.000.000đ",
		discount: "-11%",
		tag: "HOT",
		rating: 4.9,
		reviews: 95,
		image:
			"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=600&auto=format&fit=crop",
	},
];

const toggleBrand = (brandId) => {
	const index = selectedBrands.value.indexOf(brandId);

	if (index === -1) {
		selectedBrands.value.push(brandId);
	} else {
		selectedBrands.value.splice(index, 1);
	}
};

const toggleSpec = (key, opt) => {
	if (!selectedSpecs.value[key]) {
		selectedSpecs.value[key] = [];
	}

	const index = selectedSpecs.value[key].indexOf(opt);

	if (index === -1) {
		selectedSpecs.value[key].push(opt);
	} else {
		selectedSpecs.value[key].splice(index, 1);
	}
};

const isSpecSelected = (key, opt) => {
	return selectedSpecs.value[key]?.includes(opt) || false;
};

const resetFilters = () => {
	selectedPrice.value = "all";
	selectedBrands.value = [];
	selectedSpecs.value = {};
};
</script>
