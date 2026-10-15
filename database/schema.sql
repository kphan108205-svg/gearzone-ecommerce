-- =============================================================================
-- GEARZONE E-COMMERCE DATABASE SCHEMA (MySQL 8.x)
-- Modeled based on SYSTEM_CONTEXT.md (19 Tables - Strict 3NF)
-- Character Set: utf8mb4, Collation: utf8mb4_unicode_ci, Storage Engine: InnoDB
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `gearzone_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `gearzone_db`;

SET NAMES utf8mb4;
-- This schema is intentionally non-destructive.  Use a separate, explicit
-- development reset script when tables and their data must be removed.

-- =============================================================================
-- 1. INDEPENDENT LOOKUP & AUTH CONFIGURATION TABLES
-- =============================================================================

-- Table 1: roles
CREATE TABLE `roles` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_name` (`name`),
  KEY `idx_roles_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='User roles (Admin, Manager, Staff, etc.)';

-- Table 2: categories
CREATE TABLE `categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Product categories (strictly 1-N product mapping, no circular recursion)';

-- Table 3: brands
CREATE TABLE `brands` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `logo` VARCHAR(255) NULL DEFAULT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_brands_slug` (`slug`),
  KEY `idx_brands_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Hardware & gaming brands (Asus, MSI, Corsair, etc.)';

-- Table 4: suppliers
CREATE TABLE `suppliers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(100) NULL DEFAULT NULL,
  `phone` VARCHAR(20) NULL DEFAULT NULL,
  `address` VARCHAR(255) NULL DEFAULT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_suppliers_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Inventory and component suppliers';

-- Table 5: payment_methods
CREATE TABLE `payment_methods` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
	UNIQUE KEY `uq_payment_methods_name` (`name`),
  KEY `idx_payment_methods_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Payment options (COD, VNPAY, MoMo, Bank Transfer)';

