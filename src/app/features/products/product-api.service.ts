import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { IProductResponse } from './interfaces/IProductResponse';
import { ICategory } from './interfaces/ICategory';
import { IProduct } from './interfaces/IProduct';
import { IProductQuery } from './interfaces/IProductQuery';

@Injectable({
  providedIn: 'root',
})
export class ProductApiService {

  private http: HttpClient = inject(HttpClient);
  private apiUrl: string = 'https://dummyjson.com/products';

  getProducts(query: IProductQuery): Observable<IProductResponse> {
    const { skip, limit, sortBy, order, searchTerm, category }: IProductQuery = query;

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
        .get<IProductResponse>(`${ this.apiUrl }/search`, { params: searchParams })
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
        `${ this.apiUrl }/category/${ encodeURIComponent(category) }`,
        { params },
      );
    }

    if (searchTerm) {
      params = params.set('q', searchTerm);
      return this.http.get<IProductResponse>(`${ this.apiUrl }/search`, { params });
    }

    return this.http.get<IProductResponse>(this.apiUrl, { params });
  }

  getProductById(id: number): Observable<IProduct> {
    return this.http.get<IProduct>(`https://dummyjson.com/products/${ id }`);
  }

  getProductsbySort(sort: string, order: string): Observable<IProduct> {
    return this.http.get<IProduct>(`https://dummyjson.com/products?sortBy=${ sort }&order=${ order }`);
  }                                                                                                                                        

  getCategories(): Observable<ICategory[]> {
    return this.http.get<ICategory[]>(`${ this.apiUrl }/categories`);
  }

}
