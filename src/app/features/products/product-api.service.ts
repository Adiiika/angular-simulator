import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { IProductResponse } from './interfaces/IProductResponse';
import { ICategory } from './interfaces/ICategory';
import { IProduct } from './interfaces/IProduct';

@Injectable({
  providedIn: 'root',
})
export class ProductApiService {

  http: HttpClient = inject(HttpClient);

  apiUrl: string = 'https://dummyjson.com/products';

   getProduct(limit: number, skip: number): Observable<IProductResponse> {
    return this.http.get<IProductResponse>(`https://dummyjson.com/products?limit=${ limit }&skip=${ skip }&select=title,price,category,rating,availabilityStatus,images`);
  }

  getProductById(id: number): Observable<{ products: IProduct[] }> {
    return this.http.get<{ products: IProduct[] }>(`https://dummyjson.com/products/${ id }`);
  }

  getProductsbySort(sort: string, order: string): Observable<object> {
    return this.http.get<object>(`https://dummyjson.com/products?sortBy=${ sort }&order=${ order }`);
  }                                                                                                                                        

  getCategories(): Observable<ICategory[]> {
    return this.http.get<ICategory[]>(`${ this.apiUrl }/categories`);
  }

}
