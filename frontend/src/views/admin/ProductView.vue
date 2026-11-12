<script setup>
import { ref, onMounted } from "vue";
import { useForm, useField } from "vee-validate";
import * as yup from "yup";
import { useToastStore } from "../../stores/toast.js";
import api from "../../services/api.js";
import {
	Cpu,
	Plus,
	Search,
	Pencil,
	Trash2,
	Loader2,
	X,
	AlertCircle,
	AlertTriangle,
	ChevronLeft,
	ChevronRight,
	Image as ImageIcon,
	Upload,
	Star,
	FolderTree,
	Boxes,
} from "@lucide/vue";
import RichTextEditor from "../../components/common/RichTextEditor.vue";

const toast = useToastStore();

const products = ref([]);
const categories = ref([]);
const brands = ref([]);
const isLoading = ref(false);
const isSubmitting = ref(false);
const isUploadingImages = ref(false);

const totalItems = ref(0);
const totalPages = ref(1);
const currentPage = ref(1);
const itemsPerPage = ref(10);

const searchQuery = ref("");
const categoryFilter = ref("all");
const brandFilter = ref("all");
const statusFilter = ref("all");

let searchTimeout = null;

const onSearchInput = () => {
	clearTimeout(searchTimeout);
	searchTimeout = setTimeout(() => {
		currentPage.value = 1;
		fetchProducts();
	}, 400);
};

const onFilterChange = () => {
	currentPage.value = 1;
	fetchProducts();
};

const goToPage = (page) => {
	if (page >= 1 && page <= totalPages.value) {
		currentPage.value = page;
		fetchProducts();
	}
};

const isModalOpen = ref(false);
const isEditing = ref(false);
const currentEditId = ref(null);

const imagesList = ref([]);
const imageError = ref("");
const specsList = ref([]);
const specsError = ref("");

const activeTab = ref("general"); // general | pricing | images | specs

const productSchema = yup.object({
	name: yup
		.string()
		.trim()
		.required("Tên sản phẩm không được để trống!")
		.test(
			"not-empty",
			"Tên sản phẩm không được để trống!",
			(val) => !!val && val.trim().length > 0,
		)
		.min(3, "Tên sản phẩm phải từ 3 đến 255 ký tự!")
		.max(255, "Tên sản phẩm phải từ 3 đến 255 ký tự!"),

	category_id: yup
		.number()
		.typeError("Vui lòng chọn danh mục!")
		.required("Vui lòng chọn danh mục!")
		.min(1, "Danh mục không hợp lệ!"),

	brand_id: yup
		.number()
		.typeError("Vui lòng chọn thương hiệu!")
		.required("Vui lòng chọn thương hiệu!")
		.min(1, "Thương hiệu không hợp lệ!"),

	original_price: yup
		.number()
		.typeError("Giá gốc phải là số!")
		.min(0, "Giá gốc không được âm!")
		.default(0)
		.test(
			"original-ge-price",
			"Giá gốc / niêm yết phải lớn hơn hoặc bằng giá bán!",
			function (val) {
				const { price } = this.parent;
				if (
					val &&
					val > 0 &&
					price &&
					price > 0 &&
					Number(val) < Number(price)
				) {
					return false;
				}
				return true;
			},
		),

	price: yup
		.number()
		.typeError("Giá bán phải là số!")
		.required("Giá bán không được để trống!")
		.min(0, "Giá bán không được âm!")
		.test(
			"price-le-original",
			"Giá bán không được lớn hơn giá gốc / niêm yết!",
			function (val) {
				const { original_price } = this.parent;
				if (
					original_price &&
					original_price > 0 &&
					val &&
					Number(val) > Number(original_price)
				) {
					return false;
				}
				return true;
			},
		),

	stock_quantity: yup
		.number()
		.typeError("Số lượng tồn kho phải là số!")
		.required("Số lượng tồn kho không được để trống!")
		.min(0, "Số lượng tồn kho không được âm!")
		.default(0),

	description: yup
		.string()
		.trim()
		.required("Mô tả sản phẩm không được để trống!")
		.test(
			"not-empty-desc",
			"Mô tả sản phẩm không được để trống!",
			(val) => !!val && val.trim().length > 0,
		),

	status: yup.number().oneOf([0, 1], "Trạng thái không hợp lệ!").default(1),
});

const { handleSubmit, resetForm, setValues } = useForm({
	validationSchema: productSchema,
	initialValues: {
		name: "",
		category_id: "",
		brand_id: "",
		original_price: 0,
		price: 0,
		stock_quantity: 0,
		description: "",
		status: 1,
	},
});

const { value: productName, errorMessage: nameError } = useField("name");
const { value: productCategoryId, errorMessage: categoryError } =
	useField("category_id");
const { value: productBrandId, errorMessage: brandError } =
	useField("brand_id");
const { value: productOriginalPrice, errorMessage: originalPriceError } =
	useField("original_price");
