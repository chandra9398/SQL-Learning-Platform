export const ECOMMERCE_DATASET_A = `
PRAGMA foreign_keys = ON;

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  rating REAL NOT NULL CHECK (rating >= 0 AND rating <= 5),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);

CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL,
  tier TEXT
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TEXT NOT NULL,
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  status TEXT NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  manager_id INTEGER,
  FOREIGN KEY (manager_id) REFERENCES employees(id)
);

CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_status_date ON orders(status, order_date);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

INSERT INTO products (id, name, category, price, rating, stock) VALUES
  (1, 'Lamp',   'Lighting',  42,  4.6, 18),
  (2, 'Desk',   'Furniture', 145, 4.8, 7),
  (3, 'Chair',  'Furniture', 85,  4.1, 14),
  (4, 'Mug',    'Kitchen',   14,  4.9, 40),
  (5, 'Rug',    'Decor',     68,  3.9, 9),
  (6, 'Shelf',  'Furniture', 96,  4.3, 11),
  (7, 'Kettle', 'Kitchen',   54,  4.7, 0),
  (8, 'Vase',   'Decor',     32,  4.4, 22);

INSERT INTO customers (id, name, email, city, tier) VALUES
  (1, 'Maya',  'maya@shop.app',  'Austin',  'Plus'),
  (2, 'Noah',  'noah@shop.app',  'Seattle', 'Standard'),
  (3, 'Priya', 'priya@shop.app', 'Austin',  'Plus'),
  (4, 'Liam',  'liam@shop.app',  'Denver',  'Standard'),
  (5, 'Sofia', 'sofia@shop.app', 'Chicago', NULL),
  (6, 'Ethan', 'ethan@shop.app', 'Seattle', 'Plus');

INSERT INTO orders (id, customer_id, order_date, total_amount, status) VALUES
  (101, 1, '2026-01-08', 70,  'shipped'),
  (102, 2, '2026-01-14', 145, 'paid'),
  (103, 1, '2026-01-27', 170, 'shipped'),
  (104, 3, '2026-02-05', 164, 'shipped'),
  (105, 4, '2026-02-12', 54,  'cancelled'),
  (106, 3, '2026-02-24', 187, 'paid'),
  (107, 6, '2026-03-03', 113, 'shipped'),
  (108, 1, '2026-03-14', 122, 'pending'),
  (109, 2, '2026-03-22', 84,  'pending');

INSERT INTO order_items (id, order_id, product_id, quantity) VALUES
  (1,  101, 1, 1),
  (2,  101, 4, 2),
  (3,  102, 2, 1),
  (4,  103, 3, 2),
  (5,  104, 6, 1),
  (6,  104, 5, 1),
  (7,  105, 7, 1),
  (8,  106, 2, 1),
  (9,  106, 1, 1),
  (10, 107, 3, 1),
  (11, 107, 4, 2),
  (12, 108, 7, 1),
  (13, 108, 5, 1),
  (14, 109, 1, 2);

INSERT INTO employees (id, name, role, manager_id) VALUES
  (1, 'Elena',  'CEO',           NULL),
  (2, 'Marcus', 'VP Ops',        1),
  (3, 'Hannah', 'VP Tech',       1),
  (4, 'Owen',   'Support Lead',  2),
  (5, 'Nadia',  'Data Engineer', 3);
`;

/**
 * Hidden Dataset B adds extra products, customers, and orders so hardcoded
 * literal SELECT outputs fail server-side practical SQL evaluation.
 */
export const ECOMMERCE_DATASET_B = `
${ECOMMERCE_DATASET_A}

INSERT INTO products (id, name, category, price, rating, stock) VALUES
  (9,  'Stool',   'Furniture', 190, 4.95, 5),
  (10, 'Lantern', 'Lighting',  78,  4.2,  0),
  (11, 'Mirror',  'Decor',     110, 4.5,  6);

INSERT INTO customers (id, name, email, city, tier) VALUES
  (7, 'Aarav', 'aarav@shop.app', 'Boston', 'Plus'),
  (8, 'Chloe', 'chloe@shop.app', 'Miami',  NULL);

INSERT INTO orders (id, customer_id, order_date, total_amount, status) VALUES
  (110, 7, '2026-04-01', 190, 'shipped'),
  (111, 7, '2026-04-04', 78,  'paid'),
  (112, 7, '2026-04-09', 110, 'shipped'),
  (113, 2, '2026-04-12', 110, 'shipped');

INSERT INTO order_items (id, order_id, product_id, quantity) VALUES
  (15, 110, 9,  1),
  (16, 111, 10, 1),
  (17, 112, 11, 1),
  (18, 113, 11, 1);
`;
