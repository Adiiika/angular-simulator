import { computed, inject, Injectable, Signal, signal, WritableSignal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, EMPTY, Observable, Subscription, tap } from 'rxjs';
import { CartApiService } from './cart-api.service';
import { AuthService } from '../auth/auth.service';
import { ProductService } from './product.service';
import { ICartItem } from './interfaces/ICartItem';
import { IProduct } from './interfaces/IProduct';

@Injectable({
  providedIn: 'root',
})
export class CartService {

  productService: ProductService = inject(ProductService);
  cartApiService: CartApiService = inject(CartApiService);
  authService: AuthService = inject(AuthService);
  http: HttpClient = inject(HttpClient);

  cart: WritableSignal<ICartItem[]> = signal([]);
  taxRate: WritableSignal<number> = signal(0.2);
  cartId: number = 1;

  cartTotal: Signal<number> = computed(() => {
    return this.cart().reduce((sum: number, item: ICartItem) => sum + item.quantity, 0);
  });

  total: Signal<number> = computed(() => {
    return this.subTotal() + this.tax();
  });

  tax: Signal<number> = computed(() => {
    return this.subTotal() * this.taxRate();
  });

  subTotal: Signal<number> = computed(() => {
    return this.cart().reduce((sum: number, item: ICartItem) => sum + item.product.price * item.quantity, 0);
  });

  addCart(userId: number, product: IProduct, quantity: number): Observable<ICartItem> {
    return this.cartApiService.addCart(userId, product.id, quantity).pipe(
      tap(() => {
       this.updateLocalCart(product, quantity);
      }),
    );
  }

  updateLocalCart(product: IProduct, quantity: number): void {
     this.cart.update((currentCart: ICartItem[]) => {
          const exist: ICartItem | undefined = currentCart.find(
            (item): boolean => item.product.id === product.id,
          );

          if (exist) {
            return currentCart.map((item: ICartItem) =>
              item.product.id === product.id
                ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock) }
                : item,
            );
          }
          return [{ product, quantity }, ...currentCart];
        });
  }

  setQuantity(productId: number, quantity: number): void {
    this.cart.update((items: ICartItem[]) =>
      items.map((item): ICartItem =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    );
  }

  incrementQuantity(productId: number): void {
    const item: ICartItem | undefined = this.cart().find(
      (i): boolean => i.product.id === productId,
    );
    if (!item || item.quantity >= item.product.stock) return;

    const newQuantity: number = item.quantity + 1;

    this.cartApiService
      .updateCart(this.cartId, productId, newQuantity)
      .pipe(
        tap(() => {
          this.setQuantity(productId, newQuantity);
        }),
        catchError(() => {
          return EMPTY;
        }),
      )
      .subscribe(() => this.setQuantity(productId, newQuantity));
  }

  decrementQuantity(productId: number): void {
    const item: ICartItem | undefined = this.cart().find((i): boolean => i.product.id === productId);

    if (!item || item.quantity <= 1) return;

    const newQuantity: number = item.quantity - 1;

    this.cartApiService
      .updateCart(this.cartId, productId, newQuantity)
      .pipe(
        catchError(() => {
          return EMPTY;
        }),
      )
      .subscribe(() => this.setQuantity(productId, newQuantity));
  }

  deleteCart(id: number): Subscription {
    return this.cartApiService.deleteCart(id).subscribe({
      next: () => {
        this.cart.update((item): ICartItem[] => item.filter((i): boolean => i.product.id !== id));
      },
    });
  }

  clearCarts(): void {
    this.cart.set([]);
  }

}
