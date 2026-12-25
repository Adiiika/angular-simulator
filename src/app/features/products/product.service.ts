import { computed, inject, Injectable, Signal, signal, WritableSignal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { catchError, finalize, map, Observable, of } from 'rxjs';
import { LoaderService } from '../../services/loader.service';
import { ProductApiService } from './product-api.service';
import { IPostResponce } from '../posts/IPostResponce';
import { ProductSortField } from './enums/ProductSortField';
import { ProductSortOrder } from './enums/ProductSortOrder';
import { IProductResponse } from './interfaces/IProductResponse';
import { IOrderOptions } from './interfaces/IOrderOptions';
import { ISortOptions } from './interfaces/ISortOptions';
import { IProduct } from './interfaces/IProduct';

@Injectable({
  providedIn: 'root',
})
export class ProductService {

  productApiService: ProductApiService = inject(ProductApiService);
  products: WritableSignal<IProduct[]> = signal<IProduct[]>([]);
  loadService: LoaderService = inject(LoaderService);
  http: HttpClient = inject(HttpClient);

  currentPage: WritableSignal<IPostResponce['skip']> = signal<IPostResponce['skip']>(0);
  pageSize: WritableSignal<IPostResponce['limit']> = signal<IPostResponce['limit']>(10);
  skip: Signal<number> = computed(() => this.currentPage() * this.pageSize());
  total: WritableSignal<IPostResponce['total']> = signal<IPostResponce['total']>(0);

  categories: WritableSignal<string | null> = signal<string | null>('');
  searchQuery: WritableSignal<string> = signal<string>('');

  sortField: ISortOptions[] = [
    { label: 'Title', value: 'title' },
    { label: 'Price', value: 'price' },
    { label: 'Rating', value: 'rating' },
    { label: 'Stock', value: 'stock' },
  ];

  orderOptions: IOrderOptions[] = [
    { label: 'По возрастанию', value: 'asc' },
    { label: 'По убыванию', value: 'desc' },
  ];

  loadNewProduct(limit: number, skip: number): Observable<IProductResponse> {
    this.loadService.showLoader();

    return this.productApiService.getProduct(limit, skip).pipe(
      catchError((error) => {
        console.error(error);
        return of();
      }),
      finalize(() => this.loadService.hideLoader()),
    );
  }

  getProductById(id: number): Observable<IProduct> | Observable<{ products: IProduct[] }> {
    const localProduct: IProduct | undefined = this.products().find(
      (p: IProduct) => p.id === numericId,
    );
    const numericId: number = Number(id);

    if (localProduct) {
      return of(localProduct);
    }

    return this.productApiService.getProductById(numericId);
  }

  getProducts(
    skip: number,
    limit: number,
    sortBy: ProductSortField | null,
    order: ProductSortOrder,
    searchTerm: string,
    category: string | null,
  ): Observable<IProductResponse> {
    let params: HttpParams = new HttpParams().set('limit', limit).set('skip', skip);

    if (sortBy) {
      params = params.set('sortBy', sortBy).set('order', order);
    }

    if (category && searchTerm) {
      let searchParams: HttpParams = new HttpParams().set('q', searchTerm).set('limit', 0);

      if (sortBy) {
        searchParams = searchParams.set('sortBy', sortBy).set('order', order);
      }

      return this.http
        .get<IProductResponse>(`${ this.productApiService.apiUrl }/search`, { params: searchParams })
        .pipe(
          map((res: IProductResponse) => {
            const inCategory: IProduct[] = res.products.filter((p): boolean => p.category === category);

            return {
              ...res,
              products: inCategory.slice(skip, skip + limit),
              total: inCategory.length,
              skip: skip,
              limit: limit,
            };
          }),
        );
    }

    if (category) {
      return this.http.get<IProductResponse>(
        `${ this.productApiService.apiUrl }/category/${ encodeURIComponent(category) }`,
        { params },
      );
    }

    if (searchTerm) {
      params = params.set('q', searchTerm);
      return this.http.get<IProductResponse>(`${ this.productApiService.apiUrl }/search`, { params });
    }

    return this.http.get<IProductResponse>(this.productApiService.apiUrl, { params });
  }

  categoryChange(category: string | null): void {
    this.categories.set(category);
  }

}