const { value: productPrice, errorMessage: priceError } = useField("price");
const { value: productStock, errorMessage: stockError } =
	useField("stock_quantity");
const { value: productDesc, errorMessage: descError } = useField("description");
const { value: productStatus } = useField("status");

const fileInputRef = ref(null);

const slugifyName = (text) => {
	if (!text) return "san-pham";
	return (
		text
			.toString()
			.toLowerCase()
			.replace(/\(.*?\)/g, "")
			.trim()
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.replace(/[đĐ]/g, "d")
			.replace(/[^a-z0-9 -]/g, "")
			.replace(/\s+/g, "-")
			.replace(/-+/g, "-")
			.replace(/^-+|-+$/g, "") || "san-pham"
	);
};

const handleFilesSelected = (e) => {
	const files = Array.from(e.target.files || []);
	if (!files.length) return;

	for (const f of files) {
		if (!f.type.startsWith("image/")) {
			imageError.value =
				"Vui lòng chọn file hình ảnh (JPG, JPEG, PNG, WEBP, GIF)!";
			return;
		}

		if (f.size > 5 * 1024 * 1024) {
			imageError.value = "Dung lượng mỗi ảnh không được vượt quá 5MB!";
			return;
		}
	}

	imageError.value = "";
	const newItems = files.map((file, idx) => ({
		file,
		preview_url: URL.createObjectURL(file),
		image_url: "",
		is_primary: imagesList.value.length === 0 && idx === 0 ? 1 : 0,
		is_new: true,
	}));

	imagesList.value.push(...newItems);
	if (fileInputRef.value) fileInputRef.value.value = "";
};

const setPrimaryImage = (index) => {
	imagesList.value.forEach((img, i) => {
		img.is_primary = i === index ? 1 : 0;
	});
};

const removeImage = (index) => {
	const item = imagesList.value[index];
	if (item?.preview_url && item.is_new) {
		URL.revokeObjectURL(item.preview_url);
	}
	const wasPrimary = item?.is_primary === 1;
	imagesList.value.splice(index, 1);
	if (wasPrimary && imagesList.value.length > 0) {
		imagesList.value[0].is_primary = 1;
	}
};

const addSpecRow = () => {
	specsList.value.push({ key: "", value: "" });
};

const removeSpecRow = (index) => {
	specsList.value.splice(index, 1);
};

const resetSpecsToDefaults = () => {
	specsList.value = [
		{ key: "CPU", value: "" },
		{ key: "RAM", value: "" },
		{ key: "Ổ cứng", value: "" },
		{ key: "Card đồ họa", value: "" },
		{ key: "Màn hình", value: "" },
		{ key: "Bảo hành", value: "24 Tháng" },
	];
};

const openCreateModal = () => {
	isEditing.value = false;
	currentEditId.value = null;
	activeTab.value = "general";
	imagesList.value.forEach((item) => {
		if (item.preview_url && item.is_new) {
			URL.revokeObjectURL(item.preview_url);
		}
	});
	imagesList.value = [];
	imageError.value = "";
	specsError.value = "";
	resetSpecsToDefaults();

	resetForm({
		values: {
			name: "",
			category_id: categories.value[0]?.id || "",
			brand_id: brands.value[0]?.id || "",
			original_price: 0,
			price: 0,
			stock_quantity: 0,
			description: "",
			status: 1,
		},
	});

	isModalOpen.value = true;
};

const openEditModal = async (product) => {
	isEditing.value = true;
	currentEditId.value = product.id;
	activeTab.value = "general";
	imageError.value = "";
	specsError.value = "";
	imagesList.value.forEach((item) => {
		if (item.preview_url && item.is_new) {
			URL.revokeObjectURL(item.preview_url);
		}
	});

	try {
		const res = await api.get(`/products/${product.slug}`);
		const detail = res.data?.product || product;

		resetForm({
			values: {
				name: detail.name,
				category_id: detail.category_id,
				brand_id: detail.brand_id,
				original_price: Number(detail.original_price || 0),
				price: Number(detail.price || 0),
				stock_quantity: Number(detail.stock_quantity || 0),
				description: detail.description || "",
				status: Number(detail.status),
			},
		});

		imagesList.value = (detail.images || []).map((img) => ({
			image_url: img.image_url,
			preview_url: img.image_url,
			is_primary: img.is_primary ? 1 : 0,
			is_new: false,
		}));

		if (detail.specifications && typeof detail.specifications === "object") {
			specsList.value = Object.entries(detail.specifications).map(
				([key, value]) => ({ key, value: String(value) }),
			);
		} else {
			resetSpecsToDefaults();
		}

		isModalOpen.value = true;
	} catch (error) {
		toast.error(error.message);
	}
};

const closeModal = () => {
	imagesList.value.forEach((item) => {
		if (item.preview_url && item.is_new) {
			URL.revokeObjectURL(item.preview_url);
		}
	});
	imagesList.value = [];
	isModalOpen.value = false;
	resetForm();
};

