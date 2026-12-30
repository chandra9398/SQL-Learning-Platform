import type { TableSchema } from '@/types';

export const ECOMMERCE_SCHEMA_NAME = 'ecommerce';

export const ECOMMERCE_TABLES: TableSchema[] = [
  {
    id: 1,
    name: 'products',
    tone: 'a',
    label: 'Products Catalog',
    description: 'Every item sold by the storefront, including category, unit price, rating, and inventory stock.',
    rowCount: 8,
    position: { x: 40, y: 40 },
    columns: [
      { name: 'id', type: 'INTEGER', primaryKey: true, nullable: false, description: 'Unique product identifier' },
      { name: 'name', type: 'TEXT', nullable: false, description: 'Display name shown on storefront tiles' },
      { name: 'category', type: 'TEXT', nullable: false, description: 'Merchandising category (Lighting, Furniture, Kitchen, Decor)' },
      { name: 'price', type: 'INTEGER', nullable: false, description: 'Unit price in whole USD' },
      { name: 'rating', type: 'REAL', nullable: false, description: 'Average customer review score (1.0–5.0)' },
      { name: 'stock', type: 'INTEGER', nullable: false, description: 'Available units in warehouse (0 = out of stock)' },
    ],
  },
  {
    id: 2,
    name: 'customers',
    tone: 'a',
    label: 'Customers',
    description: 'Registered buyers and their city, email, and membership tier (NULL means no tier chosen yet).',
    rowCount: 6,
    position: { x: 40, y: 410 },
    columns: [
      { name: 'id', type: 'INTEGER', primaryKey: true, nullable: false, description: 'Unique customer identifier' },
      { name: 'name', type: 'TEXT', nullable: false, description: 'Customer first name' },
      { name: 'email', type: 'TEXT', nullable: false, unique: true, description: 'Unique contact email address' },
      { name: 'city', type: 'TEXT', nullable: false, description: 'Shipping city' },
      { name: 'tier', type: 'TEXT', nullable: true, description: 'Membership tier: Plus, Standard, or NULL' },
    ],
  },
  {
    id: 3,
    name: 'orders',
    tone: 'b',
    label: 'Customer Orders',
    description: 'Purchase headers linked to customers. Total amount matches the sum of associated order_items.',
    rowCount: 9,
    position: { x: 540, y: 380 },
    columns: [
      { name: 'id', type: 'INTEGER', primaryKey: true, nullable: false, description: 'Order number (101–109)' },
      {
        name: 'customer_id',
        type: 'INTEGER',
        nullable: false,
        foreignKey: { table: 'customers', column: 'id', colorIndex: 0 },
        description: 'References customers.id',
      },
      { name: 'order_date', type: 'TEXT', nullable: false, description: 'ISO purchase date (YYYY-MM-DD)' },
      { name: 'total_amount', type: 'INTEGER', nullable: false, description: 'Order total in USD' },
      { name: 'status', type: 'TEXT', nullable: false, description: 'Fulfillment status: paid, shipped, pending, cancelled' },
    ],
  },
  {
    id: 4,
    name: 'order_items',
    tone: 'c',
    label: 'Order Line Items',
    description: 'Junction table connecting each order to one or more products with quantities (many-to-many).',
    rowCount: 14,
    position: { x: 540, y: 40 },
    columns: [
      { name: 'id', type: 'INTEGER', primaryKey: true, nullable: false, description: 'Line item identifier' },
      {
        name: 'order_id',
        type: 'INTEGER',
        nullable: false,
        foreignKey: { table: 'orders', column: 'id', colorIndex: 1 },
        description: 'References orders.id',
      },
      {
        name: 'product_id',
        type: 'INTEGER',
        nullable: false,
        foreignKey: { table: 'products', column: 'id', colorIndex: 2 },
        description: 'References products.id',
      },
      { name: 'quantity', type: 'INTEGER', nullable: false, description: 'Units purchased on this line' },
    ],
  },
  {
    id: 5,
    name: 'employees',
    tone: 'b',
    label: 'Team Directory',
    description: 'Self-referencing staff table modeling manager hierarchies for self-joins and recursive CTEs.',
    rowCount: 5,
    position: { x: 960, y: 210 },
    columns: [
      { name: 'id', type: 'INTEGER', primaryKey: true, nullable: false, description: 'Employee identifier' },
      { name: 'name', type: 'TEXT', nullable: false, description: 'Employee name' },
      { name: 'role', type: 'TEXT', nullable: false, description: 'Job title' },
      {
        name: 'manager_id',
        type: 'INTEGER',
        nullable: true,
        foreignKey: { table: 'employees', column: 'id', colorIndex: 3 },
        description: 'Self-reference to employees.id (NULL for CEO)',
      },
    ],
  },
];

export const SCHEMA_BY_NAME: Record<string, TableSchema> = Object.fromEntries(
  ECOMMERCE_TABLES.map((t) => [t.name, t]),
);

export const SCHEMA_BY_ID: Record<number, TableSchema> = Object.fromEntries(
  ECOMMERCE_TABLES.map((t) => [t.id, t]),
);

export interface TableRelationship {
  id: string;
  fromTable: string;
  fromCol: string;
  toTable: string;
  toCol: string;
  cardinality: string;
  colorIndex: number;
}

export const ECOMMERCE_RELATIONSHIPS: TableRelationship[] = [
  {
    id: 'orders-customers',
    fromTable: 'orders',
    fromCol: 'customer_id',
    toTable: 'customers',
    toCol: 'id',
    cardinality: 'N : 1',
    colorIndex: 0,
  },
  {
    id: 'items-orders',
    fromTable: 'order_items',
    fromCol: 'order_id',
    toTable: 'orders',
    toCol: 'id',
    cardinality: 'N : 1',
    colorIndex: 1,
  },
  {
    id: 'items-products',
    fromTable: 'order_items',
    fromCol: 'product_id',
    toTable: 'products',
    toCol: 'id',
    cardinality: 'N : 1',
    colorIndex: 2,
  },
  {
    id: 'employees-self',
    fromTable: 'employees',
    fromCol: 'manager_id',
    toTable: 'employees',
    toCol: 'id',
    cardinality: 'N : 1',
    colorIndex: 3,
  },
];

export const FK_COLORS = ['#8b7cf6', '#e9a92a', '#4c8ef5', '#e563a0', '#3fae6e', '#8a8f98'];
