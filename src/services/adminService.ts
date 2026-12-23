import { apiFetch } from './api';
import type {
  AdminMenuVariantRow,
  ComboItemDTO,
  CreateMenuItemRequest,
  IngredientDTO,
  IngredientRequest,
  MenuCategoryOption,
  RecipeItemDTO,
  RecipeItemRequest,
  StockMovementDTO,
  StockMovementRequest,
  UpdateVariantPriceRequest,
} from '../types/admin';

interface ApiMenuItemAdminDTO {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  isVeggie: boolean;
  isCombo: boolean;
  displayOrder: number;
  active: boolean;
  variants: {
    id: number;
    menuItemId: number;
    label: string;
    price: number;
    displayOrder: number;
    active: boolean;
    recipeItems?: RecipeItemDTO[];
    comboItems?: ComboItemDTO[];
  }[];
}

export const fetchIngredients = async (onlyActive = false): Promise<IngredientDTO[]> => {
  const data = await apiFetch<IngredientDTO[]>(
    `/v1/ingredients?onlyActive=${onlyActive ? 'true' : 'false'}`
  );
  return data.map((i) => ({
    ...i,
    currentStock: Number(i.currentStock),
    minStockAlert: Number(i.minStockAlert),
    unitCost: Number(i.unitCost),
  }));
};

export const createIngredient = async (payload: IngredientRequest): Promise<IngredientDTO> => {
  const created = await apiFetch<IngredientDTO>('/v1/ingredients', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return {
    ...created,
    currentStock: Number(created.currentStock),
    minStockAlert: Number(created.minStockAlert),
    unitCost: Number(created.unitCost),
  };
};

export const updateIngredient = async (
  id: number,
  payload: IngredientRequest
): Promise<IngredientDTO> => {
  const updated = await apiFetch<IngredientDTO>(`/v1/ingredients/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return {
    ...updated,
    currentStock: Number(updated.currentStock),
    minStockAlert: Number(updated.minStockAlert),
    unitCost: Number(updated.unitCost),
  };
};

export const registerIngredientStockMovement = async (
  ingredientId: number,
  payload: StockMovementRequest
): Promise<StockMovementDTO> => {
  const saved = await apiFetch<StockMovementDTO>(
    `/v1/ingredients/${ingredientId}/stock-movements`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return {
    ...saved,
    quantityDelta: Number(saved.quantityDelta),
  };
};

export const fetchIngredientStockMovements = async (
  ingredientId: number
): Promise<StockMovementDTO[]> => {
  const rows = await apiFetch<StockMovementDTO[]>(
    `/v1/ingredients/${ingredientId}/stock-movements`
  );
  return rows.map((m) => ({
    ...m,
    quantityDelta: Number(m.quantityDelta),
  }));
};

export const fetchAdminMenuVariants = async (): Promise<AdminMenuVariantRow[]> => {
  const items = await apiFetch<ApiMenuItemAdminDTO[]>('/v1/menu-items?onlyActive=false');
  const rows: AdminMenuVariantRow[] = [];

  items.forEach((item) => {
    item.variants.forEach((variant) => {
      rows.push({
        variantId: variant.id,
        menuItemId: item.id,
        categoryId: item.categoryId,
        categoryName: item.categoryName,
        productName: item.name,
        variantLabel: variant.label,
        price: Number(variant.price),
        displayOrder: variant.displayOrder,
        isVeggie: item.isVeggie,
        isCombo: item.isCombo,
        active: item.active && variant.active,
        recipeItems: (variant.recipeItems ?? []).map((r) => ({
          ...r,
          quantityRequired: Number(r.quantityRequired),
        })),
        comboItems: variant.comboItems ?? [],
      });
    });
  });

  return rows;
};

export const updateMenuVariantPrice = async (
  variantId: number,
  payload: UpdateVariantPriceRequest
): Promise<void> => {
  await apiFetch(`/v1/variants/${variantId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const replaceVariantRecipe = async (
  variantId: number,
  items: RecipeItemRequest[]
): Promise<RecipeItemDTO[]> => {
  const saved = await apiFetch<RecipeItemDTO[]>(`/v1/variants/${variantId}/recipe`, {
    method: 'PUT',
    body: JSON.stringify(items),
  });
  return saved.map((r) => ({
    ...r,
    quantityRequired: Number(r.quantityRequired),
  }));
};

interface ApiMenuCatalogResponse {
  categories: {
    id: number;
    name: string;
  }[];
}

export const fetchMenuCategories = async (): Promise<MenuCategoryOption[]> => {
  const catalog = await apiFetch<ApiMenuCatalogResponse>('/v1/menu');
  return (catalog.categories ?? []).map((c) => ({ id: c.id, name: c.name }));
};

export const createMenuItem = async (
  payload: CreateMenuItemRequest
): Promise<ApiMenuItemAdminDTO> => {
  return apiFetch<ApiMenuItemAdminDTO>('/v1/menu-items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};