const fetchCategories = async () => {
	try {
		const res = await api.get("/categories");
		categories.value = res.data?.categories || [];
	} catch (error) {
		console.error("Lỗi lấy danh mục:", error);
	}
};

const fetchBrands = async () => {
	try {
		const res = await api.get("/brands");
		brands.value = res.data?.brands || [];
	} catch (error) {
		console.error("Lỗi lấy thương hiệu:", error);
	}
};

const fetchProducts = async () => {
	isLoading.value = true;

	try {
		const params = {
			page: currentPage.value,
			limit: itemsPerPage.value,
			status: statusFilter.value,
		};

		if (searchQuery.value.trim()) {
			params.search = searchQuery.value.trim();
		}

		if (categoryFilter.value !== "all") {
			params.category_id = categoryFilter.value;
		}

		if (brandFilter.value !== "all") {
			params.brand_id = brandFilter.value;
		}

		const res = await api.get("/products", { params });
		const data = res.data?.products;

		products.value = data?.products || [];
		totalItems.value = data?.pagination?.total || 0;
		totalPages.value = data?.pagination?.totalPage || 1;
	} catch (error) {
		toast.error(error.message);
	} finally {
		isLoading.value = false;
	}
};

const onSubmit = handleSubmit(async (values) => {
	if (imagesList.value.length === 0) {
		imageError.value = "Sản phẩm phải có ít nhất 1 hình ảnh!";
		activeTab.value = "images";
		return;
	}

	imageError.value = "";

	let primaryIdx = imagesList.value.findIndex((img) => img.is_primary === 1);
	if (primaryIdx === -1) {
		primaryIdx = 0;
	}

	imagesList.value.forEach((img, idx) => {
		img.is_primary = idx === primaryIdx ? 1 : 0;
	});

	const specsObj = {};
	specsList.value.forEach((row) => {
		if (row.key.trim()) {
			specsObj[row.key.trim()] = row.value.trim();
		}
	});

	if (Object.keys(specsObj).length === 0) {
		specsError.value = "Vui lòng nhập ít nhất 1 thông số kỹ thuật!";
		activeTab.value = "specs";
		return;
	}
	specsError.value = "";

	isSubmitting.value = true;

	try {
		const newFilesToUpload = imagesList.value.filter(
			(img) => img.is_new && img.file,
		);

		if (newFilesToUpload.length > 0) {
			isUploadingImages.value = true;
			try {
				const folderSlug = slugifyName(values.name);
				const formData = new FormData();
				newFilesToUpload.forEach((item) => {
					formData.append("images", item.file);
				});

				const uploadRes = await api.post(
					`/upload/multiple?folder=products/${folderSlug}`,
					formData,
					{
						headers: { "Content-Type": "multipart/form-data" },
					},
				);

				const uploadedImages = uploadRes.data?.images || [];
				let upIdx = 0;
				imagesList.value.forEach((img) => {
					if (img.is_new && img.file && uploadedImages[upIdx]) {
						img.image_url = uploadedImages[upIdx].url;
						if (img.preview_url && img.preview_url.startsWith("blob:")) {
							URL.revokeObjectURL(img.preview_url);
						}
						img.preview_url = uploadedImages[upIdx].url;
						img.is_new = false;
						upIdx++;
					}
				});
			} catch (err) {
				imageError.value = "Tải ảnh lên máy chủ thất bại: " + err.message;
				activeTab.value = "images";
				isSubmitting.value = false;
				isUploadingImages.value = false;
				return;
			} finally {
				isUploadingImages.value = false;
			}
		}

		const payload = {
			name: values.name.trim(),
			category_id: Number(values.category_id),
			brand_id: Number(values.brand_id),
			original_price: Number(values.original_price || 0),
			price: Number(values.price),
			stock_quantity: Number(values.stock_quantity),
			description: values.description.trim(),
			specifications: specsObj,
			images: imagesList.value.map((img) => ({
				image_url: img.image_url,
				is_primary: img.is_primary,
			})),
			status: values.status,
		};

		let res;
		if (isEditing.value) {
			res = await api.put(`/products/${currentEditId.value}`, payload);
		} else {
			res = await api.post("/products", payload);
		}

		toast.success(res.message);
		closeModal();
		fetchProducts();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isSubmitting.value = false;
	}
});

const isDeleteModalOpen = ref(false);
const productToDelete = ref(null);
const isDeleting = ref(false);

const openDeleteModal = (product) => {
	productToDelete.value = product;
	isDeleteModalOpen.value = true;
};

const closeDeleteModal = () => {
	isDeleteModalOpen.value = false;
	productToDelete.value = null;
};

const confirmDeleteProduct = async () => {
	if (!productToDelete.value) return;

	isDeleting.value = true;
	try {
		const res = await api.delete(`/products/${productToDelete.value.id}`);
		toast.success(res.message);
		closeDeleteModal();
		await fetchProducts();
	} catch (error) {
		toast.error(error.message);
	} finally {
		isDeleting.value = false;
	}
};

