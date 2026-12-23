export type UnitOfMeasure = 'UNIT' | 'GRAM' | 'MILLILITER';

export type StockMovementType =
  | 'SALE_DEDUCTION'
  | 'RESTOCK'
  | 'ORDER_CANCEL_RETURN'
  | 'ADJUSTMENT';

export interface IngredientDTO {
  id: number;
  name: string;
  unitOfMeasure: UnitOfMeasure;
  currentStock: number;
  minStockAlert: number;
  unitCost: number;
  lowStock: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IngredientRequest {
  name: string;
  unitOfMeasure: UnitOfMeasure;
  initialStock?: number;
  minStockAlert: number;
  unitCost: number;
  active?: boolean;
}

export interface StockMovementRequest {
  movementType: 'RESTOCK' | 'ADJUSTMENT';
  quantityDelta: number;
  notes?: string;
}

export interface StockMovementDTO {
  id: number;
  ingredientId: number;
  ingredientName: string;
  unitOfMeasure: UnitOfMeasure;
  orderId: number | null;
  orderNumber: number | null;
  movementType: StockMovementType;
  quantityDelta: number;
  notes: string | null;
  createdAt: string;
}

export interface RecipeItemDTO {
  id: number;
  variantId: number;
  ingredientId: number;
  ingredientName: string;
  unitOfMeasure: UnitOfMeasure;
  quantityRequired: number;
}

export interface RecipeItemRequest {
  ingredientId: number;
  quantityRequired: number;
}

export interface ComboItemDTO {
  id: number;
  comboVariantId: number;
  componentVariantId: number;
  componentProductName: string;
  componentVariantLabel: string;
  quantity: number;
}

export interface AdminMenuVariantRow {
  variantId: number;
  menuItemId: number;
  categoryId: number;
  categoryName: string;
  productName: string;
  variantLabel: string;
  price: number;
  displayOrder: number;
  isVeggie: boolean;
  isCombo: boolean;
  active: boolean;
  recipeItems: RecipeItemDTO[];
  comboItems: ComboItemDTO[];
}

export interface UpdateVariantPriceRequest {
  label: string;
  price: number;
  displayOrder: number;
  active: boolean;
}

export interface MenuCategoryOption {
  id: number;
  name: string;
}

export interface CreateMenuVariantRequest {
  label: string;
  price: number;
  displayOrder?: number;
  active?: boolean;
}

export interface CreateMenuItemRequest {
  categoryId: number;
  name: string;
  description?: string;
  veggie?: boolean;
  combo?: boolean;
  displayOrder?: number;
  active?: boolean;
  variants: CreateMenuVariantRequest[];
}

export const UNIT_LABELS: Record<UnitOfMeasure, string> = {
  UNIT: 'Unidades',
  GRAM: 'Gramos (g)',
  MILLILITER: 'Mililitros (ml)',
};

export const UNIT_SHORT_LABELS: Record<UnitOfMeasure, string> = {
  UNIT: 'u',
  GRAM: 'g',
  MILLILITER: 'ml',
};

export const STOCK_MOVEMENT_LABELS: Record<StockMovementType, string> = {
  SALE_DEDUCTION: 'Descuento por venta',
  RESTOCK: 'Ingreso de stock',
  ORDER_CANCEL_RETURN: 'Devolución por anulación',
  ADJUSTMENT: 'Ajuste manual',
};
