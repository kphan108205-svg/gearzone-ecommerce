# MASTER PROJECT CONTEXT & INSTRUCTIONS: GEARZONE E-COMMERCE

## 1. OVERVIEW & PROJECT GOALS

- **Project Name:** GEARZONE (E-commerce platform for computer components & gaming gear, modeled after GearVN).
- **Target Audience:** PC builders, gamers, tech enthusiasts.
- **Tech Stack:**
  - **Backend:** Node.js, Express.js.
  - **Database:** MySQL.
  - **Frontend:** Vue 3 (Composition API / Script Setup), Pinia (State Management), Vue Router, Tailwind CSS.
  - **UI/UX Design System (Apex Cyber Tech Standard):**
  - **Primary Color:** `#EF4444` (Vibrant Red - Primary CTA buttons, Sale price, Main highlights)
  - **Secondary Color:** `#38BDF8` (Sky Blue - Secondary badges, Active filters, Accent elements)
  - **Tertiary Color:** `#F59E0B` (Amber Orange - Ratings, Low stock warnings, Special tags)
  - **Neutral / Background:** `#0F172A` (Dark Slate Navy - Page background & Card containers)
  - **Typography:**
    - **Headline:** Plus Jakarta Sans
    - **Body & Label:** Inter

---

## 2. DATABASE ARCHITECTURE (19 TABLES - STRICT 3NF)

### Core Schema Rules:

1. No circular/recursive relationships in `categories` (Category tree resolved via standard 1-N product mapping).
2. Dynamic product filtering (RAM size, SSD capacity, GPU series) is handled via a JSON `specifications` column in `products` + dynamic SQL queries, avoiding excessive attribute tables.
3. Dedicated `brands` table connected directly to `products` (1-N). Category-Brand associations are derived dynamically via `products` table using SQL `JOIN DISTINCT`.
4. Product images are centralized in `product_images`, where `is_primary = 1` denotes the main thumbnail.
5. Foreign keys follow singular naming convention (`<singular_table>_id`).

### Entity Descriptions & Attributes:

1. `roles` (id PK, name UNIQUE, description, status, created_at, updated_at)
2. `staffs` (id PK, full_name, email UNIQUE, password, phone, gender, date_of_birth, address, status, created_at, updated_at, reset_token, reset_token_expires, role_id FK -> roles.id)
3. `users` (id PK, name, email UNIQUE, password, phone, gender, birthday, provider, provider_id, status, created_at, updated_at, reset_token, reset_token_expires)
4. `user_addresses` (id PK, user_id FK -> users.id, recipient_name, phone, address_detail, is_default, created_at, updated_at)
5. `categories` (id PK, name, slug UNIQUE, status, created_at, updated_at)
6. `brands` (id PK, name, slug UNIQUE, logo, status, created_at, updated_at)
7. `products` (id PK, name, slug UNIQUE, original_price, price, stock_quantity, description TEXT HTML, specifications JSON, category_id FK -> categories.id, brand_id FK -> brands.id, status, created_at, updated_at)
8. `product_images` (id PK, product_id FK -> products.id, image_url, is_primary TINYINT Default 0, created_at, updated_at)
9. `suppliers` (id PK, name, email, phone, address, status, created_at, updated_at)
10. `inventory_receipts` (id PK, created_by FK -> staffs.id, supplier_id FK -> suppliers.id, total_amount, import_date, note, status, created_at, updated_at)
11. `inventory_receipt_details` (id PK, inventory_receipt_id FK -> inventory_receipts.id, product_id FK -> products.id, quantity, import_price, created_at, updated_at)
12. `coupons` (id PK, code UNIQUE, description, discount_type, discount_value, min_order_value, max_discount_amount, usage_limit, used_count, start_date, end_date, status, created_at, updated_at)
13. `payment_methods` (id PK, name, description, status, created_at, updated_at)
14. `orders` (id PK, user_id FK -> users.id, coupon_id FK -> coupons.id NULLABLE, total_amount, discount_amount, shipping_address, order_date, delivery_date, processed_by FK -> staffs.id NULLABLE, processed_at, payment_method_id FK -> payment_methods.id, status, created_at, updated_at)
15. `order_items` (id PK, order_id FK -> orders.id, product_id FK -> products.id, quantity, price, created_at, updated_at)
16. `wishlists` (id PK, user_id FK -> users.id, product_id FK -> products.id, created_at, updated_at)
17. `reviews` (id PK, user_id FK -> users.id, product_id FK -> products.id, content, rating, status, created_at, updated_at)
18. `conversations` (id PK, user_id FK -> users.id, agent_id FK -> staffs.id NULLABLE, status, created_at, updated_at)
19. `messages` (id PK, conversation_id FK -> conversations.id, sender_type, sender_id, message TEXT, created_at)

---

## 3. BUSINESS LOGIC & TECHNICAL SPECIFICATIONS

### A. Dynamic Filtering & Mega-Menu Logic:

- **Fetch Brands by Category:**
  ```sql
  SELECT DISTINCT b.id, b.name, b.slug, b.logo
  FROM brands b
  JOIN products p ON b.id = p.brand_id
  WHERE p.category_id = ? AND p.status = 1;
  ```

### B. Rich Text & Description Handling:

- Product detailed feature overview (products.description) stores raw HTML generated via Rich Text Editors (CKEditor/TinyMCE in Admin).
- Frontend renders description using Vue 3 v-html="product.description".

### C. Order & Discount Logic:

- Coupon discounts and payment method discounts are combined and calculated in backend before saving to `orders.discount_amount`:
  `total_amount = Subtotal - discount_amount`

---

### 4. UI SCREENS & FRONTEND ROUTING

- Homepage (/): Top bar, main navigation header with autocomplete search, Mega Menu, promo carousel, Flash Sale countdown, category grid, trending product cards, brand showcase banner, and footer.
- Catalog / Listing Page (/category/:slug): Left filter sidebar (Brands, Price range, Specs accordion), top sorting bar, active filter chips, 3-column product grid, pagination.
- Product Detail Page (/product/:slug): Image gallery (main preview + 5 thumbnails), price/discount area, promotion box, quick specs summary, "MUA NGAY" & "THÊM VÀO GIỎ" CTAs, tabbed section (Rich text description v-html, specs table, reviews rating summary).
- Cart & Checkout Page (/checkout): 3-step progress bar, shipping address selector (user_addresses), delivery methods, payment method selector (payment_methods), voucher code box (coupons), order summary, place order CTA.
- Admin Control Panel (/admin): Sidebar navigation, stat metric cards (Revenue, New Orders, Total SKU, Users), 7-day revenue chart, low stock alerts (stock_quantity <= 5), recent orders management table.

---

### 5. DEVELOPER INSTRUCTIONS FOR AI ASSISTANT

When generating code, SQL scripts, API routes, or Vue components for this project:

1. Always strictly adhere to the defined 16-table database schema.
2. Follow Node.js/Express MVC pattern:

- controllers/ for business logic and SQL execution.
- routes/ for API endpoints using standard RESTful naming (/api/...).
- middlewares/ for JWT validation & role checking.

3. Follow Vue 3 Composition API (<script setup>):

- Use Axios for API calls.
- Strictly follow the Design System colors: Primary #EF4444, Secondary #38BDF8, Tertiary #F59E0B, Neutral Background #0F172A.
- Apply typography font families: Plus Jakarta Sans for titles/headings and Inter for body content.
- Handle main product thumbnail retrieval using product_images.is_primary = 1.

4. Ensure all user-facing text and interface labels are written in Vietnamese.
