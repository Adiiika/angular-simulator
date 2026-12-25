import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IProduct } from '../interfaces/IProduct';

@Component({
  selector: 'app-product-detail',
  imports: [],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
})
export class ProductDetailComponent implements OnInit {

  private route: ActivatedRoute = inject(ActivatedRoute);
  product!: IProduct;

  ngOnInit() {
    this.product = this.route.snapshot.data['productData'];
  }

}
