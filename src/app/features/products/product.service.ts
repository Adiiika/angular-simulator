import { computed, inject, Injectable, Signal, signal, WritableSignal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { ProductApiService } from './product-api.service';
import { IPostResponce } from '../posts/IPostResponce';
import { IProduct } from './interfaces/IProduct';

@Injectable({
  providedIn: 'root',
})
export class ProductService {

  private productApiService: ProductApiService = inject(ProductApiService);
   
  currentPage: WritableSignal<IPostResponce['skip']> = signal<IPostResponce['skip']>(0);
  pageSize: WritableSignal<IPostResponce['limit']> = signal<IPostResponce['limit']>(10);
  skip: Signal<number> = computed(() => this.currentPage() * this.pageSize());
  total: WritableSignal<IPostResponce['total']> = signal<IPostResponce['total']>(0);

  products: WritableSignal<IProduct[]> = signal<IProduct[]>([]);
  categories: WritableSignal<string | null> = signal<string | null>('');
  searchQuery: WritableSignal<string> = signal<string>('');
  apiUrl: string = 'https://dummyjson.com/products';

  getProductById(id: number): Observable<IProduct> {
    const localProduct: IProduct | undefined = this.products().find((p: IProduct) => p.id === numericId);
    const numericId: number = Number(id);

    if (localProduct) {
      return of(localProduct);
    }

    return this.productApiService.getProductById(numericId);
  }

  categoryChange(category: string | null): void {
    this.categories.set(category);
  }

}