-- Table 6: coupons
CREATE TABLE `coupons` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `discount_type` ENUM('percentage', 'fixed_amount') NOT NULL DEFAULT 'fixed_amount' COMMENT 'percentage: %, fixed_amount: direct VND discount',
  `discount_value` DECIMAL(12, 2) NOT NULL COMMENT 'Percentage value or absolute discount amount',
  `min_order_value` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'Minimum order subtotal to apply',
  `max_discount_amount` DECIMAL(12, 2) NULL DEFAULT NULL COMMENT 'Upper limit for percentage discounts',
  `usage_limit` INT NOT NULL DEFAULT 0 COMMENT '0: unlimited, >0: maximum usages',
  `used_count` INT NOT NULL DEFAULT 0,
  `start_date` DATETIME NOT NULL,
  `end_date` DATETIME NOT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive/expired',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_coupons_code` (`code`),
  KEY `idx_coupons_status_dates` (`status`, `start_date`, `end_date`),
  CONSTRAINT `chk_coupons_values` CHECK (
    `discount_value` >= 0
    AND (`discount_type` <> 'percentage' OR `discount_value` <= 100)
    AND `min_order_value` >= 0
    AND (`max_discount_amount` IS NULL OR `max_discount_amount` >= 0)
    AND `used_count` >= 0
    AND (`usage_limit` = 0 OR `used_count` <= `usage_limit`)
    AND `start_date` < `end_date`
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Discount vouchers and coupon codes';

-- Table 7: users
CREATE TABLE `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NULL DEFAULT NULL COMMENT 'Null if registered via third-party OAuth provider',
  `phone` VARCHAR(20) NULL DEFAULT NULL,
  `gender` ENUM('male', 'female') NULL DEFAULT NULL,
  `birthday` DATE NULL DEFAULT NULL,
  `provider` VARCHAR(50) NOT NULL DEFAULT 'local' COMMENT 'OAuth provider: local, google, facebook',
  `provider_id` VARCHAR(100) NULL DEFAULT NULL COMMENT 'OAuth identifier from third-party provider',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: locked',
  `reset_token` VARCHAR(255) NULL DEFAULT NULL,
  `reset_token_expires` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
	UNIQUE KEY `uq_users_provider_account` (`provider`, `provider_id`),
  UNIQUE KEY `uq_users_reset_token` (`reset_token`),
  KEY `idx_users_phone` (`phone`),
  KEY `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Customer accounts';

-- =============================================================================
-- 2. STAFFS & USER PROFILE SUBSIDIARY TABLES
-- =============================================================================

-- Table 8: staffs
CREATE TABLE `staffs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` BIGINT UNSIGNED NOT NULL,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(20) NULL DEFAULT NULL,
  `gender` ENUM('male', 'female') NULL DEFAULT NULL,
  `date_of_birth` DATE NULL DEFAULT NULL,
  `address` VARCHAR(255) NULL DEFAULT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: locked',
  `reset_token` VARCHAR(255) NULL DEFAULT NULL,
  `reset_token_expires` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_staffs_email` (`email`),
	UNIQUE KEY `uq_staffs_reset_token` (`reset_token`),
  KEY `idx_staffs_role_id` (`role_id`),
  KEY `idx_staffs_status` (`status`),
  CONSTRAINT `fk_staffs_role_id` FOREIGN KEY (`role_id`)
    REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Internal administrators and store operators';

-- Table 9: user_addresses
CREATE TABLE `user_addresses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `recipient_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `address_detail` VARCHAR(255) NOT NULL,
  `is_default` TINYINT NOT NULL DEFAULT 0 COMMENT '1: default address, 0: secondary',
  `default_user_id` BIGINT UNSIGNED GENERATED ALWAYS AS (
    IF(`is_default` = 1, `user_id`, NULL)
  ) VIRTUAL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_addresses_user_id` (`user_id`),
  UNIQUE KEY `uq_user_addresses_one_default` (`default_user_id`),
  CONSTRAINT `chk_user_addresses_is_default` CHECK (`is_default` IN (0, 1)),
  CONSTRAINT `fk_user_addresses_user_id` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Saved delivery addresses for customer checkout';

-- =============================================================================
-- 3. PRODUCT CATALOG TABLES
-- =============================================================================

-- Table 10: products
CREATE TABLE `products` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` BIGINT UNSIGNED NOT NULL,
  `brand_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `original_price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'Current sale price',
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `description` LONGTEXT NULL COMMENT 'Rich HTML feature description',
  `specifications` JSON NULL COMMENT 'Dynamic technical specs (RAM, SSD, GPU, etc.)',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: active, 0: inactive/hidden',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  KEY `idx_products_category_id` (`category_id`),
  KEY `idx_products_brand_id` (`brand_id`),
  KEY `idx_products_price` (`price`),
  KEY `idx_products_status` (`status`),
  KEY `idx_products_cat_brand_status` (`category_id`, `brand_id`, `status`),
  KEY `idx_products_category_status_price` (`category_id`, `status`, `price`),
  FULLTEXT KEY `idx_products_name_ft` (`name`),
  CONSTRAINT `chk_products_values` CHECK (
    `original_price` >= 0 AND `price` >= 0 AND `stock_quantity` >= 0
  ),
  CONSTRAINT `fk_products_category_id` FOREIGN KEY (`category_id`)
    REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_products_brand_id` FOREIGN KEY (`brand_id`)
    REFERENCES `brands` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Computer components and gaming gear catalog';

-- Table 11: product_images
CREATE TABLE `product_images` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `image_url` VARCHAR(255) NOT NULL,
  `is_primary` TINYINT NOT NULL DEFAULT 0 COMMENT '1: main thumbnail, 0: gallery image',
  `primary_product_id` BIGINT UNSIGNED GENERATED ALWAYS AS (
    IF(`is_primary` = 1, `product_id`, NULL)
  ) VIRTUAL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_images_product_primary` (`product_id`, `is_primary`),
  UNIQUE KEY `uq_product_images_one_primary` (`primary_product_id`),
  CONSTRAINT `chk_product_images_is_primary` CHECK (`is_primary` IN (0, 1)),
  CONSTRAINT `fk_product_images_product_id` FOREIGN KEY (`product_id`)
    REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Product gallery and primary thumbnail images';

-- =============================================================================
-- 4. INVENTORY MANAGEMENT TABLES
-- =============================================================================

-- Table 12: inventory_receipts
CREATE TABLE `inventory_receipts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `created_by` BIGINT UNSIGNED NOT NULL COMMENT 'Staff member who recorded receipt',
  `supplier_id` BIGINT UNSIGNED NOT NULL,
  `total_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `import_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `note` TEXT NULL DEFAULT NULL,
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: completed, 0: cancelled',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inv_receipts_supplier_id` (`supplier_id`),
  KEY `idx_inv_receipts_created_by` (`created_by`),
  KEY `idx_inv_receipts_import_date` (`import_date`),
  CONSTRAINT `chk_inventory_receipts_total_amount` CHECK (`total_amount` >= 0),
  CONSTRAINT `fk_inv_receipts_created_by` FOREIGN KEY (`created_by`)
    REFERENCES `staffs` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_inv_receipts_supplier_id` FOREIGN KEY (`supplier_id`)
    REFERENCES `suppliers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Goods receipt and inventory replenishment notes';

-- Table 13: inventory_receipt_details
CREATE TABLE `inventory_receipt_details` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `inventory_receipt_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `import_price` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
	UNIQUE KEY `uq_inv_receipt_details_product` (`inventory_receipt_id`, `product_id`),
  KEY `idx_inv_details_product_id` (`product_id`),
  CONSTRAINT `chk_inventory_receipt_details_values` CHECK (
    `quantity` > 0 AND `import_price` >= 0
  ),
  CONSTRAINT `fk_inv_details_receipt_id` FOREIGN KEY (`inventory_receipt_id`)
    REFERENCES `inventory_receipts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_inv_details_product_id` FOREIGN KEY (`product_id`)
    REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Line items of inventory goods receipts';

-- =============================================================================
-- 5. ORDERS & SALES TRANSACTION TABLES
-- =============================================================================

-- Table 14: orders
CREATE TABLE `orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `coupon_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `payment_method_id` BIGINT UNSIGNED NOT NULL,
  `processed_by` BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Staff member who processed the order',
  `total_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00 COMMENT 'Final amount: Subtotal - discount_amount',
  `discount_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'Discount sum from coupon and payment method',
	`shipping_fee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00 COMMENT 'Shipping fee: 0 if subtotal >= 5M, 40000 < 5M',
  `shipping_address` VARCHAR(500) NOT NULL,
  `order_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `delivery_date` DATETIME NULL DEFAULT NULL,
  `processed_at` DATETIME NULL DEFAULT NULL,
  `status` ENUM('pending', 'processing', 'shipping', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_orders_user_id` (`user_id`),
  KEY `idx_orders_coupon_id` (`coupon_id`),
  KEY `idx_orders_payment_method_id` (`payment_method_id`),
  KEY `idx_orders_processed_by` (`processed_by`),
  KEY `idx_orders_status` (`status`),
  KEY `idx_orders_order_date` (`order_date`),
  CONSTRAINT `chk_orders_amounts` CHECK (
    `total_amount` >= 0 AND `discount_amount` >= 0 AND `shipping_fee` >= 0
  ),
  CONSTRAINT `fk_orders_user_id` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_coupon_id` FOREIGN KEY (`coupon_id`)
    REFERENCES `coupons` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_payment_method_id` FOREIGN KEY (`payment_method_id`)
    REFERENCES `payment_methods` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_orders_processed_by` FOREIGN KEY (`processed_by`)
    REFERENCES `staffs` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Customer orders and checkout purchases';

-- Table 15: order_items
CREATE TABLE `order_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `price` DECIMAL(12, 2) NOT NULL COMMENT 'Unit price at the time of purchase',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
	UNIQUE KEY `uq_order_items_order_product` (`order_id`, `product_id`),
  KEY `idx_order_items_product_id` (`product_id`),
  CONSTRAINT `chk_order_items_values` CHECK (`quantity` > 0 AND `price` >= 0),
  CONSTRAINT `fk_order_items_order_id` FOREIGN KEY (`order_id`)
    REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_order_items_product_id` FOREIGN KEY (`product_id`)
    REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Order line items detailing purchased products';

-- =============================================================================
-- 6. CUSTOMER ENGAGEMENT & FEEDBACK TABLES
-- =============================================================================

-- Table 16: wishlists
CREATE TABLE `wishlists` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wishlists_user_product` (`user_id`, `product_id`),
  KEY `idx_wishlists_product_id` (`product_id`),
  CONSTRAINT `fk_wishlists_user_id` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_wishlists_product_id` FOREIGN KEY (`product_id`)
    REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Customer favorite and saved items';

-- Table 17: reviews
CREATE TABLE `reviews` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `content` TEXT NULL DEFAULT NULL,
  `rating` TINYINT NOT NULL COMMENT 'Rating score from 1 to 5 stars',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '1: approved/visible, 0: pending/hidden',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
	UNIQUE KEY `uq_reviews_user_product` (`user_id`, `product_id`),
  KEY `idx_reviews_product_status` (`product_id`, `status`),
  CONSTRAINT `chk_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5),
  CONSTRAINT `fk_reviews_user_id` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_product_id` FOREIGN KEY (`product_id`)
    REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Product ratings and reviews from customers';

-- =============================================================================
-- 7. LIVE CHAT & CUSTOMER SUPPORT TABLES
-- =============================================================================

-- Table 18: conversations
CREATE TABLE `conversations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `agent_id` BIGINT UNSIGNED NULL DEFAULT NULL COMMENT 'Staff member handling customer conversation',
  `status` ENUM('open', 'in_progress', 'closed') NOT NULL DEFAULT 'open',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_conversations_user_id` (`user_id`),
  KEY `idx_conversations_agent_id` (`agent_id`),
  KEY `idx_conversations_status` (`status`),
  CONSTRAINT `fk_conversations_user_id` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_conversations_agent_id` FOREIGN KEY (`agent_id`)
    REFERENCES `staffs` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Support chat sessions between users and store staff';

-- Table 19: messages
CREATE TABLE `messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` BIGINT UNSIGNED NOT NULL,
  `sender_type` ENUM('user', 'staff', 'system') NOT NULL,
  `sender_id` BIGINT UNSIGNED NOT NULL COMMENT 'Identifier matching users.id or staffs.id or 0 for system',
  `message` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_messages_conversation_created` (`conversation_id`, `created_at`),
  CONSTRAINT `fk_messages_conversation_id` FOREIGN KEY (`conversation_id`)
    REFERENCES `conversations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Individual messages exchanged in a conversation';

-- =============================================================================
-- END OF SCHEMA
-- =============================================================================
