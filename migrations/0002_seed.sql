-- Seed default settings and sample own products (safe to run once; uses INSERT OR IGNORE where possible)
INSERT OR IGNORE INTO settings(key,value,updated_at) VALUES
('business_email','bazarzroort@gmail.com',datetime('now')),
('brand_name','Bazar Zroort',datetime('now')),
('tagline','Har Zaroorat, Ek Hi Jagah',datetime('now')),
('default_profit_percent','20',datetime('now')),
('currency','PKR',datetime('now')),
('hhc_base_url','https://api.hhcdropshipping.com/api',datetime('now')),
('hhc_test_mode','1',datetime('now')),
('order_prefix','BZ',datetime('now')),
('delivery_note','Delivery charges are calculated at checkout based on your city and shipment type.',datetime('now')),
('phone','',datetime('now')),
('whatsapp','',datetime('now')),
('address','',datetime('now'));

INSERT OR IGNORE INTO categories(id,name,slug,description,sort_order,is_active,created_at,updated_at) VALUES
(1,'Electronics','electronics','Electronics and gadgets',1,1,datetime('now'),datetime('now')),
(2,'Accessories','accessories','Useful accessories',2,1,datetime('now'),datetime('now')),
(3,'Fashion','fashion','Fashion and everyday carry',3,1,datetime('now'),datetime('now')),
(4,'Home & Living','home-living','Home essentials',4,1,datetime('now'),datetime('now'));

-- Sample OWN products (clearly own products, not HHC). Prices are example retail prices set by admin.
INSERT OR IGNORE INTO products(id,bz_code,source_type,original_hhc_id,name,slug,description,short_description,category_id,supplier_cost,profit_percent,profit_amount,selling_price,discount_price,stock_qty,in_stock,is_active,is_featured,image_url,images_json,created_at,updated_at)
VALUES
(1,'BZ-10001','own',NULL,'Wireless Earbuds','wireless-earbuds','Quality wireless earbuds for everyday use. Comfortable fit and clear sound. (Sample own product — edit or replace from Admin Panel.)','Quality sound for everyday use.',1,0,0,0,2499,NULL,50,1,1,1,'','[]',datetime('now'),datetime('now')),
(2,'BZ-10002','own',NULL,'Smart Watch','smart-watch','Smart watch for daily activity tracking and notifications. (Sample own product — edit or replace from Admin Panel.)','Track your day with style.',1,0,0,0,3999,NULL,30,1,1,1,'','[]',datetime('now'),datetime('now')),
(3,'BZ-10003','own',NULL,'LED Ring Light','led-ring-light','LED ring light for content creators, video calls and product photos. (Sample own product — edit or replace from Admin Panel.)','Perfect for content creators.',2,0,0,0,1850,NULL,40,1,1,1,'','[]',datetime('now'),datetime('now')),
(4,'BZ-10004','own',NULL,'Everyday Carry Bag','everyday-carry-bag','Durable everyday carry bag with practical storage. (Sample own product — edit or replace from Admin Panel.)','Durable, stylish, practical.',3,0,0,0,2200,NULL,25,1,1,1,'','[]',datetime('now'),datetime('now'));

INSERT OR IGNORE INTO product_code_map(id,bz_code,source_type,original_hhc_id,product_id,created_at) VALUES
(1,'BZ-10001','own',NULL,1,datetime('now')),
(2,'BZ-10002','own',NULL,2,datetime('now')),
(3,'BZ-10003','own',NULL,3,datetime('now')),
(4,'BZ-10004','own',NULL,4,datetime('now'));

-- Default shipping rules (editable in Admin). These are example defaults, NOT HHC-fixed charges.
INSERT OR IGNORE INTO shipping_rules(id,name,city,shipment_type,charge_amount,fulfilment_amount,tax_amount,other_amount,is_active,priority,notes,created_at,updated_at) VALUES
(1,'Default Regular Delivery',NULL,'regular',250,0,0,0,1,10,'Default regular delivery charge (edit in Admin).',datetime('now'),datetime('now')),
(2,'Default Bulky Delivery',NULL,'bulky',500,0,0,0,1,10,'Default bulky delivery charge (edit in Admin).',datetime('now'),datetime('now'));

-- Default homepage sections
INSERT OR IGNORE INTO homepage_sections(section_key,title,subtitle,content_json,is_active,updated_at) VALUES
('hero','Har Zaroorat, Ek Hi Jagah','Shop products and grow your business with Bazar Zroort.','{"buttonText":"Shop Now","buttonLink":"/shop.html"}',1,datetime('now')),
('about_short','About Bazar Zroort','Your trusted all-in-one online business platform.','{"text":"Bazar Zroort brings shopping, digital services, AI tools, apps, courses and business solutions together in one place."}',1,datetime('now'));
