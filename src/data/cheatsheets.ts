import type { CheatsheetSection } from '@/types';

export const CHEATSHEETS: CheatsheetSection[] = [
  {
    chapterId: 1,
    title: 'Database Fundamentals',
    summary: 'Schema definitions, primary keys, and foreign-key relationships.',
    items: [
      { syntax: 'CREATE TABLE t (id INTEGER PRIMARY KEY, ...)', description: 'Defines a table shape and row identifier.', example: 'CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL);' },
      { syntax: 'FOREIGN KEY (col) REFERENCES other(id)', description: 'Enforces valid cross-table links.', example: 'FOREIGN KEY (customer_id) REFERENCES customers(id)' },
      { syntax: 'PRAGMA foreign_keys = ON;', description: 'Enables referential integrity enforcement in SQLite.', example: 'PRAGMA foreign_keys = ON;' },
    ],
  },
  {
    chapterId: 2,
    title: 'SELECT Queries',
    summary: 'Choose columns, rename fields, compute values, and deduplicate.',
    items: [
      { syntax: 'SELECT col1, col2 FROM t', description: 'Projects only required columns.', example: 'SELECT name, price FROM products;' },
      { syntax: 'expr AS alias', description: 'Renames an expression or column in output.', example: 'SELECT price * stock AS inventory_value FROM products;' },
      { syntax: 'SELECT DISTINCT col FROM t', description: 'Returns unique combinations.', example: 'SELECT DISTINCT category FROM products;' },
      { syntax: 'CASE WHEN cond THEN a ELSE b END', description: 'Inline conditional labeling.', example: "CASE WHEN stock = 0 THEN 'Out' ELSE 'In' END" },
    ],
  },
  {
    chapterId: 3,
    title: 'Filtering & Sorting',
    summary: 'Predicates, NULL safety, ordering, and result slicing.',
    items: [
      { syntax: 'WHERE a = 1 AND (b = 2 OR c = 3)', description: 'Group ORs with parentheses alongside AND.', example: "WHERE (category = 'Decor' OR category = 'Kitchen') AND price < 60" },
      { syntax: 'WHERE col IS NULL', description: 'Tests missing values (never = NULL).', example: 'SELECT name FROM customers WHERE tier IS NULL;' },
      { syntax: 'COALESCE(val, fallback)', description: 'Replaces NULL with a default value.', example: "SELECT COALESCE(tier, 'Unassigned') FROM customers;" },
      { syntax: 'ORDER BY col DESC LIMIT n OFFSET m', description: 'Deterministic pagination with tie-breaker.', example: 'SELECT * FROM products ORDER BY price DESC, id ASC LIMIT 3;' },
    ],
  },
  {
    chapterId: 4,
    title: 'SQL Joins',
    summary: 'Combine rows across normalized tables.',
    items: [
      { syntax: 'INNER JOIN b ON a.id = b.a_id', description: 'Keeps only matched pairs from both sides.', example: 'FROM customers c INNER JOIN orders o ON c.id = o.customer_id' },
      { syntax: 'LEFT JOIN b ON ...', description: 'Keeps every left row; fills unmatched right cols with NULL.', example: 'FROM customers c LEFT JOIN orders o ON c.id = o.customer_id' },
      { syntax: 'LEFT JOIN b ON ... WHERE b.id IS NULL', description: 'Anti-join to find unmatched left rows.', example: 'FROM products p LEFT JOIN order_items oi ON p.id = oi.product_id WHERE oi.id IS NULL' },
      { syntax: 'FROM t a JOIN t b ON a.mgr = b.id', description: 'Self-join using two table aliases.', example: 'FROM employees e LEFT JOIN employees m ON e.manager_id = m.id' },
    ],
  },
  {
    chapterId: 5,
    title: 'Aggregation',
    summary: 'Bucket rows and compute KPI summaries.',
    items: [
      { syntax: 'COUNT(*) vs COUNT(col)', description: 'COUNT(*) counts NULL rows; COUNT(col) skips NULLs.', example: 'SELECT COUNT(*), COUNT(tier) FROM customers;' },
      { syntax: 'GROUP BY col', description: 'Combines rows sharing the same key.', example: 'SELECT category, AVG(price) FROM products GROUP BY category;' },
      { syntax: 'HAVING agg_cond', description: 'Filters groups after aggregation (unlike WHERE).', example: 'HAVING SUM(total_amount) > 250' },
    ],
  },
  {
    chapterId: 6,
    title: 'Subqueries, CTEs & Sets',
    summary: 'Compose readable multi-step queries and hierarchies.',
    items: [
      { syntax: 'WHERE EXISTS (SELECT 1 FROM ...)', description: 'Fast semi-join existence check.', example: 'WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)' },
      { syntax: 'WITH name AS (SELECT ...) SELECT ...', description: 'Reusable top-to-bottom query step.', example: "WITH active AS (SELECT * FROM orders WHERE status != 'cancelled') SELECT * FROM active;" },
      { syntax: 'WITH RECURSIVE tree AS (... UNION ALL ...)', description: 'Walk parent-child hierarchies.', example: 'Anchor (manager_id IS NULL) UNION ALL recursive join' },
      { syntax: 'UNION / INTERSECT / EXCEPT', description: 'Combine, overlap, or subtract matching result sets.', example: 'SELECT id FROM products EXCEPT SELECT product_id FROM order_items;' },
    ],
  },
  {
    chapterId: 7,
    title: 'Window Functions',
    summary: 'Compute analytics across neighbors while preserving rows.',
    items: [
      { syntax: 'fn() OVER (PARTITION BY col ORDER BY x)', description: 'Runs per bucket without collapsing rows.', example: 'AVG(price) OVER (PARTITION BY category)' },
      { syntax: 'ROW_NUMBER() / RANK() / DENSE_RANK()', description: 'Assign rankings (unique vs gaps vs dense).', example: 'ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC)' },
      { syntax: 'LAG(col) / LEAD(col)', description: 'Read previous or next row in partition.', example: 'total_amount - LAG(total_amount) OVER (ORDER BY order_date)' },
    ],
  },
  {
    chapterId: 8,
    title: 'Indexes & Performance',
    summary: 'Make lookups logarithmic and audit query execution plans.',
    items: [
      { syntax: 'CREATE INDEX idx_name ON t(col1, col2)', description: 'Composite B-tree following leftmost-prefix rule.', example: 'CREATE INDEX idx_orders_status_date ON orders(status, order_date);' },
      { syntax: 'EXPLAIN QUERY PLAN SELECT ...', description: 'Shows SCAN (full read) vs SEARCH USING INDEX.', example: 'EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 1;' },
    ],
  },
  {
    chapterId: 9,
    title: 'Transactions & Design',
    summary: 'Safe writes, ACID guarantees, and normalized schemas.',
    items: [
      { syntax: 'BEGIN; ... COMMIT; / ROLLBACK;', description: 'Groups writes atomically.', example: 'BEGIN TRANSACTION; UPDATE ...; COMMIT;' },
      { syntax: 'CHECK / UNIQUE / NOT NULL', description: 'Declarative data integrity constraints.', example: 'price INTEGER NOT NULL CHECK (price >= 0)' },
      { syntax: 'Logical SQL Order', description: 'Execution sequence differs from written sequence.', example: 'FROM → JOIN → WHERE → GROUP BY → HAVING → WINDOW → SELECT → DISTINCT → ORDER BY → LIMIT' },
    ],
  },
];