const formatPrice = (val) => {
	if (!val && val !== 0) return "--";
	return Number(val).toLocaleString("vi-VN") + " ₫";
};

const formatDate = (dateString) => {
	if (!dateString) return "--";
	return new Date(dateString).toLocaleDateString("vi-VN", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
};

onMounted(async () => {
	await Promise.all([fetchCategories(), fetchBrands()]);
	await fetchProducts();
});
</script>

<template>
	<div class="space-y-6">
		<div
			class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-card/50 p-6 rounded-2xl border border-brand-border/80 shadow-lg"
		>
			<div>
				<h1
					class="text-xl sm:text-2xl font-black font-display text-brand-text tracking-wide uppercase flex items-center gap-3"
				>
					<Cpu class="text-brand-red" :size="24" />
					Quản lý Sản phẩm
				</h1>
				<p class="text-xs text-brand-muted mt-1">
					Danh mục linh kiện, PC, Laptop, thiết bị ngoại vi và thông số kỹ thuật
					chi tiết
				</p>
			</div>

			<button
				type="button"
				@click="openCreateModal"
				class="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-red hover:bg-brand-red/90 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg hover:shadow-brand-red/30 cursor-pointer shrink-0"
			>
				<Plus :size="16" />
				Thêm Sản Phẩm Mới
			</button>
		</div>

		<div
			class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-brand-card p-4 rounded-xl border border-brand-border"
		>
			<div class="relative flex-1 max-w-md">
				<Search
					:size="16"
					class="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-muted"
				/>
				<input
					v-model="searchQuery"
					@input="onSearchInput"
					type="text"
					placeholder="Tìm kiếm sản phẩm theo tên..."
					class="w-full bg-[#0b0f19] border border-brand-border rounded-xl pl-10 pr-4 py-2 text-xs text-brand-text placeholder-brand-muted/60 focus:outline-none focus:border-brand-red transition-colors"
				/>
			</div>

			<div class="flex flex-wrap items-center gap-2.5">
				<select
					v-model="categoryFilter"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả danh mục</option>
					<option v-for="cat in categories" :key="cat.id" :value="cat.id">
						{{ cat.name }}
					</option>
				</select>

				<select
					v-model="brandFilter"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả thương hiệu</option>
					<option v-for="b in brands" :key="b.id" :value="b.id">
						{{ b.name }}
					</option>
				</select>

				<select
					v-model="statusFilter"
					@change="onFilterChange"
					class="bg-[#0b0f19] border border-brand-border text-brand-text text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-brand-red"
				>
					<option value="all">Tất cả trạng thái</option>
					<option value="1">Đang hiển thị</option>
					<option value="0">Tạm ẩn</option>
				</select>

				<span
					class="text-xs text-brand-muted px-3 py-2 bg-brand-border/30 rounded-xl font-medium shrink-0"
				>
					Tổng: <b class="text-brand-text">{{ totalItems }}</b>
				</span>
			</div>
		</div>

		<div
			class="bg-brand-card rounded-2xl border border-brand-border overflow-hidden shadow-xl"
		>
			<div class="overflow-x-auto">
				<table class="w-full text-left border-collapse text-xs">
					<thead>
						<tr
							class="border-b border-brand-border bg-brand-card/90 text-brand-muted uppercase font-bold text-[11px] tracking-wider"
						>
							<th class="py-3.5 px-4 w-14 text-center">ID</th>
							<th class="py-3.5 px-4">Sản phẩm</th>
							<th class="py-3.5 px-4">Phân loại</th>
							<th class="py-3.5 px-4 text-right">Giá bán</th>
							<th class="py-3.5 px-4 text-center">Tồn kho</th>
							<th class="py-3.5 px-4 text-center">Trạng thái</th>
							<th class="py-3.5 px-4">Ngày tạo</th>
							<th class="py-3.5 px-4 text-right">Thao tác</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-brand-border/50">
						<tr v-if="isLoading">
							<td colspan="8" class="py-14 text-center text-brand-muted">
								<Loader2
									class="animate-spin inline-block text-brand-red mb-2"
									:size="26"
								/>
								<p>Đang tải danh sách sản phẩm từ máy chủ...</p>
							</td>
						</tr>

						<tr v-else-if="products.length === 0">
							<td colspan="8" class="py-14 text-center text-brand-muted">
								<AlertCircle
									class="inline-block text-brand-muted mb-2"
									:size="30"
								/>
								<p>Không tìm thấy sản phẩm nào phù hợp với bộ lọc!</p>
							</td>
						</tr>

						<tr
							v-else
							v-for="product in products"
							:key="product.id"
							class="hover:bg-brand-border/20 transition-colors"
						>
							<td class="py-3 px-4 text-center text-brand-muted font-mono">
								<span
									class="font-mono font-bold text-brand-cyan bg-brand-cyan/10 px-2 py-0.5 rounded-lg border border-brand-cyan/20"
								>
									#{{ product.id }}
								</span>
							</td>

							<td class="py-3 px-4">
								<div class="flex items-center gap-3">
									<div
										class="w-12 h-12 rounded-xl bg-[#0b0f19] border border-brand-border p-1 flex items-center justify-center shrink-0 overflow-hidden"
									>
										<img
											v-if="product.thumbnail"
											:src="product.thumbnail"
											:alt="product.name"
											class="max-w-full max-h-full object-contain"
										/>
										<ImageIcon v-else :size="20" class="text-brand-muted/30" />
									</div>

									<div class="max-w-xs">
										<span
											class="font-bold text-brand-text line-clamp-1 hover:text-brand-cyan transition-colors"
											:title="product.name"
										>
											{{ product.name }}
										</span>
										<span class="font-mono text-[11px] text-brand-muted block">
											{{ product.slug }}
										</span>
									</div>
								</div>
							</td>

							<td class="py-3 px-4">
								<div class="space-y-1">
									<span
										class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-border/30 text-[11px] text-brand-cyan font-medium"
									>
										{{ product.category_name }}
									</span>
									<span
										class="items-center gap-1 px-2 py-0.5 rounded bg-brand-border/20 text-[11px] text-brand-muted block font-medium"
									>
										{{ product.brand_name }}
									</span>
								</div>
							</td>

							<td class="py-3 px-4 text-right">
								<div class="font-bold text-brand-red text-xs">
									{{ formatPrice(product.price) }}
								</div>
								<div
									v-if="Number(product.original_price) > Number(product.price)"
									class="line-through text-brand-muted/60 text-[11px]"
								>
									{{ formatPrice(product.original_price) }}
								</div>
							</td>

							<td class="py-3 px-4 text-center">
								<span
									class="px-2.5 py-1 rounded-lg font-mono font-bold text-xs"
									:class="
										product.stock_quantity > 5
											? 'bg-brand-border/40 text-brand-text'
											: product.stock_quantity > 0
												? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
												: 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
									"
								>
									{{ product.stock_quantity }}
								</span>
							</td>

							<td class="py-3 px-4 text-center">
								<span
									class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold"
									:class="
										product.status === 1
											? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
											: 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
									"
								>
									{{ product.status === 1 ? "Đang bán" : "Tạm ẩn" }}
								</span>
							</td>

							<td class="py-3 px-4 text-brand-muted">
								{{ formatDate(product.created_at) }}
							</td>

							<td class="py-3 px-4 text-right space-x-2">
								<button
									type="button"
									@click="openEditModal(product)"
									class="p-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white transition-colors cursor-pointer"
									title="Chỉnh sửa chi tiết"
								>
									<Pencil :size="14" />
								</button>
								<button
									type="button"
									@click="openDeleteModal(product)"
									class="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors cursor-pointer"
									title="Xóa/Tạm ẩn sản phẩm"
								>
									<Trash2 :size="14" />
								</button>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<div
				v-if="products.length > 0"
				class="px-4 py-3 border-t border-brand-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-brand-card/60"
			>
				<span class="text-brand-muted">
					Hiển thị trang <b class="text-brand-text">{{ currentPage }}</b> /
					<b class="text-brand-text">{{ totalPages }}</b> (Tổng
					<b class="text-brand-text">{{ totalItems }}</b> sản phẩm)
				</span>

				<div class="flex items-center gap-1.5">
					<button
						type="button"
						@click="goToPage(currentPage - 1)"
						:disabled="currentPage === 1"
						class="p-1.5 rounded-lg border border-brand-border bg-brand-card hover:bg-brand-border/40 text-brand-muted hover:text-brand-text disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
						title="Trang trước"
					>
						<ChevronLeft :size="16" />
					</button>

					<button
						v-for="p in totalPages"
						:key="p"
						type="button"
						@click="goToPage(p)"
						class="w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center transition-all cursor-pointer"
						:class="
							currentPage === p
								? 'bg-brand-red text-white shadow-sm'
								: 'border border-brand-border bg-brand-card text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
						"
					>
						{{ p }}
					</button>

					<button
						type="button"
						@click="goToPage(currentPage + 1)"
						:disabled="currentPage === totalPages"
						class="p-1.5 rounded-lg border border-brand-border bg-brand-card hover:bg-brand-border/40 text-brand-muted hover:text-brand-text disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
						title="Trang sau"
					>
						<ChevronRight :size="16" />
					</button>
				</div>
			</div>
		</div>

		<div
			v-if="isModalOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs overflow-y-auto"
		>
			<div
				class="bg-[#0f1422] border border-brand-border rounded-2xl w-full max-w-3xl p-6 shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-200"
			>
				<button
					type="button"
					@click="closeModal"
					class="absolute top-5 right-5 text-brand-muted hover:text-brand-text cursor-pointer"
				>
					<X :size="18" />
				</button>

				<h3
					class="text-base font-bold text-brand-text mb-4 flex items-center gap-2"
				>
					<Cpu class="text-brand-red" :size="20" />
					{{ isEditing ? "Cập nhật Sản Phẩm" : "Thêm Sản Phẩm Mới" }}
				</h3>

				<div
					class="flex items-center gap-2 border-b border-brand-border/80 mb-5 text-xs"
				>
					<button
						type="button"
						@click="activeTab = 'general'"
						class="pb-2.5 px-3 font-semibold transition-all cursor-pointer border-b-2"
						:class="
							activeTab === 'general'
								? 'border-brand-red text-brand-red font-bold'
								: 'border-transparent text-brand-muted hover:text-brand-text'
						"
					>
						1. Thông tin chung
					</button>
					<button
						type="button"
						@click="activeTab = 'pricing'"
						class="pb-2.5 px-3 font-semibold transition-all cursor-pointer border-b-2"
						:class="
							activeTab === 'pricing'
								? 'border-brand-red text-brand-red font-bold'
								: 'border-transparent text-brand-muted hover:text-brand-text'
						"
					>
						2. Giá & Tồn kho
					</button>
					<button
						type="button"
						@click="activeTab = 'images'"
						class="pb-2.5 px-3 font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-1.5"
						:class="
							activeTab === 'images'
								? 'border-brand-red text-brand-red font-bold'
								: 'border-transparent text-brand-muted hover:text-brand-text'
						"
					>
						3. Hình ảnh
						<span
							v-if="imagesList.length"
							class="w-4 h-4 rounded-full bg-brand-border flex items-center justify-center text-[10px]"
						>
							{{ imagesList.length }}
						</span>
					</button>
					<button
						type="button"
						@click="activeTab = 'specs'"
						class="pb-2.5 px-3 font-semibold transition-all cursor-pointer border-b-2 flex items-center gap-1.5"
						:class="
							activeTab === 'specs'
								? 'border-brand-red text-brand-red font-bold'
								: 'border-transparent text-brand-muted hover:text-brand-text'
						"
					>
						4. Thông số kỹ thuật
					</button>
				</div>

				<form @submit="onSubmit" class="space-y-4 text-xs">
					<div v-show="activeTab === 'general'" class="space-y-4">
						<div>
							<label class="block text-brand-muted font-medium mb-1.5">
								Tên sản phẩm <span class="text-brand-red">*</span>
							</label>
							<input
								v-model="productName"
								type="text"
								placeholder="VD: Laptop Gaming Asus ROG Strix G16 2026 Edition..."
								class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
								:class="
									nameError
										? 'border-rose-500 focus:border-rose-500'
										: 'border-brand-border focus:border-brand-red'
								"
							/>
							<p
								v-if="nameError"
								class="text-rose-500 text-[11px] mt-1 font-medium"
							>
								{{ nameError }}
							</p>
						</div>

						<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
							<div>
								<label class="block text-brand-muted font-medium mb-1.5">
									Danh mục sản phẩm <span class="text-brand-red">*</span>
								</label>
								<select
									v-model="productCategoryId"
									class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										categoryError
											? 'border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								>
									<option value="" disabled>-- Chọn danh mục --</option>
									<option
										v-for="cat in categories"
										:key="cat.id"
										:value="cat.id"
									>
										{{ cat.name }}
									</option>
								</select>
								<p
									v-if="categoryError"
									class="text-rose-500 text-[11px] mt-1 font-medium"
								>
									{{ categoryError }}
								</p>
							</div>

							<div>
								<label class="block text-brand-muted font-medium mb-1.5">
									Thương hiệu đối tác <span class="text-brand-red">*</span>
								</label>
								<select
									v-model="productBrandId"
									class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										brandError
											? 'border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								>
									<option value="" disabled>-- Chọn thương hiệu --</option>
									<option v-for="b in brands" :key="b.id" :value="b.id">
										{{ b.name }}
									</option>
								</select>
								<p
									v-if="brandError"
									class="text-rose-500 text-[11px] mt-1 font-medium"
								>
									{{ brandError }}
								</p>
							</div>
						</div>

						<div>
							<div class="flex items-center justify-between mb-1.5">
								<label class="block text-brand-muted font-medium">
									Bài viết mô tả sản phẩm <span class="text-brand-red">*</span>
								</label>
								<span class="text-[11px] text-brand-muted">
									Hỗ trợ tiêu đề H1/H2/H3, in đậm, in nghiêng, danh sách, trích
									dẫn...
								</span>
							</div>

							<RichTextEditor
								v-model="productDesc"
								:error="descError"
								placeholder="Nhập bài viết đánh giá, giới thiệu chi tiết sản phẩm..."
							/>
							<p
								v-if="descError"
								class="text-rose-500 text-[11px] mt-1 font-medium"
							>
								{{ descError }}
							</p>
						</div>

						<div>
							<label class="block text-brand-muted font-medium mb-1.5">
								Trạng thái kinh doanh
							</label>
							<div class="grid grid-cols-2 gap-3">
								<button
									type="button"
									@click="productStatus = 1"
									class="py-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all"
									:class="
										productStatus === 1
											? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-400'
											: 'border-brand-border bg-brand-card text-brand-muted'
									"
								>
									Đang bán / Hiển thị
								</button>
								<button
									type="button"
									@click="productStatus = 0"
									class="py-2.5 rounded-xl border text-center font-bold cursor-pointer transition-all"
									:class="
										productStatus === 0
											? 'border-rose-500/60 bg-rose-500/10 text-rose-400'
											: 'border-brand-border bg-brand-card text-brand-muted'
									"
								>
									Tạm dừng / Ẩn
								</button>
							</div>
						</div>
					</div>

					<div v-show="activeTab === 'pricing'" class="space-y-4">
						<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
							<div>
								<label class="block text-brand-muted font-medium mb-1.5">
									Giá niêm yết / Giá gốc (VNĐ)
								</label>
								<input
									v-model.number="productOriginalPrice"
									type="number"
									min="0"
									step="1000"
									placeholder="0"
									class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										originalPriceError
											? 'border-rose-500 focus:border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<p
									v-if="originalPriceError"
									class="text-rose-500 text-[11px] mt-1 font-medium"
								>
									{{ originalPriceError }}
								</p>
							</div>

							<div>
								<label class="block text-brand-muted font-medium mb-1.5">
									Giá bán thực tế (VNĐ) <span class="text-brand-red">*</span>
								</label>
								<input
									v-model.number="productPrice"
									type="number"
									min="0"
									step="1000"
									placeholder="0"
									class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										priceError
											? 'border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<p
									v-if="priceError"
									class="text-rose-500 text-[11px] mt-1 font-medium"
								>
									{{ priceError }}
								</p>
							</div>

							<div>
								<label class="block text-brand-muted font-medium mb-1.5">
									Số lượng tồn kho <span class="text-brand-red">*</span>
								</label>
								<input
									v-model.number="productStock"
									type="number"
									min="0"
									placeholder="0"
									class="w-full bg-[#0b0f19] border rounded-xl px-3.5 py-2.5 text-brand-text focus:outline-none transition-colors"
									:class="
										stockError
											? 'border-rose-500'
											: 'border-brand-border focus:border-brand-red'
									"
								/>
								<p
									v-if="stockError"
									class="text-rose-500 text-[11px] mt-1 font-medium"
								>
									{{ stockError }}
								</p>
							</div>
						</div>
					</div>

					<div v-show="activeTab === 'images'" class="space-y-4">
						<input
							ref="fileInputRef"
							type="file"
							multiple
							accept="image/*"
							class="hidden"
							@change="handleFilesSelected"
						/>

						<div class="flex items-center justify-between">
							<div>
								<p class="font-medium text-brand-text">
									Danh sách ảnh sản phẩm ({{ imagesList.length }})
								</p>
								<p class="text-[11px] text-brand-muted">
									Bấm ngôi sao để chọn ảnh làm đại diện chính (Thumbnail hiển
									thị ngoài danh mục)
								</p>
							</div>

							<button
								type="button"
								@click="fileInputRef?.click()"
								class="px-3.5 py-2 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors"
							>
								<Upload :size="14" />
								<span>Chọn ảnh từ máy</span>
							</button>
						</div>

						<div
							v-if="imagesList.length"
							class="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-60 overflow-y-auto p-1"
						>
							<div
								v-for="(img, idx) in imagesList"
								:key="idx"
								class="relative group rounded-xl border p-1 bg-[#0b0f19] overflow-hidden"
								:class="
									img.is_primary === 1
										? 'border-brand-red ring-1 ring-brand-red'
										: 'border-brand-border'
								"
							>
								<div
									class="w-full h-28 flex items-center justify-center overflow-hidden rounded-lg"
								>
									<img
										:src="img.preview_url || img.image_url"
										alt="Preview"
										class="max-w-full max-h-full object-contain"
									/>
								</div>

								<div
									v-if="img.is_primary === 1"
									class="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-brand-red text-white text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-md"
								>
									<Star :size="10" />
									Chính
								</div>

								<div
									class="absolute inset-x-0 bottom-0 p-1.5 bg-black/80 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity"
								>
									<button
										v-if="img.is_primary !== 1"
										type="button"
										@click="setPrimaryImage(idx)"
										class="text-xs text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
										title="Đặt làm ảnh đại diện"
									>
										<Star :size="12" />
										Chọn chính
									</button>
									<span v-else class="text-[10px] text-brand-muted">
										Đang đại diện
									</span>

									<button
										type="button"
										@click="removeImage(idx)"
										class="p-1 rounded text-rose-400 hover:text-white hover:bg-rose-500 cursor-pointer transition-colors"
										title="Xóa ảnh này"
									>
										<Trash2 :size="12" />
									</button>
								</div>
							</div>
						</div>

						<div
							v-else
							class="border border-dashed border-brand-border rounded-2xl py-12 text-center text-brand-muted"
						>
							<ImageIcon
								:size="32"
								class="inline-block text-brand-muted/40 mb-2"
							/>
							<p>
								Chưa có hình ảnh nào. Bấm nút "Chọn ảnh từ máy" ở trên để tải
								ảnh vào thư mục sản phẩm.
							</p>
						</div>

						<p v-if="imageError" class="text-rose-500 text-[11px] font-medium">
							{{ imageError }}
						</p>
					</div>

					<div v-show="activeTab === 'specs'" class="space-y-4">
						<div class="flex items-center justify-between">
							<p class="font-medium text-brand-text">
								Bảng cấu hình phần cứng (Specifications)
							</p>
							<button
								type="button"
								@click="addSpecRow"
								class="px-3 py-1.5 rounded-lg bg-brand-border/40 hover:bg-brand-border text-brand-cyan hover:text-white font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
							>
								<Plus :size="13" />
								Thêm dòng thông số
							</button>
						</div>

						<div class="space-y-2 max-h-60 overflow-y-auto pr-1">
							<div
								v-for="(row, idx) in specsList"
								:key="idx"
								class="flex items-center gap-2"
							>
								<input
									v-model="row.key"
									type="text"
									placeholder="Tên thông số (VD: CPU, RAM...)"
									class="w-1/3 bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-brand-text placeholder-brand-muted/50 focus:outline-none focus:border-brand-red text-xs"
								/>
								<input
									v-model="row.value"
									type="text"
									placeholder="Giá trị (VD: Intel Core i7 13700HX, 16GB DDR5...)"
									class="flex-1 bg-[#0b0f19] border border-brand-border rounded-xl px-3 py-2 text-brand-text placeholder-brand-muted/50 focus:outline-none focus:border-brand-red text-xs"
								/>
								<button
									type="button"
									@click="removeSpecRow(idx)"
									class="p-2 text-brand-muted hover:text-rose-400 cursor-pointer transition-colors"
									title="Xóa dòng này"
								>
									<X :size="14" />
								</button>
							</div>
						</div>

						<p v-if="specsError" class="text-rose-500 text-[11px] font-medium">
							{{ specsError }}
						</p>
					</div>

					<div
						class="flex items-center justify-between pt-4 border-t border-brand-border/80"
					>
						<div class="text-[11px] text-brand-muted">
							<span v-if="activeTab !== 'specs'">
								Chuyển qua các tab để nhập đầy đủ hình ảnh và thông số.
							</span>
						</div>

						<div class="flex items-center gap-3">
							<button
								type="button"
								@click="closeModal"
								class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text cursor-pointer transition-colors"
							>
								Hủy bỏ
							</button>
							<button
								type="submit"
								:disabled="isSubmitting || isUploadingImages"
								class="px-5 py-2 rounded-xl bg-brand-red hover:bg-brand-red/90 text-white font-bold transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
							>
								<Loader2
									v-if="isSubmitting || isUploadingImages"
									class="animate-spin"
									:size="14"
								/>
								<span>
									{{
										isUploadingImages
											? "Đang tải ảnh..."
											: isSubmitting
												? "Đang lưu..."
												: isEditing
													? "Lưu thay đổi"
													: "Thêm mới sản phẩm"
									}}
								</span>
							</button>
						</div>
					</div>
				</form>
			</div>
		</div>

		<div
			v-if="isDeleteModalOpen"
			class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
		>
			<div
				class="bg-[#0f1422] border border-brand-border rounded-2xl w-full max-w-md p-6 shadow-2xl relative space-y-4 animate-in fade-in zoom-in-95 duration-200"
			>
				<div class="flex items-start gap-3.5">
					<div
						class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0"
					>
						<AlertTriangle :size="20" />
					</div>
					<div>
						<h3 class="text-base font-bold text-brand-text">
							Xác nhận xóa sản phẩm
						</h3>
						<p class="text-xs text-brand-muted mt-1 leading-relaxed">
							Bạn có chắc chắn muốn xóa sản phẩm
							<b class="text-brand-text">"{{ productToDelete?.name }}"</b>
							<span class="font-mono text-brand-cyan">
								(#{{ productToDelete?.id }})</span
							>
							không?
						</p>
						<p class="text-[11px] text-brand-muted/70 mt-1">
							Thao tác này sẽ chuyển trạng thái của sản phẩm sang tạm ẩn.
						</p>
					</div>
				</div>

				<div class="pt-2 flex items-center justify-end gap-2.5 text-xs">
					<button
						type="button"
						@click="closeDeleteModal"
						class="px-4 py-2 rounded-xl border border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors font-medium cursor-pointer"
					>
						Hủy bỏ
					</button>

					<button
						type="button"
						@click="confirmDeleteProduct"
						:disabled="isDeleting"
						class="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
					>
						<Loader2 v-if="isDeleting" class="animate-spin" :size="14" />
						<span>{{ isDeleting ? "Đang xóa..." : "Xác nhận xóa" }}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
</template>
