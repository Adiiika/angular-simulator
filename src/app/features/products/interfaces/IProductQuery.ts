import { ProductSortField } from '../enums/ProductSortField';
import { ProductSortOrder } from '../enums/ProductSortOrder';

export interface IProductQuery {
  skip: number;
  limit: number;
  sortBy: ProductSortField | null;
  order: ProductSortOrder;
  searchTerm: string;
  category: string | null
}