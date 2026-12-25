import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { inject } from '@angular/core';
import { of } from 'rxjs';
import { ProductService } from './product.service';
import { IProduct } from './interfaces/IProduct';

export const productResolver: ResolveFn<IProduct | { products: IProduct[] }>  = (route: ActivatedRouteSnapshot) => {

  const productService: ProductService = inject(ProductService);
  const productId: string | null = route.paramMap.get('id');

  const localProduct: IProduct | undefined = productService.products().find((p): boolean => p.id === Number(productId) 
  );

  if (localProduct) {
    return of(localProduct);
  }

  return productService.getProductById(Number(productId));
};
