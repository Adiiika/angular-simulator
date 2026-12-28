import { Component, DestroyRef, inject, OnInit, Signal, signal, WritableSignal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {  takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, Subscription } from 'rxjs';
import {  TableLazyLoadEvent, TableModule,  } from 'primeng/table';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ContextMenuModule } from 'primeng/contextmenu';
import { MenuItem, SharedModule } from 'primeng/api';
import { PaginatorModule } from 'primeng/paginator';
import { SkeletonModule } from 'primeng/skeleton';
import { DataViewModule } from 'primeng/dataview';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { RatingModule } from 'primeng/rating';
import { TagModule } from 'primeng/tag';
import { LoaderService } from '../../../services/loader.service';
import { ProductApiService } from '../product-api.service';
import { AuthService } from '../../auth/auth.service';
import { ProductService } from '../product.service';
import { CartService } from '../cart.service';
import { ProductSortField } from '../enums/ProductSortField';
import { ProductSortOrder } from '../enums/ProductSortOrder';
import { IProductResponse } from '../interfaces/IProductResponse';
import { IProduct } from '../interfaces/IProduct';
import { ICategory } from '../interfaces/ICategory';
import { ICartItem } from '../interfaces/ICartItem';
import { ISortOptions } from '../interfaces/ISortOptions';
import { IOrderOptions } from '../interfaces/IOrderOptions';

@Component({
  selector: 'app-products',
  imports: [DataViewModule, ReactiveFormsModule, RatingModule, SharedModule , TagModule, ButtonModule, TableModule, TagModule, SelectButtonModule, IconFieldModule, InputIconModule, ContextMenuModule, FormsModule, SelectModule, SkeletonModule, AsyncPipe, PaginatorModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
})
export class ProductsComponent implements OnInit {

  private productApiService: ProductApiService = inject(ProductApiService);
  private cartService: CartService = inject(CartService);
  private destroyRef: DestroyRef = inject(DestroyRef);
  private router: Router = inject(Router);
  
  productService: ProductService = inject(ProductService);
  loadService: LoaderService = inject(LoaderService);
  authService: AuthService = inject(AuthService);
  
  selectedCategory: WritableSignal<IProduct['category'] | null> = signal<IProduct['category'] | null>(null);
  selectedSortBy: WritableSignal<ProductSortField | null> = signal<ProductSortField | null>(null);
  selectedProduct: IProduct | null = null;
  
  sortOrder: WritableSignal<ProductSortOrder> = signal<ProductSortOrder>(ProductSortOrder.ASC);
  categoryList: Signal<ICategory[]> = toSignal(this.productApiService.getCategories(), { initialValue: [] });
  category: WritableSignal<ICategory[]> = signal<ICategory[]>([]);

  searchControl: FormControl<string | null> = new FormControl('');
  skeletonRows: { id: number; }[] = Array.from({ length: 3 }, (_, i) => ({ id: i }));
  subscription?: Subscription;
  menuProduct!: MenuItem[];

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

  onContexMenuSelect(event: { data: IProduct } ): void {
    const product: IProduct = event.data;
    const hasNoStock: boolean = !product?.stock || product.stock <= 0;
    
    const cartItem: ICartItem | undefined = this.cartService.cart().find((item): boolean => item.product.id === product.id);
    const isMaxInCart: boolean = (cartItem?.quantity ?? 0) >= product.stock;

    let label: string = 'Добавить в корзину';

    if (hasNoStock) {
      label = 'Нет в наличии';
    } else if (isMaxInCart) {
      label = 'Максимум в корзине';
    }

    

    this.menuProduct = [
      {
        label: label,
        tooltip: label,
        disabled: hasNoStock || isMaxInCart,
        command: () => {
          if (this.selectedProduct)
          this.addProduct(this.selectedProduct);
        },
      },
      {
        label: 'Полная информация о продукте',
        command: () => {
          this.viewProduct((this.selectedProduct?.id ?? 0));
        }
      }
    ];
  }

  addProduct(product: IProduct): void {
   const userId: number | undefined = this.authService.currentUserSubject.value?.id;

   if (userId === undefined) {
    this.router.navigate(['/login']);
    return;
   }

   this.cartService.addCart(userId, product, 1).subscribe();
}
  
    clearFilter(): void {
      this.selectedSortBy.set(null);
      this.selectedCategory.set(null);
      this.sortOrder.set(ProductSortOrder.ASC);
      this.productService.searchQuery.set('');
      this.productService.currentPage.set(0);
      this.loadProducts();
    }
  
    ngOnInit(): void {

    this.productApiService
    .getCategories()
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (categories: ICategory[]) => this.category.set(categories),
      error: (err: ErrorEvent) => console.error(err)
    });

    this.searchControl.valueChanges.pipe(
      debounceTime(500), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)
    )
    .subscribe((query: string | null) => {
      const q: string = (query ?? '').trim();
      this.productService.searchQuery.set(q);
      if (q === this.categoryList.name) {
      }
      this.productService.currentPage.set(0);
      this.loadProducts();
    });

    this.loadProducts();
  }
  
  loadProducts(): void {
    this.loadService.showLoader();
    this.subscription?.unsubscribe();
    
    this.subscription = this.productApiService
    .getProducts({
      skip: this.productService.skip(),
      limit: this.productService.pageSize(),
      sortBy: this.selectedSortBy(),
      order: this.sortOrder(),
      searchTerm: this.productService.searchQuery(),
      category: this.selectedCategory()
     })
    .pipe(finalize(() => this.loadService.hideLoader()))
    .subscribe({
      next: (res: IProductResponse) => {
        this.productService.products.set(res.products);
        this.productService.total.set(res.total);
      }
    });
  }
  
  onSortChange(): void {
    this.productService.currentPage.set(0);
    this.loadProducts();
  }

  onCategoryChange(): void {
    this.searchControl.setValue('', { emitEvent: false });
    this.productService.searchQuery.set('');
    this.productService.currentPage.set(0);
    this.productService.pageSize.set(10);
    this.loadProducts();
  }
  
  getSeverity(availabilityStatus: string): 'success' | 'warn' | 'danger' | 'secondary' {
    if (!availabilityStatus) return 'secondary';
    
    switch (availabilityStatus.toLowerCase().trim()) {
      case 'in stock':
        return 'success';
        case 'low stock':
          return 'warn';    
          case 'out of stock':
            return 'danger'; 
            default:
              return 'secondary';
            }
          }
          
  getSeverityLabel(availabilityStatus: string): string {
    if (!availabilityStatus) return 'Unknown';

    switch (availabilityStatus.toLowerCase().trim()) {
    case 'in stock':
      return 'In Stock';
      case 'low stock':
        return 'Low Stock';
        case 'out of stock':
          return 'Out of Stock'; 
          default:
            return availabilityStatus; 
          }
  }
                  
  viewProduct(id: number): void {
    this.router.navigate([`/products/${ id }`]);
  }

  viewCart(): void {
    this.router.navigate([`/cart`]);
  }

  counterArray(n: number): string[] {
    return Array(n);
  }
                    
  onPageChange(event: TableLazyLoadEvent): void {
    const rows: number = event.rows ?? this.productService.pageSize();
    this.productService.pageSize.set(rows);
    this.productService.currentPage.set(Math.floor((event.first ?? 0) / rows));
    this.loadProducts();
  }
                  
}
