import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, } from 'rxjs';
import { ICartItem } from './interfaces/ICartItem';

@Injectable({
  providedIn: 'root',
})

export class CartApiService {

  http: HttpClient = inject(HttpClient);
  
  apiUrl: string = 'https://dummyjson.com/carts';

    getCarts(): Observable<ICartItem> {
    return this.http.get<ICartItem>('https://dummyjson.com/carts');
  }

  addCart(userId: number | undefined, id: number, quantity: number): Observable<ICartItem> {
    return this.http.post<ICartItem>(`${ this.apiUrl }/add`, {
      userId,
      products: [{ id, quantity }]
    });
  }

  updateCart(id: number, productId: number, quantity: number): Observable<ICartItem> {
  return this.http.put<ICartItem>(`${ this.apiUrl }/${ id }`, {
    merge: true,
    products: [{ id: productId, quantity }]
  });
  }

   deleteCart(id: number): Observable<ICartItem[]> {
   return this.http.delete<ICartItem[]>(`https://dummyjson.com/carts/${ id }`);
  }

}